// Runs Python off the main thread, so an endless loop never freezes the page.
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
let py;
const ready = (async () => {
  py = await loadPyodide({ indexURL: new URL('../vendor/pyodide/', import.meta.url).href });
  py.runPython(`
import sys, traceback, builtins
def _clean(e):
    tb = e.__traceback__
    while tb and tb.tb_frame.f_code.co_filename not in ("main.py", "tests.py"):
        tb = tb.tb_next
    if isinstance(e, SyntaxError) or tb is None:
        return "".join(traceback.format_exception_only(e))
    return "".join(traceback.format_exception(type(e), e, tb))
_real_input = builtins.input
def _input(prompt=""):
    a = _real_input(prompt); print(a); return a
builtins.input = _input
`);
  postMessage({ type: 'ready' });
})().catch(e => postMessage({ type: 'fail', text: String(e.message || e) }));

onmessage = async ({ data: { id, code, tests, stdin, packages } }) => {
  await ready;
  const send = (type, text) => postMessage({ id, type, text });
  const dec = new TextDecoder(); let sent = 0;
  const write = kind => ({ write: b => { if (sent < 40000) { sent += b.length; send(kind, dec.decode(b)); } return b.length; }, isatty: false });
  try {
    if (/\b(pandas|numpy)\b/.test(code) || packages?.includes('pandas')) { send('note', 'Loading pandas'); await py.loadPackage('pandas', { messageCallback() {} }); await py.runPythonAsync('import pandas'); send('note', ''); }
    const lines = (stdin || '').split('\n'); let i = 0;
    py.setStdin({ stdin: () => i < lines.length && stdin ? lines[i++] : null });
    py.setStdout(write('out')); py.setStderr(write('err'));
    const g = py.toPy({ __name__: '__main__' });
    const clean = py.globals.get('_clean');
    // Every run starts clean: an empty folder and fresh logging settings.
    py.runPython(`
import os, tempfile, sys
os.chdir(tempfile.mkdtemp())
if "logging" in sys.modules:
    _l = sys.modules["logging"]; _l.root.handlers.clear(); _l.root.setLevel(_l.WARNING); _l.root.manager.loggerDict.clear()
`);
    const run = async (src, filename) => {
      // Catch inside Python so the message shows only the learner's own lines.
      py.globals.set('_src', src); py.globals.set('_fn', filename); py.globals.set('_g', g);
      return py.runPythonAsync(`
import linecache, ast, inspect
linecache.cache[_fn] = (len(_src), None, _src.splitlines(True), _fn)
_err = None
try:
    _c = compile(_src, _fn, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT, dont_inherit=True)
    _r = eval(_c, _g)
    if inspect.isawaitable(_r): await _r
except SystemExit: pass
except BaseException as e: _err = (type(e).__name__, str(e), _clean(e))
sys.stdout.flush(); sys.stderr.flush()
_err`);
    };
    const bad = async (src, fn) => { const r = await run(src, fn); if (!r) return null; const v = r.toJs(); r.destroy(); return v; };
    let e = await bad(code, 'main.py');
    if (e) return postMessage({ id, type: 'done', ok: false, stage: 'code', kind: e[0], message: e[1], trace: e[2] });
    if (tests) {
      e = await bad(tests, 'tests.py');
      if (e) return postMessage({ id, type: 'done', ok: false, stage: 'tests', kind: e[0], message: e[1], trace: e[2] });
    }
    clean.destroy(); g.destroy();
    postMessage({ id, type: 'done', ok: true });
  } catch (x) { postMessage({ id, type: 'done', ok: false, stage: 'code', kind: 'Error', message: String(x.message || x), trace: String(x.message || x) }); }
};
