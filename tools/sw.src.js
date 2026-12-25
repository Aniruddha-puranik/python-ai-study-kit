// Made by tools/build.py from tools/sw.src.js. Do not edit site/sw.js by hand.
const V = 'shell-__VERSION__', MEDIA = 'media-v1', PY = 'python-314.0.8';
const FILES = __FILES__, PYFILES = __PY__;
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
