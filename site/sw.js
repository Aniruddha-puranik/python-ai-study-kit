// Made by tools/build.py from tools/sw.src.js. Do not edit site/sw.js by hand.
const V = 'shell-7e5f0f79c5', MEDIA = 'media-v1', PY = 'python-314.0.8';
const FILES = ["./", "css/app.css", "css/print.css", "data/index.json", "data/u01.json", "data/u02.json", "data/u03.json", "data/u04.json", "data/u05.json", "data/u06.json", "data/u07.json", "data/u08.json", "data/u09.json", "data/u10.json", "data/u11.json", "data/u12.json", "data/u13.json", "data/u14.json", "data/u15.json", "data/u16.json", "data/u17.json", "data/u18.json", "data/u19.json", "data/u20.json", "data/u21.json", "data/u22.json", "data/u23.json", "data/u24.json", "fonts/hanken-grotesk-latin-var.woff2", "fonts/jetbrains-mono-latin-var.woff2", "fonts/kalam-latin-400.woff2", "fonts/kalam-latin-700.woff2", "icons/apple-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "img/hero.svg", "img/logo.svg", "img/snake.svg", "img/u01.svg", "img/u02.svg", "img/u03.svg", "img/u04.svg", "img/u05.svg", "img/u06.svg", "img/u07.svg", "img/u08.svg", "img/u09.svg", "img/u10.svg", "img/u11.svg", "img/u12.svg", "img/u13.svg", "img/u14.svg", "img/u15.svg", "img/u16.svg", "img/u17.svg", "img/u18.svg", "img/u19.svg", "img/u20.svg", "img/u21.svg", "img/u22.svg", "img/u23.svg", "img/u24.svg", "index.html", "js/app.js", "js/book.js", "js/code.js", "js/fluid.js", "js/motion.js", "js/py-worker.js", "js/py.js", "js/state.js", "js/ui.js", "manifest.webmanifest", "vendor/DrawSVGPlugin.min.js", "vendor/Flip.min.js", "vendor/gsap.min.js", "vendor/ScrollTrigger.min.js"], PYFILES = ["vendor/pyodide/numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl", "vendor/pyodide/pandas-3.0.2-cp314-cp314-pyemscripten_2026_0_wasm32.whl", "vendor/pyodide/pyodide-lock.json", "vendor/pyodide/pyodide.asm.mjs", "vendor/pyodide/pyodide.asm.wasm", "vendor/pyodide/pyodide.mjs", "vendor/pyodide/python_dateutil-2.9.0.post0-py2.py3-none-any.whl", "vendor/pyodide/python_stdlib.zip", "vendor/pyodide/pytz-2026.1.post1-py2.py3-none-any.whl", "vendor/pyodide/six-1.17.0-py2.py3-none-any.whl"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![V, MEDIA, PY].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pyfiles') e.ports[0].postMessage(PYFILES); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/video\/.*\.(mp4|vtt)$|\/pdf\//.test(u.pathname)) return e.respondWith(media(e.request, u));
  if (u.pathname.includes('/vendor/pyodide/')) return e.respondWith(keep(e.request));
  if (e.request.mode === 'navigate') return e.respondWith(caches.match('./', { cacheName: V }).then(r => r || fetch(e.request)));
  e.respondWith(caches.match(e.request, { cacheName: V, ignoreSearch: true }).then(r => r || fetch(e.request)));
});
async function keep(req) {
  const c = await caches.open(PY), hit = await c.match(req.url); if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req.url, r.clone()).catch(() => {}); return r;
}
// Saved videos must answer byte-range requests, or they will not play or seek on phones.
async function media(req, u) {
  const hit = await (await caches.open(MEDIA)).match(u.origin + u.pathname); if (!hit) return fetch(req);
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || ''); if (!m) return hit;
  const b = await hit.blob(), size = b.size, a = m[1] ? +m[1] : size - +m[2], z = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${z}/${size}`, 'Content-Length': z - a + 1, 'Accept-Ranges': 'bytes' } });
}
