/* Renders units to site/video: node tools/video/render.mjs 4 5 6
   --still    contact sheet only (tools/video/stills/uNN.jpg), one picture near the end of each scene
   --silent   no audio, estimated timing
   --in FILE  use this unit file instead of content/uNN.json      --out DIR  write somewhere else (keeps the single stills too)
   --audio DIR  narration folder, normally work/audio */
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, renameSync, statSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, "../.."), FPS = 24;
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const argv = process.argv.slice(2), flag = n => argv.includes(n), opt = n => (argv.includes(n) ? resolve(argv[argv.indexOf(n) + 1]) : null);
const still = flag("--still"), silent = flag("--silent"), inFile = opt("--in"), outDir = opt("--out"), audioDir = opt("--audio") || join(ROOT, "work/audio");
const units = argv.filter(a => /^\d+$/.test(a)).map(Number);
if (!units.length && inFile) units.push(JSON.parse(readFileSync(inFile, "utf8")).n);
if (!units.length) { console.error("Give at least one unit number, e.g. node tools/video/render.mjs 4"); process.exit(1); }

const plain = s => s.replace(/`|\*\*/g, "");
function estimate(unit) {
  let t = .4; const scenes = unit.video.scenes.map((s, i) => {
    if (i) t += .9; const start = t;
    const say = s.say.map((x, j) => { if (j) t += .45; const a = t; t += (x.v || x.c).split(/\s+/).length / 2.6; return [a, t]; });
    return { start, end: t, say };
  });
  return { dur: t + 1.2, scenes };
}
const stamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
function vtt(unit, timing) {
  let s = "WEBVTT\n"; unit.video.scenes.forEach((sc, i) => sc.say.forEach((x, j) => { const [a, b] = timing.scenes[i].say[j]; s += `\n${stamp(a)} --> ${stamp(b)}\n${plain(x.c).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}\n`; })); return s;
}
const ff = args => { const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...args], { encoding: "utf8" }); if (r.status) throw new Error("ffmpeg: " + (r.stderr || r.error)); };

async function render(page, cdp, n) {
  const id = "u" + String(n).padStart(2, "0"), src = inFile || join(ROOT, "content", id + ".json");
  if (!existsSync(src)) throw new Error(`${src} does not exist yet`);
  const unit = JSON.parse(readFileSync(src, "utf8"));
  /* "S Q L" is for the voice; captions show SQL. Timing uses v or the original c, so fix c only after keeping it as v. */
  for (const sc of unit.video.scenes) for (const x of sc.say) { x.v ||= x.c; x.c = x.c.replace(/\b(?:[A-Z] )+[A-Z]\b/g, m => m.replaceAll(" ", "")); }
  const wav = join(audioDir, id + ".wav"), tj = join(audioDir, id + ".json");
  const hasAudio = existsSync(wav) && existsSync(tj);
  if (!hasAudio && !silent && !still) throw new Error(`no narration for ${id} in ${audioDir} (use --silent to render without it)`);
  const timing = existsSync(tj) && !silent ? JSON.parse(readFileSync(tj, "utf8")) : estimate(unit);
  const cover = join(ROOT, "site/img", id + ".svg"); if (existsSync(cover)) unit.coverUrl = pathToFileURL(cover).href;
  const info = await page.evaluate((u, t) => window.load(u, t), unit, timing);
  info.problems.forEach(p => console.warn(`  ${id} ${p}`));
  const shot = async (t, quality = 93) => {
    const hold = await page.evaluate(x => { window.seek(x); return window.holdUntil(x); }, t);
    const img = Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality, optimizeForSpeed: true })).data, "base64"); return { img, hold };
  };
  const ends = info.sceneStarts.map((_, i) => (info.sceneStarts[i + 1] ?? info.duration) - .05);

  if (still) {
    const dir = outDir || join(HERE, "stills"), tmp = outDir || mkdtempSync(join(tmpdir(), "stills-")); mkdirSync(dir, { recursive: true });
    for (let i = 0; i < ends.length; i++) writeFileSync(join(tmp, `${id}-${i + 1}.jpg`), (await shot(ends[i])).img);
    ff(["-framerate", "1", "-start_number", "1", "-i", join(tmp, `${id}-%d.jpg`), "-vf", `scale=800:-1:flags=lanczos,tile=3x${Math.ceil(ends.length / 3)}:padding=16:color=0x252423`, "-frames:v", "1", "-q:v", "3", join(dir, id + ".jpg")]);
    if (!outDir) rmSync(tmp, { recursive: true });
    return console.log(`${id}: ${join(dir, id + ".jpg")}`);
  }

  const dir = outDir || join(ROOT, "site/video"); mkdirSync(dir, { recursive: true });
  const t0 = performance.now(), total = Math.ceil(info.duration * FPS), part = join(dir, id + ".part.mp4");
  const audio = hasAudio && !silent;
  const enc = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", ...(audio ? ["-i", wav] : []),
    "-vf", "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=limited:flags=accurate_rnd+full_chroma_inp,format=yuv420p",
    "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-tune", "animation", "-g", String(FPS * 10), "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
    ...(audio ? ["-c:a", "aac", "-b:a", "96k", "-ac", "1", "-af", "volume=4.5dB,alimiter=limit=0.89:level=false,apad", "-t", String(total / FPS)] : []), "-movflags", "+faststart", part], { stdio: ["pipe", "inherit", "inherit"] });
  const done = once(enc, "close"); let dead = false; enc.stdin.on("error", () => { dead = true; });
  let shots = 0;
  for (let k = 0; k < total;) {
    if (dead) break;
    const { img, hold } = await shot(k / FPS); shots++;
    const next = Math.min(total, Math.max(k + 1, Math.ceil(hold * FPS - 1e-6)));       // first frame at which the picture differs
    for (; k < next; k++) if (!enc.stdin.write(img)) await Promise.race([once(enc.stdin, "drain"), done]);
  }
  enc.stdin.end(); const [code] = await done; if (code || dead) throw new Error("ffmpeg stopped early");
  renameSync(part, join(dir, id + ".mp4"));
  await page.evaluate(() => document.body.classList.add("poster"));
  writeFileSync(join(dir, id + ".jpg"), (await shot(ends[0], 84)).img);
  await page.evaluate(() => document.body.classList.remove("poster"));
  writeFileSync(join(dir, id + ".vtt"), vtt(unit, timing));
  const s = (performance.now() - t0) / 1000;
  console.log(`${id}: ${info.duration.toFixed(1)} s video in ${s.toFixed(1)} s (${(total / s).toFixed(0)} fps, ${shots} of ${total} frames drawn), ${(statSync(join(dir, id + ".mp4")).size / 1e6).toFixed(2)} MB${audio ? "" : ", silent"}`);
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  args: ["--allow-file-access-from-files", "--force-device-scale-factor=1", "--hide-scrollbars", "--disable-lcd-text", "--force-color-profile=srgb", "--font-render-hinting=none"] });
let failed = 0;
try {
  const page = await browser.newPage(); page.on("pageerror", e => console.error("  page:", e.message)); page.on("requestfailed", r => console.error("  missing:", r.url()));
  const cdp = await page.createCDPSession(); await page.goto(pathToFileURL(join(HERE, "scene.html")).href);
  for (const n of units) try { await render(page, cdp, n); } catch (e) { failed++; console.error(`u${String(n).padStart(2, "0")}: ${e.message}`); }
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
