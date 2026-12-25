// node tools/assets.mjs icons | notes | book      (needs tools/video/node_modules and Chrome)
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.join(here, '../site'), puppeteer = createRequire(path.join(here, 'video/package.json'))('puppeteer-core');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(site, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(site) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true }); const p = await b.newPage();
try {
  for (const what of process.argv.slice(2)) {
    if (what === 'icons') {
      const svg = fs.readFileSync(path.join(site, 'img/logo.svg'), 'utf8');
      const roomy = svg.replace(/viewBox="[^"]+"/, 'viewBox="-10 -9 532 532"').replace('<rect ', '<rect x="-20" y="-20" ').replace('width="512" height="512"', 'width="560" height="560"'); // Android may cut a circle out of this one
      for (const [n, s] of [['icon-192', 192], ['icon-512', 512], ['apple-180', 180], ['maskable-512', 512]]) { await p.setViewport({ width: s, height: s }); await p.setContent(`<style>body{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${n[0] === 'm' ? roomy : svg}`); await p.screenshot({ path: path.join(site, `icons/${n}.png`) }); }
    } else {
      await p.setViewport({ width: 794, height: 1123 }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }]);
      await p.goto(`${base}?nosw=1#/print/${what}`); await p.waitForSelector('body[data-ready]', { timeout: 90000 });
      if (what === 'notes') { const over = await p.$$eval('.ps', x => x.map(s => { const g = s.querySelector('.pg'), l = g.lastElementChild; return [s.querySelector('.pu').textContent + ' / ' + g.querySelector('h3').textContent, Math.round(l.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom)]; }).filter(x => x[1] > -10)); console.log('pages that run over:', JSON.stringify(over)); }
      const file = path.join(site, 'pdf', what === 'notes' ? 'Handwritten_Notes.pdf' : 'Study_Book.pdf');
      await p.pdf({ path: file, preferCSSPageSize: true, printBackground: true, timeout: 180000, ...(what === 'book' && { displayHeaderFooter: true, headerTemplate: '<i></i>', footerTemplate: '<div style="font:9px sans-serif;width:100%;text-align:center;color:#5E5C5A"><span class="pageNumber"></span></div>' }) });
      console.log(path.basename(file), (fs.statSync(file).size / 1e6).toFixed(1), 'MB');
    }
  }
} finally { await b.close(); srv.close(); }
