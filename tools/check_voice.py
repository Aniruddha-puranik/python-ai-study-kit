"""Listen to every recorded sentence with Whisper and report lines that do not match the script.
  python tools/check_voice.py WHISPER_DIR 1 2 3 [--drop]     --drop deletes bad lines so voice.py records them again
Results are remembered in work/audio/heard.json, so only new recordings are transcribed."""
import difflib, json, re, sys
import numpy as np, soundfile as sf, torch, librosa
from voice import OUT, ROOT, lines, path
from transformers import WhisperForConditionalGeneration, WhisperProcessor
drop = "--drop" in sys.argv; md, *ns = [a for a in sys.argv[1:] if a != "--drop"]
torch.set_grad_enabled(False); torch.set_num_threads(4)
memo_file = OUT / "heard.json"; memo = json.loads(memo_file.read_text()) if memo_file.exists() else {}
proc = WhisperProcessor.from_pretrained(md); mod = WhisperForConditionalGeneration.from_pretrained(md)
letters = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(); TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()
def word(n):  # so that "15" heard and "fifteen" written count as the same
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (ONES[n % 10] if n % 10 else "")
    if n < 1000: return ONES[n // 100] + "hundred" + ("and" + word(n % 100) if n % 100 else "")
    return word(n // 1000) + "thousand" + (word(n % 1000) if n % 1000 else "") if n < 1000000 else str(n)
norm = lambda s: letters(re.sub(r"\d+", lambda m: word(int(m[0])), re.sub(r"(?<=\d),(?=\d{3})", "", s)))
todo = {}; index = {}
for n in map(int, ns) if ns else range(1, 25):
    if not (ROOT / "content" / f"u{n:02d}.json").exists(): continue
    for i, j, t, v in lines(n):
        p = path(t, v)
        if not p.exists(): continue
        k = f"{p.stem}:{p.stat().st_size}"; index[k] = (n, i, j, t, p)
        if k not in memo: todo[k] = p
keys = sorted(todo, key=lambda k: todo[k].stat().st_size)
for a in range(0, len(keys), 8):
    b = keys[a:a + 8]; wav = [librosa.resample(sf.read(todo[k], dtype="float32")[0], orig_sr=24000, target_sr=16000) for k in b]
    f = proc(wav, sampling_rate=16000, return_tensors="pt", return_attention_mask=True)
    for k, t in zip(b, proc.batch_decode(mod.generate(f.input_features, attention_mask=f.attention_mask, max_new_tokens=90), skip_special_tokens=True)): memo[k] = t.strip()
    memo_file.write_text(json.dumps(memo))
bad = 0
for k, (n, i, j, t, p) in index.items():
    r = difflib.SequenceMatcher(None, norm(t), norm(memo[k]), autojunk=False).ratio()
    if r < .8:
        bad += 1; print(f"u{n:02d} scene {i + 1} line {j + 1}  match {r:.2f}\n   script: {t}\n   heard:  {memo[k]}")
        if drop and r < .72: p.unlink(); print("   dropped, will be recorded again")
print(f"{len(index)} lines checked, {bad} to look at")
