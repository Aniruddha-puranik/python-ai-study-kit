"""Check content files and really run the code. Usage: python tools/check.py 1 2 3   (no numbers = all)"""
import json, re, subprocess, sys, tempfile, os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
LANGS = {"python", "bash", "sql", "json", "yaml", "toml", "dockerfile", "text"}
KINDS = {"title", "analogy", "points", "code", "flow", "boxes", "compare", "recap"}

def run(src):
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / "main.py"; f.write_text(src, encoding="utf-8")
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
        try:
            r = subprocess.run([sys.executable, str(f)], capture_output=True, text=True, encoding="utf-8", timeout=20, cwd=d, env=env, stdin=subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            return 1, "", "timed out after 20 s"
        return r.returncode, r.stdout, r.stderr

def dia(d, where, bad, small=False):
    ids = {}; cells = set(); cols = d.get("cols", 1)
    if not d.get("title") and not small: bad(f"{where}: diagram needs a title")
    for n in d["nodes"]:
        ids[n["id"]] = n
        if (n["c"], n["r"]) in cells: bad(f"{where}: two nodes in cell {n['c']},{n['r']}")
        cells.add((n["c"], n["r"]))
        if n["c"] >= cols or cols > 3: bad(f"{where}: node {n['id']} outside cols")
        if len(n["t"]) > 18: bad(f"{where}: label too long: {n['t']}")
        if len(n.get("s", "")) > 26: bad(f"{where}: small line too long: {n['s']}")
        if n.get("k", "step") not in {"start", "step", "store", "decision", "out", "note"}: bad(f"{where}: bad k {n['k']}")
    if len(ids) > (5 if small else 9): bad(f"{where}: too many nodes")
    if max(n["r"] for n in d["nodes"]) > 5: bad(f"{where}: more than 6 rows")
    for e in d["edges"]:
        if e["f"] not in ids or e["t"] not in ids: bad(f"{where}: edge to missing node {e}"); continue
        a, b = ids[e["f"]], ids[e["t"]]; dc, dr = abs(a["c"] - b["c"]), b["r"] - a["r"]
        if not e.get("back") and not ((dr == 0 and dc == 1) or (dr == 1 and dc <= 1)): bad(f"{where}: edge {e['f']}->{e['t']} does not join neighbours")
        if len(e.get("l", "")) > 14: bad(f"{where}: edge label too long: {e['l']}")
    if sum(bool(e.get("back")) for e in d["edges"]) > 1: bad(f"{where}: only one back edge")

def check(n):
    errs = []; bad = errs.append; jobs = []
    p = ROOT / "content" / f"u{n:02d}.json"
    if not p.exists(): return n, [f"{p.name} is missing"], ""
    try: u = json.loads(p.read_text(encoding="utf-8"))
    except Exception as x: return n, [f"not valid JSON: {x}"], ""
    try:
        for k in "n id stage title minutes idea hook outcomes jobskill topics notes practice project quiz interview recall ai video sources".split():
            if not u.get(k): bad(f"missing {k}")
        if errs: return n, errs, ""
        if u["n"] != n: bad("n does not match file name")
        raw = json.dumps(u, ensure_ascii=False)
        if "\u2014" in raw or " \u2013 " in raw: bad("contains a dash used as punctuation (— or –); rewrite the sentence")
        if not 5 <= len(u["topics"]) <= 8: bad("need 5-8 topics")
        nd = 0
        for i, t in enumerate(u["topics"]):
            w = f"topic {i+1} '{t.get('h')}'"; words = len(t["plain"].split())
            if not 35 <= words <= 150: bad(f"{w}: plain has {words} words")
            if not t.get("like"): bad(f"{w}: missing like")
            if t.get("diagram"): nd += 1; dia(t["diagram"], w, bad)
            for c in t.get("code", []):
                if c.get("lang", "python") not in LANGS: bad(f"{w}: lang {c['lang']}")
                ls = c["src"].split("\n")
                if len(ls) > 24: bad(f"{w}: code has {len(ls)} lines")
                if max(map(len, ls)) > 68: bad(f"{w}: code line over 68 chars")
                if c.get("lang", "python") == "python":
                    if c.get("run"): jobs.append((w, "sample " + c.get("title", ""), c["src"], c.get("out")))
                    else:
                        try: compile(c["src"], "x", "exec", flags=0x2000)
                        except SyntaxError as x: bad(f"{w}: syntax error in '{c.get('title')}': {x}")
        if nd < 3: bad(f"only {nd} diagrams, need 3")
        if len(u["notes"]) != 2: bad("need 2 note pages")
        nd = 0
        for pg in u["notes"]:
            for b in pg["blocks"]:
                if b["t"] not in {"h", "p", "li", "num", "box", "code", "tbl", "dia", "trick"}: bad(f"notes: block type {b['t']}")
                if b["t"] == "dia": nd += 1; dia(b["d"], "notes diagram", bad, True)
                if b["t"] == "code" and max(map(len, b["x"].split("\n"))) > 42: bad("notes: code line over 42 chars")
        if not nd: bad("notes need a diagram")
        if len(u["practice"]) != 3: bad("need 3 practice tasks")
        for q in u["practice"]:
            if "input(" in q["starter"] + q["solution"]: bad(f"practice '{q['title']}': no input()")
            if set(q.get("packages", [])) - {"sqlite3", "pandas"}: bad(f"practice '{q['title']}': packages")
            jobs.append(("practice", q["title"] + " solution", q["solution"] + "\n" + q["tests"], None))
            jobs.append(("practice", q["title"] + " starter", q["starter"] + "\n" + q["tests"], "MUSTFAIL"))
        if len(u["quiz"]) != 6: bad("need 6 quiz questions")
        for q in u["quiz"]:
            if len(q["o"]) != 4 or not 0 <= q["a"] < 4 or len(set(q["o"])) != 4: bad(f"quiz: {q['q'][:40]}")
        if len({q["a"] for q in u["quiz"]}) < 3: bad("quiz: spread the right answers over more positions")
        if len(u["interview"]) != 4: bad("need 4 interview questions")
        if len(u["recall"]) != 6: bad("need 6 recall lines")
        # video
        sc = u["video"]["scenes"]; words = 0; kinds = set()
        if not 7 <= len(sc) <= 9: bad(f"video has {len(sc)} scenes")
        if sc[0]["kind"] != "title" or sc[-1]["kind"] != "recap": bad("video must start with title and end with recap")
        for i, s in enumerate(sc):
            w = f"video scene {i+1} ({s['kind']})"; kinds.add(s["kind"])
            if s["kind"] not in KINDS: bad(f"{w}: unknown kind")
            if len(s.get("title", "")) > 34: bad(f"{w}: title over 34 chars")
            if not s.get("say"): bad(f"{w}: no say"); continue
            for x in s["say"]:
                v = x.get("v") or x["c"]; k = len(v.split()); words += k
                if re.search(r"[()\[\]{}_=<>*/`#|\\+]", v): bad(f"{w}: symbol in spoken text: {v}")
                if not 3 <= k <= 26: bad(f"{w}: sentence has {k} words: {v[:50]}")
            if s["kind"] in ("points", "recap"):
                if not 2 <= len(s["items"]) <= 4: bad(f"{w}: 2-4 items")
                for x in s["items"]:
                    if len(x) > 44: bad(f"{w}: item too long: {x}")
            if s["kind"] == "code":
                ls = s["src"].split("\n")
                if len(ls) > 9 or max(map(len, ls)) > 44: bad(f"{w}: code max 9 lines x 44 chars")
                for h in s.get("hl", []):
                    if any(not 1 <= z <= len(ls) for z in h): bad(f"{w}: hl line out of range")
                if len(s.get("out", "").split("\n")) > 3: bad(f"{w}: out max 3 lines")
            if s["kind"] == "flow":
                if not 3 <= len(s["nodes"]) <= 5: bad(f"{w}: 3-5 nodes")
                for x in s["nodes"]:
                    if len(x["t"]) > 16 or len(x.get("s", "")) > 24: bad(f"{w}: node text too long: {x}")
            if s["kind"] == "boxes":
                if not 2 <= len(s["boxes"]) <= 5: bad(f"{w}: 2-5 boxes")
                for x in s["boxes"]:
                    if len(str(x["value"])) > 16 or len(x["name"]) > 16: bad(f"{w}: box text too long: {x}")
            if s["kind"] == "analogy" and (not 2 <= len(s["pairs"]) <= 3 or any(len(z) > 20 for q in s["pairs"] for z in q)): bad(f"{w}: 2-3 pairs, 20 chars a side")
            if s["kind"] == "compare" and any(len(z) > 26 for q in (s["left"], s["right"]) for z in q["items"] + [q["h"]]): bad(f"{w}: compare text over 26 chars")
        if not 255 <= words <= 345: bad(f"video has {words} spoken words, need 270-330")
        if len(kinds) < 5: bad("video needs 5 different kinds")
        with ThreadPoolExecutor(4) as ex:
            for (w, name, _, want), (rc, out, er) in zip(jobs, ex.map(lambda j: run(j[2]), jobs)):
                if want == "MUSTFAIL":
                    if rc == 0: bad(f"{name}: starter already passes the tests")
                elif rc: bad(f"{w} / {name}: crashed\n      " + "\n      ".join(er.strip().split("\n")[-4:]))
                elif want is not None and out.rstrip() != want.rstrip(): bad(f"{w} / {name}: output differs\n      got:  {out.rstrip()!r}\n      want: {want.rstrip()!r}")
        return n, errs, f"{len(u['topics'])} topics, {len(jobs)} code runs, {words} spoken words"
    except (KeyError, TypeError, IndexError) as x:
        return n, errs + [f"structure problem: {type(x).__name__} {x}"], ""

if __name__ == "__main__":
    ns = [int(a) for a in sys.argv[1:]] or range(1, 25); fail = 0
    for n in ns:
        n, e, info = check(n)
        print(f"u{n:02d}", "OK  " + info if not e else f"{len(e)} problem(s)"); fail += bool(e)
        for x in e: print("   -", x)
    sys.exit(bool(fail))
