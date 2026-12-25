// One shared Python worker. run() resolves with {ok, ...}; stop() kills an endless loop.
let w, readyP, seq = 0, cur = null;
const LIMIT = 12000;
function boot() {
  w = new Worker(new URL('./py-worker.js', import.meta.url), { type: 'module' });
  readyP = new Promise((res, rej) => {
    w.onmessage = ({ data: m }) => {
      if (m.type === 'ready') return res();
      if (m.type === 'fail') { const e = new Error(m.text); w = null; return rej(e); }
      if (!cur || m.id !== cur.id) return;
      if (m.type === 'done') { const c = cur; cur = null; clearTimeout(c.timer); c.res(m); }
      else if (m.type === 'note') { cur.on.note?.(m.text); if (!m.text) arm(); else clearTimeout(cur.timer); }
      else cur.on.print?.(m.text, m.type);
    };
    w.onerror = e => { w = null; rej(new Error(e.message || 'Python could not start')); };
  });
  readyP.catch(() => {});
}
function arm() { clearTimeout(cur.timer); cur.timer = setTimeout(() => stop('This ran for 12 seconds without finishing, so it was stopped. Look for a loop that never ends.'), LIMIT); }
export const warm = () => { if (!w) boot(); };
export const isWarm = () => !!w;
export function stop(message = 'Stopped.') {
  if (!w) return; const c = cur; cur = null; w.terminate(); w = null;
  if (c) { clearTimeout(c.timer); c.res({ ok: false, stage: 'stopped', kind: 'Stopped', message, trace: message }); }
  boot();
}
export async function run({ code, tests, stdin, packages }, on = {}) {
  if (cur) stop();
  if (!w) { on.note?.('Starting Python. The first time takes a few seconds'); boot(); }
  try { await readyP; } catch (e) {
    return { ok: false, stage: 'load', kind: 'Offline', message: 'Python has not been saved on this device yet. Connect to the internet once and press Run again.', trace: '' };
  }
  on.note?.('');
  return new Promise(res => { cur = { id: ++seq, on, res }; arm(); w.postMessage({ id: cur.id, code, tests, stdin, packages }); });
}
