# Content schema: content/uNN.json (UTF-8, valid JSON)

Build the file with a Python script that uses json.dump (keeps escaping right), or write JSON directly. Then run
`python tools/check.py NN` until it prints OK. It really runs your code.

## Writing rules
- Explain as to a smart 13-year-old. Everyday words first, then the proper term in **bold** once. Sentences under about 18 words.
- Every topic: say what it is, why you need it, a daily-life comparison, then code. No filler, no hype, no "Let's dive in", no em dashes, no emoji.
- Facts must be right for Python 3.14 and current library versions. For any LLM/API/MCP code look up the official docs first (do not write from memory).
- Prose strings may use only **bold** and `code`. Paragraph break is \n\n.
- All colours come from the app. Never mention colours.

## Shape
{
 "n": 1, "id": "start", "stage": 1, "title": "Meet Python", "minutes": 45,
 "idea": "the whole unit in one plain sentence",
 "hook": "2-4 sentences: the Chai Corner scene that makes you need this unit",
 "outcomes": ["3-4 items, each starts with a verb: 'Read an error message and fix it'"],
 "jobskill": "one sentence: where this shows up in a real Python job",
 "topics": [ 5-8 of {
   "h": "short heading",
   "plain": "50-130 words",
   "like": "1-2 sentences, daily-life comparison",
   "code": [{"title":"...", "src":"max 24 lines, max 68 chars wide", "out":"exact printed output, optional", "run": true, "say":"what each part does, 1-3 sentences", "lang":"python|bash|sql|json|yaml|toml|dockerfile|text"}],
   "points": ["optional, max 5 short facts"],
   "table": {"cols":["max 4"],"rows":[["short cells"]]},
   "diagram": {see below},
   "trap": {"bad":"short code", "good":"short code", "why":"1-2 sentences"}      // optional, a mistake beginners really make
 } ],
 "notes": [ exactly 2 handwritten pages, see below ],
 "practice": [ exactly 3 of {"title":"...", "level":"easy|medium|stretch", "task":"what to write, with the exact function name", "starter":"code with a TODO", "hint":"one nudge", "solution":"code", "tests":"assert lines that call the user's code, each with a helpful message", "packages":["sqlite3" or "pandas", only if needed]} ],
 "project": {"title":"...", "brief":"2-3 sentences", "steps":["4-6 steps"], "done":["2-4 checks that prove it works"]},
 "quiz": [ exactly 6 of {"q":"...","o":["4 options"],"a":0,"why":"1 sentence"} ],      // spread the right index
 "interview": [ 4 of {"q":"a question interviewers really ask","a":"2-4 sentence spoken answer"} ],
 "recall": ["6 one-line facts"],
 "ai": {"prompt":"a ready-to-copy prompt that helps the reader learn THIS unit with an AI assistant without getting the answer handed over", "check":"what to verify in the AI's reply"},
 "video": {see below},
 "sources": [{"t":"title","u":"https://official docs"}]     // 2-4, official docs preferred
}

`run: true` means the sample is run by the checker (standard library only; pandas/numpy only in unit 16) and `out` must match exactly. Use run:true wherever possible. Samples needing a network, server, key or other package: run:false, and `out` is a realistic example.
Practice code runs in the browser (Pyodide) with no network, no input(), no files needed beforehand: standard library only (plus "sqlite3"/"pandas" in packages). For topics like FastAPI, Docker or agents, make the exercise a small pure-Python version of the core idea (a mini router, a retry loop with a fake client, cosine similarity, a fake-model agent loop). The starter must FAIL the tests; the solution must pass.

## Diagram (drawn by the app)
{"title":"...", "caption":"one sentence saying what to notice", "cols":1|2|3,
 "nodes":[{"id":"a","c":0,"r":0,"t":"Label","s":"optional small line","k":"start|step|store|decision|out|note"}],
 "edges":[{"f":"a","t":"b","l":"optional 1-2 words"}]}
Grid, one node per cell, max 3 cols and 6 rows, max 9 nodes. Label max 18 chars, small line max 26. Edges only join neighbouring cells (same row next column, or next row same or adjacent column), except one loop-back edge may be marked "back":true. Prefer top-to-bottom, it reads best on a phone. At least 3 diagrams per unit across topics, at least one a real flow.

## Handwritten notes
{"title":"...", "blocks":[
 {"t":"h","x":"sub heading"}, {"t":"p","x":"line"}, {"t":"li","x":["..",".."]}, {"t":"num","x":[".."]},
 {"t":"box","x":"key thing"}, {"t":"code","x":"short code, max 40 chars wide"}, {"t":"tbl","cols":[..max 3],"rows":[[..]]},
 {"t":"dia","d":{small diagram: max 5 nodes}}, {"t":"trick","x":"memory trick"} ]}
Write like a good student's own notes: clipped phrases, arrows ->, short forms, mnemonics. ==text== is highlighter, __text__ is underline. About 24 lines of 44 characters a page (diagram row = 4 lines). One small diagram per unit's notes at least.

## Video (one per unit, narrated)
{"scenes":[ 7-9 scenes ]}, 270 to 330 spoken words in total. The video must stand on its own as the simplest explanation of the unit.
Every scene has "kind", its content, and "say": a list of sentences {"c":"caption shown on screen","v":"optional spoken version when symbols need words, e.g. 'def makes a function'"}.
Spoken text (v, or c when v is missing) must contain no symbols such as ( ) [ ] { } _ = < > * / ` # and no digits written as code: write it as a person would say it ("f string", "dot append", "S Q L", "A P I").
Each spoken sentence: 6 to 22 words. Things appear one by one: element number i appears with sentence i (put "show": N on a sentence to say how many elements are visible from then on; elements still hidden at the end are shown with the last sentence).
Kinds:
- {"kind":"title","title":"Unit title","sub":"short promise"}                      first scene
- {"kind":"analogy","title":"...","pairs":[["Real thing","Python thing"], 2-3 of them, max 20 chars a side]}
- {"kind":"points","title":"...","items":["2-4 items, max 44 chars"]}
- {"kind":"code","title":"...","src":"max 9 lines, max 44 chars wide","hl":[[1],[2,3]],"out":"optional printed output, max 3 lines"}   hl[i] = the lines lit up during sentence i
- {"kind":"flow","title":"...","nodes":[{"t":"max 16 chars","s":"max 24 chars"} 3-5 of them],"loop":false}      arrows drawn between; loop true adds an arrow back to the start
- {"kind":"boxes","title":"...","boxes":[{"name":"label","value":"content, max 16 chars"} 2-5]}       labelled boxes, good for variables, lists, dicts
- {"kind":"compare","title":"...","left":{"h":"...","items":["max 26 chars"]},"right":{"h":"...","items":[".."]}}      elements: left, then right
- {"kind":"recap","title":"Remember","items":["3 items, max 44 chars"]}             last scene
Use at least 5 different kinds in a unit, at least 2 code scenes (1 is fine for units 17 and 24).
