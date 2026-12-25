"""Narration with Qwen3-TTS (0.6B CustomVoice) on the CPU.
  python tools/voice.py MODEL_DIR bench          measure speed
  python tools/voice.py MODEL_DIR 1 2 3          record units (no numbers = all); resumes where it stopped
  python tools/voice.py MODEL_DIR join 1 2       only rebuild uNN.wav and uNN.json from the saved sentences
Every sentence is saved in work/audio/lines/, named by its text, so only changed lines are recorded again."""
import hashlib, json, os, re, sys, time
from pathlib import Path
import numpy as np, soundfile as sf
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "work/audio"; LINES = OUT / "lines"; LINES.mkdir(parents=True, exist_ok=True)
SR = 24000; VOICE = "aiden"; RECAP = "ryan"; BATCH = int(os.environ.get("BATCH", 8)); THREADS = int(os.environ.get("THREADS", 4))

def lines(n):
    u = json.loads((ROOT / "content" / f"u{n:02d}.json").read_text(encoding="utf-8"))
    for i, s in enumerate(u["video"]["scenes"]):
        for j, x in enumerate(s["say"]):
            yield i, j, re.sub(r"\s+", " ", (x.get("v") or x["c"]).replace("**", "").replace("`", "")).strip(), RECAP if s["kind"] in ("title", "recap") else VOICE
def path(text, voice, take=0): return LINES / (hashlib.sha1(f"{voice}|{text}".encode()).hexdigest()[:16] + ".wav")

def load(model_dir):
    import torch
    torch.set_num_threads(THREADS); torch.set_grad_enabled(False)
    from qwen_tts import Qwen3TTSModel
    import torch.ao.nn.quantized.dynamic as nnqd
    m = Qwen3TTSModel.from_pretrained(model_dir, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa", low_cpu_mem_usage=True)
    if os.environ.get("INT8", "1") == "1":
        # Measured on a 4-core i5: full precision 9.2x slower than real time, this mix 3.1x, with the same words heard back.
        # Attention, down_proj and the output heads must stay in full precision, or the voice turns to noise.
        torch.backends.quantized.engine = "fbgemm"; qc = torch.ao.quantization.per_channel_dynamic_qconfig; talker = m.model.talker
        for root, skip in ((talker.code_predictor, ("lm_head",)), (talker, ("code_predictor", "codec_head", "lm_head", "text_projection", "down_proj", "self_attn"))):
            for name, mod in list(root.named_modules()):
                for cn, ch in list(mod.named_children()):
                    if type(ch) is torch.nn.Linear and not any(x in f"{name}.{cn}" for x in skip): ch.qconfig = qc; setattr(mod, cn, nnqd.Linear.from_float(ch))
    return m

def trim(a, th=.012, pad=.05):
    k = np.flatnonzero(np.abs(a) > th * max(1e-6, np.abs(a).max()) * 1.0)
    return a if not len(k) else a[max(0, k[0] - int(pad * SR)): k[-1] + int((pad + .06) * SR)]

def say(m, texts, voices):
    # About 12.5 audio frames a second; the cap stops a runaway line.
    cap = int(max(len(t.split()) for t in texts) * 12.5 * .75 + 40)
    w, sr = m.generate_custom_voice(text=texts, language=["English"] * len(texts), speaker=voices, max_new_tokens=cap, non_streaming_mode=True)
    assert sr == SR, sr
    return [trim(np.asarray(x, np.float32)) for x in w]

def ok(text, a):
    d = len(a) / SR; w = len(text.split()); return w * .2 < d < w * .75 + 1.6

def join(n):
    parts = []; t = 0; scenes = []; gap = lambda s: parts.append(np.zeros(int(s * SR), np.float32))
    def add(a):
        nonlocal t; parts.append(a); t += len(a) / SR
    def rest(s):
        nonlocal t; z = np.zeros(int(s * SR), np.float32); parts.append(z); t += len(z) / SR
    cur = None
    for i, j, text, v in lines(n):
        if i != cur:
            if scenes: rest(.55); scenes[-1]["end"] = round(t, 3)
            scenes.append({"start": round(t, 3), "say": []}); rest(.6 if i == 0 else .4); cur = i
        a, _ = sf.read(path(text, v), dtype="float32"); a = a * min(4, .09 / max(1e-4, np.sqrt(np.mean(a ** 2)))); a = np.clip(a, -.97, .97)
        f = int(.012 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
        s = t; add(a); scenes[-1]["say"].append([round(s, 3), round(t, 3)]); rest(.32)
    rest(1.3); scenes[-1]["end"] = round(t, 3)
    sf.write(OUT / f"u{n:02d}.wav", np.concatenate(parts), SR); (OUT / f"u{n:02d}.json").write_text(json.dumps({"dur": round(t, 3), "scenes": scenes}))
    print(f"u{n:02d} joined, {t:.0f} s", flush=True)

if __name__ == "__main__":
    md, *a = sys.argv[1:]
    if a[:1] == ["join"]:
        for n in map(int, a[1:]): join(n)
        sys.exit()
    t0 = time.time(); m = load(md); print(f"model ready in {time.time() - t0:.0f} s", flush=True)
    if a[:1] == ["bench"]:
        T = ["A variable is just a name for a value.", "Think of a label on a jar in the kitchen.", "The label says sugar, and the jar holds the sugar.", "Python follows your steps from top to bottom."]
        T = T[:int(os.environ.get("N", 4))]; t0 = time.time(); w = say(m, T, [VOICE] * len(T)); d = sum(len(x) for x in w) / SR; e = time.time() - t0
        for i, x in enumerate(w): sf.write(OUT / f"bench{i}.wav", x, SR)
        print(f"{d:.1f} s of audio in {e:.1f} s, real-time factor {e / d:.2f}"); sys.exit()
    for n in map(int, a) if a else range(1, 25):
        if not (ROOT / "content" / f"u{n:02d}.json").exists(): print(f"u{n:02d} has no content yet", flush=True); continue
        todo = sorted({(t, v) for _, _, t, v in lines(n) if not path(t, v).exists()}, key=lambda x: len(x[0])); t0 = time.time(); left = todo; made = 0
        for attempt in range(4):
            again = []
            for k in range(0, len(left), BATCH):
                b = left[k:k + BATCH]
                for (t, v), x in zip(b, say(m, [t for t, _ in b], [v for _, v in b])):
                    if ok(t, x) or attempt == 3: sf.write(path(t, v), x, SR); made += len(x) / SR
                    else: again.append((t, v))
            left = again
            if not left: break
        print(f"u{n:02d} {len(todo)} lines, {made:.0f} s of audio in {time.time() - t0:.0f} s", flush=True); join(n)
