// node tools/test_offline.mjs   Loads the app, saves Python and one video, switches the server OFF, then uses the app.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.join(here, '../site'), puppeteer = createRequire(path.join(here, 'video/package.json'))('puppeteer-core');
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2', wasm: 'application/wasm', mp4: 'video/mp4', vtt: 'text/vtt', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(site, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(site) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const errs = []; p.on('pageerror', e => errs.push(String(e))); let fail = 0; const ok = (n, v) => { console.log(v ? 'pass' : 'FAIL', n); fail += !v; };
try {
  await p.goto(base + '#/me'); await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  await p.waitForFunction(() => navigator.serviceWorker.controller, { timeout: 30000 }); await p.waitForSelector('.svpy'); await p.evaluate(() => document.querySelector('.svpy').click());
  await p.waitForFunction(() => /saved/.test(document.querySelector('.svpy').textContent), { timeout: 60000 }); ok('Python saved', true);
  const vid = await p.$('.off button[data-n="1"]'); if (vid) { await p.waitForFunction(() => document.querySelector('.off button[data-n="1"]').textContent.includes('Save')); await p.evaluate(() => document.querySelector('.off button[data-n="1"]').click()); await p.waitForFunction(() => document.querySelector('.off button[data-n="1"]').textContent.trim() === 'Saved', { timeout: 60000 }); ok('video 1 saved', true); }
  await new Promise(r => { srv.close(r); srv.closeAllConnections(); }); console.log('server is off');
  await p.goto(base + '#/u/3'); await p.reload(); await p.waitForSelector('.topic', { timeout: 20000 }); ok('lesson opens', (await p.$$('.topic')).length >= 5);
  ok('cover art', await p.waitForSelector('.art svg', { timeout: 8000 }).then(() => 1, () => 0));
  await p.evaluate(() => location.hash = '#/play'); await p.waitForSelector('.pw .run'); await p.evaluate(() => document.querySelector('.pw .run').click());
  ok('Python runs', await p.waitForFunction(() => /Total: 60/.test(document.querySelector('.pw .out').textContent), { timeout: 60000 }).then(() => 1, () => 0));
  if (vid) { await p.evaluate(() => location.hash = '#/u/1'); await p.waitForSelector('video'); ok('saved video plays and seeks', await p.evaluate(async () => { const v = document.querySelector('video'); v.muted = true; await v.play(); v.currentTime = 60; await new Promise(r => v.onseeked = r); await new Promise(r => setTimeout(r, 900)); return v.currentTime > 60 && !v.error; }).catch(e => (console.log(e.message), 0))); }
  ok('no script errors', !errs.length); if (errs.length) console.log(errs);
} catch (e) { console.log('FAIL', e.message); fail++; } finally { await b.close(); srv.close(); }
process.exit(fail ? 1 : 0);
