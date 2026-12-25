import { esc, h, hl, icon, inline1, toast } from './ui.js';
import * as py from './py.js';
import * as motion from './motion.js';
const KEYS = ['Tab', ':', '(', ')', '[', ']', '{', '}', '"', "'", '=', '_', '.', ',', '#', '<', '>', '+', '-', '*'];

export function showCode(c) {
  const lang = c.lang || 'python', e = h(`<div class="cb"><header><b>${esc(c.title || '')}</b><button class="cp" aria-label="Copy code">${icon('copy', 19)}</button>${c.run ? `<button class="run">${icon('play', 18)}Run</button>` : c.desktop ? '<span class="dk">Run this one on your computer</span>' : ''}</header><pre tabindex="0"><code style="all:unset">${hl(c.src, lang)}</code></pre><div class="out" aria-live="polite">${c.out ? `<small>Output</small>${esc(c.out)}` : ''}</div></div>`);
  e.querySelector('.cp').onclick = () => copy(c.src);
  const r = e.querySelector('.run'); if (r) r.onclick = () => { const ed = editor({ src: c.src, title: c.title, small: true }); e.replaceWith(ed); ed.run(); };
  return e;
}
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Copying is blocked by this browser'); } }

export function editor({ src, title = 'Your code', tests, packages, key, state, onPass, small }) {
  const saved = key && state.code(key);
  const e = h(`<div class="cb"><header><b>${esc(title)}</b>${`<button class="rs" aria-label="Put back the first version">${icon('reset', 19)}</button>`}<button class="run">${icon('play', 18)}<span>Run</span></button>${tests ? '<button class="ck run">Check</button>' : ''}</header><div class="ed"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${esc(title)}: code editor"></textarea></div><div class="keys" aria-label="Extra keys">${KEYS.map(k => `<button tabindex="-1">${esc(k)}</button>`).join('')}</div><label class="stdin" hidden>Answers for <code>input()</code>, one on each line<textarea rows="2"></textarea></label><div class="out" aria-live="polite"></div></div>`);
  const ta = e.querySelector('.ed textarea'), pre = e.querySelector('.ed pre'), out = e.querySelector('.out'), io = e.querySelector('.stdin'), runB = e.querySelector('.run'), ckB = e.querySelector('.ck');
  const paint = () => { pre.innerHTML = hl(ta.value) + '\n'; ta.style.height = 'auto'; const lines = ta.value.split('\n').length; ta.style.height = pre.style.minHeight = `calc(${Math.max(small ? 3 : 6, lines) * 1.65}em + 2.2rem)`; io.hidden = !/\binput\s*\(/.test(ta.value); if (key) state.code(key, ta.value === src ? null : ta.value); };
  const ins = t => { ta.focus(); if (!document.execCommand('insertText', false, t)) ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); paint(); };
  ta.value = saved ?? src; ta.oninput = paint; ta.onscroll = () => { pre.scrollLeft = ta.scrollLeft; };
  ta.onkeydown = ev => {
    if (ev.key === 'Tab' && !ev.shiftKey && !e._esc) { ev.preventDefault(); ins('    '); }
    else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); go(!!tests); }
    else if (ev.key === 'Enter') { ev.preventDefault(); const line = ta.value.slice(0, ta.selectionStart).split('\n').pop(); ins('\n' + line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '')); }
    e._esc = ev.key === 'Escape'; // Escape, then Tab, leaves the editor with the keyboard
  };
  e.querySelectorAll('.keys button').forEach(b => { b.onpointerdown = ev => ev.preventDefault(); b.onclick = () => ins(b.textContent === 'Tab' ? '    ' : b.textContent); });
  e.querySelector('.rs').onclick = () => { ta.value = src; paint(); out.innerHTML = ''; e.parentNode?.querySelector('.verdict')?.remove(); };
  let busy = false;
  async function go(check) {
    if (busy) return py.stop();
    busy = true; runB.innerHTML = `${icon('stop', 18)}<span>Stop</span>`; if (ckB) ckB.disabled = true;
    e.parentNode?.querySelector('.verdict')?.remove(); out.innerHTML = '<small></small>'; const cap = out.firstChild; let any = false;
    const r = await py.run({ code: ta.value, tests: check ? tests : null, stdin: io.hidden ? '' : io.querySelector('textarea').value, packages }, {
      note: t => { cap.textContent = t ? t + '…' : any ? 'Output' : ''; },
      print: (t, k) => { any = true; cap.textContent = 'Output'; out.append(k === 'err' ? h(`<span class="err">${esc(t)}</span>`) : t); out.scrollTop = 1e6; },
    });
    busy = false; runB.innerHTML = `${icon('play', 18)}<span>Run</span>`; if (ckB) ckB.disabled = false;
    if (!e.isConnected) return;
    if (!r.ok && r.stage !== 'tests') { cap.textContent = any ? 'Output' : ''; out.append(h(`<span class="er">${r.trace ? esc(r.trace.trim()) + '\n' : ''}${explain(r)}</span>`)); }
    else if (!any && !check) cap.textContent = 'It ran without errors and printed nothing. Use print() to see a value.';
    else if (!any) cap.textContent = '';
    if (check && r.stage !== 'load') {
      const v = h(r.ok ? '<div class="verdict ok"><strong>Correct.</strong> All the checks passed.</div>' : `<div class="verdict"><strong>Not yet.</strong> ${r.stage === 'tests' ? (r.kind === 'AssertionError' ? esc(r.message || 'One check did not match.') : `The check stopped with ${esc(r.kind)}: ${esc(r.message)}`) : 'Your code stopped with an error. Read the last line of the message above.'}</div>`);
      e.after(v); r.ok ? (motion.right(v), onPass?.()) : motion.wrong(v);
    }
  }
  runB.onclick = () => go(false); if (ckB) ckB.onclick = () => go(true);
  e.run = () => go(false); setTimeout(paint); paint(); return e;
}
const WHY = {
  NameError: 'Python does not know this name. Check the spelling, or create it on an earlier line.', SyntaxError: 'Python could not read this line. Look for a missing colon, quote or bracket.', IndentationError: 'The spaces at the start of a line do not match. Use 4 spaces inside a block.',
  TypeError: 'Two values of the wrong kind were used together, or a function got the wrong number of inputs.', ValueError: 'The type is right but the value cannot be used here.', IndexError: 'You asked for a position that the list does not have. Counting starts at 0.', KeyError: 'The dictionary has no such key.', AttributeError: 'This kind of value does not have that method or name.', ZeroDivisionError: 'Something was divided by zero.', ModuleNotFoundError: 'This package is not available in the browser. Run this one on your computer.', EOFError: 'input() ran out of answers. Add them in the box above, one on each line.', RecursionError: 'The function kept calling itself. Check that it has a stopping case.', FileNotFoundError: 'There is no file with that name here.',
};
const explain = r => r.stage === 'stopped' || r.stage === 'load' ? (r.trace ? '' : esc(r.message)) : WHY[r.kind] ? `<small style="margin-top:.5rem;color:#fff">${inline1(WHY[r.kind])}</small>` : '';
