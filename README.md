# Python to AI study kit

Learn Python from the first line of code to building with AI: 24 units in 5 stages. Every unit has a narrated video, simple lessons with examples, flow diagrams, handwritten notes in a notebook you open and page through, practice that runs real Python in the browser, a quiz and interview questions.

## Open it on this computer

```
python tools/serve.py
```

Then open http://localhost:8123 and press **Install app**.

## Put it on a phone

Open https://aniruddha-puranik.github.io/python-ai-study-kit/ on the phone and press **Install app** (on iPhone: Share, then Add to Home Screen). In **My course** you can save Python and the videos for use without internet.

GitHub Pages puts the `site/` folder online again after every push to `main`.

## What is where

| Folder | Holds |
|---|---|
| `site/` | The finished app. This is the only folder you publish |
| `site/pdf/` | Handwritten notes and the full study book as PDFs |
| `site/video/` | One MP4 per unit, with captions |
| `content/` | The text of every unit, one JSON file each |
| `reference/` | The course outline and the content format |
| `tools/` | Scripts that check, build, narrate and render |

## Change something

| Command | Does |
|---|---|
| `python tools/check.py 4` | Checks unit 4 and really runs its code |
| `node tools/test_app.mjs` | Tests the welcome, greeting and progress line (start `serve.py` first) |
| `node tools/test_offline.mjs` | Tests the app with the server switched off |
| `python tools/build.py` | Rebuilds the app data and the offline list. Run it after every change |
| `node tools/assets.mjs icons notes book` | Makes the icons and both PDFs |
| `python tools/voice.py MODEL_DIR 4` | Records the narration of unit 4 with Qwen3-TTS |
| `python tools/check_voice.py WHISPER_DIR 4` | Compares the recording with the script |
| `node tools/video/render.mjs 4` | Renders the video of unit 4 |

For videos, first run `npm install` in `tools/video`. For narration use Python 3.12 with `pip install qwen-tts` and download the model `Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice`.

## Made with

GSAP, Pyodide (Python 3.14 in the browser), Qwen3-TTS voices Aiden and Ryan (Apache 2.0), and the fonts Hanken Grotesk, JetBrains Mono and Kalam (Open Font License). The narration is computer-made. The liquid background, glass panels, spotlight, sparks and moving menu marker follow ideas from [React Bits](https://reactbits.dev), written again in plain JavaScript for this app.
