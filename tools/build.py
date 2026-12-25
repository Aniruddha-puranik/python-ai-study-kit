"""content/*.json -> site/data, site/sw.js. Run after any change in content/ or site/."""
import hashlib, json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; SITE = ROOT / "site"; DATA = SITE / "data"; DATA.mkdir(exist_ok=True)
STAGES = [
    [1, "Basics", "Read and write your first real programs."],
    [2, "Real developer", "Work the way professional teams work."],
    [3, "Backend and data", "Build services that store data and stay online."],
    [4, "AI engineer", "Put language models to work, and prove they behave."],
    [5, "Get hired", "One project that shows it all, and the interviews."],
]
units = []
for f in sorted((ROOT / "content").glob("u*.json")):
    u = json.loads(f.read_text(encoding="utf-8")); n = u["n"]; v = SITE / "video" / f"u{n:02d}.mp4"; t = ROOT / "work/audio" / f"u{n:02d}.json"
    for tp in u["topics"]:
        for c in tp.get("code", []):  # browsers cannot start threads or processes
            if c.get("run") and re.search(r"threading|ThreadPool|ProcessPool|multiprocessing|to_thread|subprocess|process_time", c["src"]): c["run"] = False; c["desktop"] = True
    u["words"] = [[re.sub(r"\b(?:[A-Z] )+[A-Z]\b", lambda m: m[0].replace(" ", ""), x["c"]) for x in s["say"]] for s in u.pop("video")["scenes"]]
    u["hasVideo"] = v.exists(); u["mb"] = round(v.stat().st_size / 1e6, 1) if v.exists() else 0
    u["secs"] = round(json.loads(t.read_text())["dur"]) if t.exists() else 0
    (DATA / f.name).write_text(json.dumps(u, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    units.append({k: u[k] for k in ("n", "id", "stage", "title", "minutes", "idea", "hasVideo", "mb", "secs", "recall", "interview")} | {"topics": [x["h"] for x in u["topics"]], "tasks": [[p["title"], p["level"]] for p in u["practice"]]})
(DATA / "index.json").write_text(json.dumps({"stages": STAGES, "units": units}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
skip = ("video", "vendor/pyodide", "pdf"); files = []
for p in sorted(SITE.rglob("*")):
    r = p.relative_to(SITE).as_posix()
    if p.is_file() and not r.startswith(skip) and p.name not in ("sw.js", ".nojekyll") and "LICENSE" not in p.name.upper(): files.append(r)
h = hashlib.sha256()
for r in files: h.update(r.encode()); h.update((SITE / r).read_bytes())
py = sorted(p.relative_to(SITE).as_posix() for p in (SITE / "vendor/pyodide").iterdir())
sw = (ROOT / "tools/sw.src.js").read_text(encoding="utf-8").replace("__VERSION__", h.hexdigest()[:10]).replace("__FILES__", json.dumps(["./"] + files)).replace("__PY__", json.dumps(py))
(SITE / "sw.js").write_text(sw, encoding="utf-8"); (SITE / ".nojekyll").touch()
size = sum((SITE / r).stat().st_size for r in files) / 1e6
print(f"{len(units)} units, {sum(u['hasVideo'] for u in units)} videos, {len(files)} files in the offline shell ({size:.1f} MB)")
