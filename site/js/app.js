import { esc, md, inline1, hand, h, icon, ring, toast, diagram, layoutDiagram } from './ui.js';
import { state } from './state.js';
import { showCode, editor, copy } from './code.js';
import * as motion from './motion.js';
import { warm } from './py.js';
import { fluid } from './fluid.js';
import { book } from './book.js';

const main = document.getElementById('main'), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cache = {}; let IDX, install;
const get = async f => cache[f] ??= await fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const pad = n => String(n).padStart(2, '0'), unitData = n => get(`data/u${pad(n)}.json`);
const meta = n => IDX.units.find(u => u.n === n), prog = u => state.progress(u.n, u.topics.length);
const mins = s => `${Math.floor(s / 60)}:${pad(Math.round(s % 60))}`;
const NAV = [['', 'Learn', 'learn'], ['notes', 'Notes', 'pen'], ['play', 'Code', 'code'], ['revise', 'Revise', 'cards'], ['me', 'My course', 'me']];

/* pieces */
function table(t, name) { return `<div class="tblw" tabindex="0" role="region" aria-label="Table: ${esc(name.replaceAll('`', ''))}"><table><thead><tr>${t.cols.map(c => c ? `<th scope="col">${inline1(c)}</th>` : '<td></td>').join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${inline1(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function notePage(p) {
  const e = h(`<article class="pg"><h3>${hand(p.title)}</h3></article>`);
  for (const b of p.blocks) e.append(b.t === 'dia' ? diagram(b.d, true) : h({
    h: () => `<h4>${hand(b.x)}</h4>`, p: () => `<p>${hand(b.x)}</p>`, li: () => `<ul>${b.x.map(x => `<li>${hand(x)}</li>`).join('')}</ul>`, num: () => `<ol>${b.x.map(x => `<li>${hand(x)}</li>`).join('')}</ol>`,
    box: () => `<div class="bx">${hand(b.x)}</div>`, code: () => `<pre>${esc(b.x)}</pre>`, trick: () => `<div class="tr"><b>Trick:</b> ${hand(b.x)}</div>`,
    tbl: () => `<table><tr>${b.cols.map(c => c ? `<th scope="col">${hand(c)}</th>` : '<td></td>').join('')}</tr>${b.rows.map(r => `<tr>${r.map(c => `<td>${hand(c)}</td>`).join('')}</tr>`).join('')}</table>`,
  }[b.t]()));
  return e;
}
const noteBlocks = async n => (await unitData(n)).notes.map(p => [...notePage(p).children]);
const noteFonts = () => Promise.all(['400 18px Kalam', '700 18px Kalam', '500 14px JB'].map(f => document.fonts.load(f).catch(() => {})));
const noteCover = (big, small, name) => `<img src="img/snake.svg" alt=""><span class="lab"><b>${esc(big)}</b><span>${esc(small)}</span>${name ? `<i>${esc(name)}</i>` : ''}</span>`;
function layDia() { $$('.dia', main).forEach(layoutDiagram); }
let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(layDia, 80); }).observe(main);

/* home */
const glass = '<svg viewBox="0 0 90 100" aria-hidden="true"><defs><clipPath id="gl"><path d="M14 8h62l-8 82H22z"/></clipPath></defs><path d="M10 4h70L71 95H19z" fill="#CCE6E3"/><g clip-path="url(#gl)"><g class="tea"><path d="M10 26h70v70H10z" fill="#00453C"/><path d="M10 26h70v9H10z" fill="#7FC0B8"/></g></g><path d="M20 12l6 70" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/></svg>';
const cap = u => `Unit ${u.n}, ${esc(u.title)}`;
function greeting(started, all, cur) {
  const n = esc(state.name), t = new Date().getHours(), day = t < 5 ? 'Hello' : t < 12 ? 'Good morning' : t < 17 ? 'Good afternoon' : 'Good evening', part = SECS.find(x => x[0] === state.part && x[0] !== 'watch' && state.last === cur.n);
  if (all) return { h: n ? `You did it, ${n}` : 'You finished the course', p: 'Every unit is done. Turn a few interview cards each day to keep it fresh.', a: 'Revise with cards', u: '#/revise' };
  if (started) return { h: n ? `${day}, ${n}` : 'Welcome back', p: `Let’s pick up where we left off: ${cap(cur)}${part ? `, at ${part[1]}` : ''}.`, a: `Continue unit ${cur.n}`, u: `#/u/${cur.n}${part ? `/${part[0]}` : ''}` };
  return { h: n ? `Ready to start, ${n}?` : 'Learn Python by seeing what it does', p: `From your first line of code to building with AI. ${IDX.units.length} units, each with a short video, notes, diagrams and practice you can run here.`, a: 'Start unit 1', u: '#/u/1' };
}
function home() {
  const next = IDX.units.find(u => prog(u) < 1), started = !!meta(state.last) || IDX.units.some(u => prog(u) > 0), last = meta(state.last), cur = last && prog(last) < 1 ? last : next || IDX.units.at(-1), g = greeting(started, !next, cur);
  main.innerHTML = `<div class="wrap"><section class="hero"><div><h1>${g.h}</h1><p class="lead">${g.p}</p><div class="row"><a class="btn big star" href="${g.u}">${g.a}</a><button class="btn ghost big inst" hidden>${icon('down')}Install app</button></div></div>
  <div class="trace"><div class="stagebox"><div class="vars"><div><small>order</small><span data-v="order">&nbsp;</span></div><div><small>cups</small><span data-v="cups">&nbsp;</span></div></div><div class="glasses">${[1, 2, 3].map(() => `<figure>${glass}<figcaption>&nbsp;</figcaption></figure>`).join('')}</div></div>
  <pre aria-label="Example program"><span><i class="t-f">cups</i> = <i class="t-n">0</i></span><span><i class="t-k">for</i> order <i class="t-k">in</i> [<i class="t-s">"Asha"</i>, <i class="t-s">"Ravi"</i>, <i class="t-s">"Zoya"</i>]:</span><span>    cups = cups + <i class="t-n">1</i></span><span>    <i class="t-f">print</i>(<i class="t-s">"Chai for"</i>, order)</span></pre><div class="tracebar"><p aria-live="off"></p><button></button></div></div></section>
  ${IDX.stages.map(([n, t, d]) => { const us = IDX.units.filter(u => u.stage === n); if (!us.length) return ''; const done = us.filter(u => prog(u) >= 1).length; return `<section class="stage"><div><h2>${t}</h2><p>${d}</p><p class="mute">${done ? `${done} of ${us.length} done` : `${us.length} unit${us.length > 1 ? 's' : ''}`}</p></div><div class="ulist glass">${us.map((u, i) => { const p = prog(u), on = x => x && prog(x) >= 1 ? ' class="on"' : ''; return `<a class="u spot" href="#/u/${u.n}"><span class="rail">${i ? `<i${on(us[i - 1])}></i>` : ''}${ring(p, 44, u.n, u === cur)}${us[i + 1] ? `<i${on(u)}></i>` : ''}</span><img src="img/u${pad(u.n)}.svg" alt="" loading="lazy" width="148" height="92"><div><h3>${esc(u.title)}</h3><p>${esc(u.idea.replaceAll('`', ''))}</p><small>${u.minutes} min${u.secs ? `, video ${mins(u.secs)}` : ''}</small></div></a>`; }).join('')}</div></section>`; }).join('')}</div>`;
  $$('.trace button', main).forEach(b => { b.dataset.play = icon('play'); b.dataset.stop = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>'; });
  wireInstall(); motion.page(main, () => motion.path(main)); motion.trace($('.trace', main));
  if (!state.asked) welcome(started); else motion.words($('h1', main));
}
const snake = '<svg class="snake" viewBox="92 66 352 360" aria-hidden="true"><g fill="none" stroke-linecap="round"><path class="sb" d="M136 380H290a62 62 0 0 0 0-124H222a62 62 0 0 1 0-124H312" stroke="#008272" stroke-width="66"/><path class="stripes" d="M172.0 380.0L190.0 380.0M234.0 380.0L252.0 380.0M296.0 379.7L313.4 375.4M345.2 346.3L351.0 329.3M343.6 286.9L332.5 272.8M292.8 256.1L274.8 256.0M230.8 256.0L212.8 255.3M175.1 234.5L165.4 219.4M162.5 176.4L170.1 160.1M204.7 134.5L222.4 132.0" stroke="#7FC0B8" stroke-width="66" stroke-linecap="butt"/><path class="st" d="M372 138h34m18-15-18 15 18 15" stroke="var(--link)" stroke-width="13" stroke-linejoin="round"/></g><g class="sh"><path d="M268 132c0-34 26-50 58-50 36 0 62 24 62 54s-26 52-62 52c-32 0-58-20-58-56z" fill="#008272"/><circle cx="338" cy="120" r="15" fill="#fff"/><circle cx="341" cy="119" r="8" fill="#252423"/></g></svg>';
function welcome(back) {
  if ($('.hi')) return; const d = h(`<dialog class="hi glass" aria-labelledby="hi-t"><form>${snake}<h2 id="hi-t">${back ? 'Welcome back! What is your name?' : 'Hello! What is your name?'}</h2><p>The app greets you with it and remembers where you stopped. Your name stays on this device.</p><label for="hi-n">Your name</label><input id="hi-n" class="srch" maxlength="24" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="go"><p class="hint" role="alert"></p><button class="btn big">${back ? 'Continue' : 'Let’s start'}</button><button type="button" class="btn ghost skipn">Skip for now</button></form></dialog>`), i = $('input', d);
  const out = () => { d.remove(); if (location.hash.replace(/^#\/?/, '') === '') { home(); if (state.name) motion.sparks($('h1', main)); main.focus({ preventScroll: true }); } };
  $('form', d).onsubmit = e => { e.preventDefault(); if (!i.value.trim()) { $('.hint', d).textContent = 'Type a name, or choose Skip for now.'; i.focus(); return motion.wrong(i); } state.name = i.value; d.close(); };
  $('.skipn', d).onclick = () => d.close(); d.onclose = () => { state.asked = true; out(); };
  document.body.append(d); d.showModal(); i.focus(); motion.slither($('.snake', d));
}

/* unit */
const SECS = [['watch', 'Watch'], ['learn', 'Learn'], ['notes', 'Notes'], ['practice', 'Practice'], ['quiz', 'Quiz'], ['interview', 'Interview']];
async function unitPage(n, sec) {
  const u = await unitData(n); if (shown !== `u/${n}`) return; // another page was opened meanwhile
  const m = meta(n), S = state.unit(n); if (state.last !== n) state.part = ''; state.last = n;
  const v = `video/u${pad(n)}`;
  main.innerHTML = `<div class="wrap uhead"><div><p class="crumb">${esc(IDX.stages[u.stage - 1][1])}, unit ${n} of ${IDX.units.length}</p><h1>${esc(u.title)}</h1><p class="idea">${inline1(u.idea)}</p></div><div class="art" aria-hidden="true"></div></div>
  <nav class="tabs" aria-label="In this unit"><div class="wrap">${SECS.map(([k, t]) => `<a href="#/u/${n}/${k}" data-s="${k}">${t}</a>`).join('')}</div></nav><div class="wrap">
  <section class="sec" id="s-watch"><h2 class="sr">Watch</h2><div class="watch"><div>${m.hasVideo ? `<video controls playsinline preload="metadata" poster="${v}.jpg"><source src="${v}.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="${v}.vtt"></video><div class="row" style="margin-top:.8rem"><button class="btn ghost sv"></button><details class="inl"><summary>Read the words</summary><div>${u.words.map(s => `<p style="margin-bottom:.7rem">${esc(s.join(' '))}</p>`).join('')}</div></details></div>` : `<div class="novideo"><b>The video for this unit is not ready yet</b><span>The lesson below covers everything in it.</span></div>`}</div><div><h3>After this unit you can</h3><ul class="ticks">${u.outcomes.map(x => `<li>${inline1(x)}</li>`).join('')}</ul><h3 style="margin-top:1.3rem">In a real job</h3><p>${inline1(u.jobskill)}</p></div></div><div class="hook">${md(u.hook)}</div></section>
  <section class="sec" id="s-learn"><h2>Learn</h2><p class="mute">Read one idea at a time. Press Run on any example, change it, and run it again.</p><div class="tl"></div></section>
  <section class="sec" id="s-notes"><h2>Handwritten notes</h2><p class="mute">A small notebook to read the night before an interview. Open it, then turn the pages. <a href="pdf/Handwritten_Notes.pdf" download>Download all notes as a PDF</a></p><div class="nb"></div></section>
  <section class="sec" id="s-practice"><h2>Practice</h2><p class="mute">Write it yourself, then press Check. Your code is saved on this device.</p><div class="pl"></div></section>
  <section class="sec" id="s-quiz"><h2>Quiz</h2><p class="mute">Six questions. Get five right to finish this part.</p><div class="quiz"></div></section>
  <section class="sec" id="s-interview"><h2>Interview questions</h2><p class="mute">Say your answer aloud first, then open it.</p>${u.interview.map(q => `<details><summary>${inline1(q.q)}</summary><div>${md(q.a)}</div></details>`).join('')}
  <div class="two" style="margin-top:2.6rem"><div><h3>Remember</h3><ul class="ticks">${u.recall.map(x => `<li>${inline1(x)}</li>`).join('')}</ul></div><div class="ask"><h3>Learn this with an AI assistant</h3><blockquote>${esc(u.ai.prompt)}</blockquote><button class="btn cpai">${icon('copy', 19)}Copy prompt</button><p style="margin-top:1rem"><b>Check its answer:</b> ${inline1(u.ai.check)}</p></div></div>
  <p class="mute" style="margin-top:2rem">Official docs: ${u.sources.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join(', ')}</p></section>
  <div class="pn">${n > 1 ? `<a class="btn ghost" href="#/u/${n - 1}">${icon('back', 18)}${esc(meta(n - 1).title)}</a>` : '<span></span>'}${meta(n + 1) ? `<a class="btn" href="#/u/${n + 1}">${esc(meta(n + 1).title)}${icon('next', 18)}</a>` : ''}</div></div>`;
  // Build the page in short steps, so the top shows at once and slow phones stay responsive.
  const tl = $('.tl'), rest = async () => { await new Promise(r => setTimeout(r)); return tl.isConnected; };
  const vid = $('video'); if (vid) { vid.ontimeupdate = () => { if (vid.duration && vid.currentTime / vid.duration > .85 && !S.video) { state.setVideo(n); finished(n); } }; saveBtn($('.sv'), n, m); } else if (!S.video) state.setVideo(n);
  fetch(`img/u${pad(n)}.svg`).then(r => r.ok ? r.text() : '').then(t => { const s = t && new DOMParser().parseFromString(t, 'image/svg+xml').documentElement; if (s?.nodeName === 'svg' && tl.isConnected) { $('.art').append(s); motion.addMotion(() => motion.cover(s)); } }).catch(() => {});
  motion.page(main);
  for (const [i, t] of u.topics.entries()) {
    if (i % 2 === 0 && !await rest()) return;
    const e = h(`<article class="topic"><div class="num" aria-hidden="true">${i + 1}</div><div><h3>${inline1(t.h)}</h3><div class="txt">${md(t.plain)}</div><p class="like">${inline1(t.like)}</p></div></article>`), b = e.lastElementChild;
    (t.code || []).forEach(c => { b.append(showCode(c)); if (c.say) b.append(h(`<p class="say">${inline1(c.say)}</p>`)); });
    if (t.diagram) b.append(diagram(t.diagram));
    if (t.points?.length) b.append(h(`<ul class="pts">${t.points.map(x => `<li>${inline1(x)}</li>`).join('')}</ul>`));
    if (t.table) b.append(h(table(t.table, t.h)));
    if (t.trap) { const x = h('<div class="trap"><div><h4>Common mistake</h4></div><div><h4>Write this instead</h4></div></div>'); x.children[0].append(bare(t.trap.bad)); x.children[1].append(bare(t.trap.good)); x.append(h(`<p>${inline1(t.trap.why)}</p>`)); b.append(x); }
    const g = h(`<button class="btn ghost got" aria-pressed="${S.topics.includes(i)}">${icon('check', 19)}<span>${S.topics.includes(i) ? 'Understood' : 'I understand this'}</span></button>`);
    g.onclick = () => { const on = state.toggleTopic(n, i); g.setAttribute('aria-pressed', on); g.lastChild.textContent = on ? 'Understood' : 'I understand this'; if (on) { motion.right(g); motion.sparks(g); finished(n); } };
    b.append(g); tl.append(e);
  }
  if (!await rest()) return;
  await noteFonts(); if (!tl.isConnected) return;
  book($('.nb'), { segs: [n], title: () => u.title, cover: noteCover(u.title, `Unit ${n} notes`, state.name), start: () => null, load: noteBlocks });
  if (!await rest()) return;
  u.practice.forEach((p, i) => {
    const e = h(`<div class="ex"><h3>${esc(p.title)}<span class="lv">${{ easy: 'Easy', medium: 'Medium', stretch: 'Stretch' }[p.level]}</span></h3><div class="txt">${md(p.task)}</div><div class="ew"></div><details class="inl"><summary>Give me a hint</summary><div>${md(p.hint)}</div></details><br><details class="inl"><summary>Show one solution</summary><div style="max-width:none"></div></details></div>`);
    $('.ew', e).append(editor({ src: p.starter, title: 'Your code', tests: p.tests, packages: p.packages, key: `p${n}.${i}`, state, onPass: () => { state.passPractice(n, i); motion.sparks($('.verdict', e)); finished(n); } }));
    e.lastElementChild.lastElementChild.append(showCode({ src: p.solution, title: 'One solution' })); $('.pl').append(e);
  });
  $('.pl').append(h(`<div class="ex"><h3>Unit project: ${esc(u.project.title)}</h3><div class="txt">${md(u.project.brief)}</div><ol class="pts" style="counter-reset:n">${u.project.steps.map((x, i) => `<li>${i + 1}. ${inline1(x)}</li>`).join('')}</ol><p><b>It is done when</b></p><ul class="ticks">${u.project.done.map(x => `<li>${inline1(x)}</li>`).join('')}</ul></div>`));
  quiz($('.quiz'), u); $('.cpai').onclick = () => copy(u.ai.prompt);
  await document.fonts.ready; if (!await rest()) return; layDia(); motion.addMotion(() => motion.drawDiagrams(tl));
  const tabs = $$('.tabs a'), obs = new IntersectionObserver(() => { let c = 'watch'; for (const [k] of SECS) if ($(`#s-${k}`)?.getBoundingClientRect().top < 190) c = k; if (scrollY) state.part = c; tabs.forEach(a => { const on = a.dataset.s === c; if (on && !a.classList.contains('on')) a.parentNode.scrollTo({ left: a.offsetLeft - 80, behavior: motion.calm() ? 'auto' : 'smooth' }); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20), rootMargin: '-180px 0px 0px' });
  SECS.forEach(([k]) => obs.observe($(`#s-${k}`))); leave = () => obs.disconnect();
  if (sec) $(`#s-${sec}`)?.scrollIntoView();
}
const bare = src => { const e = showCode({ src }); $('header', e).remove(); $('.out', e).remove(); return e; };
let wasDone = {}; function finished(n) { const p = prog(meta(n)); if (p >= 1 && !wasDone[n]) { wasDone[n] = 1; toast(`Unit ${n} finished`); } else if (p < 1) wasDone[n] = 0; }

function quiz(box, u) {
  let i = 0, score = 0;
  const show = () => {
    const q = u.quiz[i];
    box.innerHTML = `<div class="qb"><i style="transform:scaleX(${i / u.quiz.length})"></i></div><p class="mute" style="margin-top:.8rem">Question ${i + 1} of ${u.quiz.length}</p><h3>${inline1(q.q)}</h3>${q.o.map((o, k) => `<button class="opt" data-k="${k}"><span class="mk"></span><span>${inline1(o)}</span></button>`).join('')}<div class="why" aria-live="polite"></div>`;
    $$('.opt', box).forEach(b => b.onclick = () => {
      const ok = +b.dataset.k === q.a; score += ok; const all = $$('.opt', box); all.forEach(x => x.disabled = true); all[q.a].classList.add('right'); all[q.a].firstChild.innerHTML = icon('check', 16);
      if (ok) { motion.right(b); motion.sparks(b); } else { b.classList.add('wrong'); b.firstChild.innerHTML = icon('x', 14); motion.wrong(b); }
      const w = $('.why', box); w.innerHTML = `<p style="margin:1rem 0"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${inline1(q.why)}</p><button class="btn">${i + 1 < u.quiz.length ? 'Next question' : 'See my score'}</button>`; const nx = $('button', w); nx.onclick = () => { i++; i < u.quiz.length ? show() : end(); }; nx.focus({ preventScroll: true });
    });
    if (i) motion.appear($('h3', box));
  };
  const end = () => { state.setQuiz(u.n, score); box.innerHTML = `<div class="score">${score} of ${u.quiz.length}</div><p style="margin:.7rem 0 1.2rem">${score >= 5 ? 'This part is finished.' : 'Read the topics you missed, then try again. Five right finishes this part.'}</p><button class="btn">Try again</button>`; $('button', box).onclick = () => { i = score = 0; show(); }; motion.appear(box.firstChild); finished(u.n); };
  show();
}

/* saving videos for offline use */
const MEDIA = 'media-v1', vurl = (n, x) => new URL(`video/u${pad(n)}.${x}`, location.href.split('#')[0]).href;
const isSaved = async n => 'caches' in window && !!(await (await caches.open(MEDIA)).match(vurl(n, 'mp4')));
async function saveVideo(n) { const c = await caches.open(MEDIA); for (const x of ['vtt', 'mp4']) { const r = await fetch(vurl(n, x), { cache: 'reload' }); if (!r.ok) throw new Error(r.status); await c.put(vurl(n, x), r); } navigator.storage?.persist?.(); }
async function dropVideo(n) { const c = await caches.open(MEDIA); await c.delete(vurl(n, 'mp4')); await c.delete(vurl(n, 'vtt')); }
async function saveBtn(b, n, m, after) {
  if (!('caches' in window)) return b.remove();
  const paint = on => { b.disabled = false; b.innerHTML = on ? `${icon('check', 18)}Saved` : `${icon('down', 18)}Save offline (${m.mb} MB)`; b.setAttribute('aria-label', on ? `Saved, unit ${n} video. Press to remove it from this device` : `Save offline (${m.mb} MB), unit ${n} video`); b.dataset.on = on ? 1 : ''; };
  paint(await isSaved(n));
  b.onclick = async () => { if (b.dataset.on) { await dropVideo(n); paint(false); toast('Removed from this device'); } else { b.disabled = true; b.textContent = 'Saving…'; try { await saveVideo(n); paint(true); } catch { paint(false); toast('Could not save. Check your internet and free space.'); } } after?.(); };
}

/* notes, code, revise, my course, search */
async function notes(sel) {
  main.innerHTML = `<div class="wrap page"><h1>Handwritten notes</h1><p>All 24 units in one notebook. Open it, then turn the pages.</p><h2 class="sr">The notebook</h2><div></div><h2>Take it with you</h2><div class="row"><a class="btn ghost" href="pdf/Handwritten_Notes.pdf" download>${icon('down', 19)}All notes, PDF</a><a class="btn ghost" href="pdf/Study_Book.pdf" download>${icon('down', 19)}Full study book, PDF</a></div></div>`;
  await noteFonts(); const box = $('.page>div'); if (!box || shown !== 'notes') return; const mark = () => meta(state.note?.[0]) ? state.note : null;
  const toc = () => [IDX.stages.flatMap(([k, t]) => [h(`<h4>${esc(t)}</h4>`), h(`<ul class="toc">${IDX.units.filter(u => u.stage === k).map(u => `<li><button data-go="${u.n}">${u.n}. ${esc(u.title)}</button></li>`).join('')}</ul>`)])]; 
  const b = book(box, { segs: [0, ...IDX.units.map(u => u.n)], keys: true, title: n => n > 0 ? `${n}. ${meta(n).title}` : '', cover: noteCover('Python to AI', 'Handwritten notes', state.name), start: mark,
    load: async n => { if (n) return noteBlocks(n); const [x] = toc(); x.unshift(h('<h3>Contents</h3>')); return [x]; }, seen: (n, i) => { state.note = n ? [n, i] : null; history.replaceState(null, '', n ? `#/notes/${n}` : '#/notes'); } });
  motion.page(main); if (meta(+sel)) setTimeout(() => b.open(mark()?.[0] === +sel ? mark() : [+sel, 0]), motion.calm() ? 0 : 500);
}
function play() {
  warm();
  main.innerHTML = `<div class="wrap page"><h1>Write code</h1><p>Real Python 3.14, running on this device. Nothing is sent anywhere.</p><div class="pw"></div><p class="mute">Press Ctrl and Enter to run. In the editor, Tab adds four spaces; press Escape first to move on with Tab.</p></div>`;
  $('.pw').append(editor({ src: 'menu = {"masala chai": 15, "ginger chai": 20, "bun": 25}\n\nfor item, price in menu.items():\n    print(f"{item:<12} Rs {price}")\n\nprint("Total:", sum(menu.values()))\n', title: 'main.py', key: 'play', state })); motion.page(main);
}
function revise() {
  main.innerHTML = `<div class="wrap page"><h1>Revise</h1><p>Read the question, say the answer aloud, then turn the card.</p><div class="chips">${[['q', 'All interview questions'], ...IDX.stages.map(s => [s[0], s[1]])].map(([k, t], i) => `<button data-k="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div><div class="deck"></div></div>`;
  let cards = [], i = 0, on = false; const deck = $('.deck');
  const pick = k => { cards = IDX.units.filter(u => k === 'q' || u.stage === +k).flatMap(u => u.interview.map(q => [u, q])); for (let a = cards.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [cards[a], cards[b]] = [cards[b], cards[a]]; } i = 0; show(1); };
  const show = d => { on = false; const [u, q] = cards[i]; deck.innerHTML = `<button class="card" aria-live="polite"><span class="f"><small>Unit ${u.n}, ${esc(u.title)}</small><span>${inline1(q.q)}</span></span><span class="b" aria-hidden="true"><span>${inline1(q.a)}</span></span></button><div class="row"><button class="btn ghost" data-d="-1" aria-label="Previous card">${icon('back', 19)}</button><button class="btn tn">Show the answer</button><button class="btn ghost" data-d="1" aria-label="Next card">${icon('next', 19)}</button></div><p class="mute" style="text-align:center;margin-top:.8rem">Card ${i + 1} of ${cards.length}</p>`;
    const c = $('.card', deck), turn = () => { on = !on; motion.flip(c, on); $('.f', c).toggleAttribute('aria-hidden', on); $('.b', c).setAttribute('aria-hidden', !on); $('.tn', deck).textContent = on ? 'Show the question' : 'Show the answer'; }; c.onclick = $('.tn', deck).onclick = turn;
    $$('[data-d]', deck).forEach(b => b.onclick = () => { i = (i + +b.dataset.d + cards.length) % cards.length; show(+b.dataset.d); }); motion.slideCard(c, d); };
  $$('.chips button').forEach(b => b.onclick = () => { $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); pick(b.dataset.k); });
  pick('q'); motion.page(main);
}
async function me() {
  const ps = IDX.units.map(prog), all = ps.reduce((a, b) => a + b, 0) / ps.length, tot = IDX.units.reduce((a, u) => a + u.mb, 0);
  main.innerHTML = `<div class="wrap page"><h1>${state.name ? `${esc(state.name)}’s course` : 'My course'}</h1><p>Your progress is kept on this device only.</p><div class="stats glass">${ring(all, 116, '', true)}<div><h2 style="margin:0 0 .4rem"><span class="pc">${Math.round(all * 100)}</span>% done</h2><ul><li>${ps.filter(p => p >= 1).length} of ${ps.length} units finished</li><li>${IDX.units.reduce((a, u) => a + state.unit(u.n).practice.length, 0)} of ${ps.length * 3} practice tasks solved</li><li>${state.days.length} day${state.days.length === 1 ? '' : 's'} of study</li></ul></div></div>
  <h2><label for="nm">Your name</label></h2><form class="row nmf"><input id="nm" class="srch" maxlength="24" autocomplete="given-name" autocapitalize="words" spellcheck="false" value="${esc(state.name)}"><button class="btn">Save name</button></form>
  <h2>Install the app</h2><p class="ihelp" style="max-width:60ch"></p><button class="btn inst" hidden style="margin-top:.8rem">${icon('down')}Install app</button>
  <h2>Use it without internet</h2><p style="max-width:60ch;margin-bottom:1rem">Lessons, notes and quizzes are saved by themselves. Save Python and the videos here.</p><div class="row" style="margin-bottom:1rem"><button class="btn svpy">${icon('down', 18)}Save Python (21 MB)</button><button class="btn ghost svall">${icon('down', 18)}Save all videos (${Math.round(tot)} MB)</button></div><ul class="off">${IDX.units.filter(u => u.hasVideo).map(u => `<li><span>${u.n}. ${esc(u.title)}</span><button class="btn ghost" data-n="${u.n}"></button></li>`).join('')}</ul>
  <h2>Move to another device</h2><div class="row"><button class="btn ghost ex1">Save progress to a file</button><label class="btn ghost">Load a progress file<input type="file" accept="application/json,.json" hidden></label><button class="btn ghost rst">Start over</button></div></div>`;
  $('.ihelp').textContent = matchMedia('(display-mode: standalone)').matches ? 'The app is installed on this device.' : /iPhone|iPad/.test(navigator.userAgent) ? 'In Safari, tap Share, then Add to Home Screen.' : 'Press the button, or open your browser menu and choose Install app or Add to Home screen.';
  $('.nmf').onsubmit = e => { e.preventDefault(); state.name = $('#nm').value; toast(state.name ? `Saved. Hello, ${state.name}` : 'Name removed'); $('h1', main).textContent = state.name ? `${state.name}’s course` : 'My course'; };
  wireInstall(); const bs = $$('.off button'); bs.forEach(b => saveBtn(b, +b.dataset.n, meta(+b.dataset.n)));
  $('.svall').onclick = async ev => { const b = ev.currentTarget; b.disabled = true; let k = 0; const todo = IDX.units.filter(u => u.hasVideo); try { for (const u of todo) { b.textContent = `Saving ${++k} of ${todo.length}…`; if (!await isSaved(u.n)) await saveVideo(u.n); } toast('All videos are saved'); } catch { toast('Stopped. Check your internet and free space, then try again.'); } if (b.isConnected) me(); };
  $('.svpy').onclick = async ev => { const b = ev.currentTarget; b.disabled = true; b.textContent = 'Saving…'; try { const sw = (await navigator.serviceWorker.ready).active, ch = new MessageChannel(), fs = await new Promise(r => { ch.port1.onmessage = e => r(e.data); sw.postMessage('pyfiles', [ch.port2]); }), c = await caches.open('python-314.0.8'); for (const f of fs) { const url = new URL(f, location.href.split('#')[0]).href; if (!await c.match(url)) await c.add(url); } b.innerHTML = `${icon('check', 18)}Python is saved`; } catch { b.disabled = false; b.textContent = 'Try again'; toast('Could not save Python. Check your internet.'); } };
  $('.ex1').onclick = () => { const a = h(`<a download="python-to-ai-progress.json" href="${URL.createObjectURL(new Blob([state.exportText()], { type: 'application/json' }))}"></a>`); a.click(); };
  $('.page input[type=file]').onchange = async ev => { try { state.importText(await ev.target.files[0].text()); toast('Progress loaded'); paintTheme(); me(); } catch { toast('That is not a progress file from this app'); } };
  $('.rst').onclick = () => { if (confirm('Delete your name, all progress and saved code on this device?')) { state.reset(); paintTheme(); me(); } };
  motion.page(main, () => { motion.ringTo($('.stats .ring'), 0); motion.count($('.pc'), Math.round(all * 100)); });
}
function search() {
  main.innerHTML = `<div class="wrap page"><h1>Search</h1><p>Find a topic, a task or an interview question.</p><input class="srch" type="search" placeholder="For example: loop, JSON, agent" aria-label="Search the course"><div class="hits" style="margin-top:1rem" aria-live="polite"></div></div>`;
  const rows = IDX.units.flatMap(u => [[u.title, u.idea.replaceAll('`', ''), `#/u/${u.n}`, u], ...u.topics.map(t => [t, '', `#/u/${u.n}/learn`, u]), ...u.tasks.map(t => [t[0], 'Practice task', `#/u/${u.n}/practice`, u]), ...u.interview.map(q => [q.q, 'Interview question', `#/u/${u.n}/interview`, u]), ...u.recall.map(r => [r, '', `#/u/${u.n}/interview`, u])]);
  const i = $('.srch'), out = $('.hits');
  i.oninput = () => { const w = i.value.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return out.innerHTML = ''; const r = rows.filter(x => w.every(k => (x[0] + ' ' + x[1]).toLowerCase().includes(k))).slice(0, 40); out.innerHTML = r.length ? r.map(x => `<a href="${x[2]}"><b>${inline1(x[0])}</b><br><span class="mute">Unit ${x[3].n}, ${esc(x[3].title)}${x[1] ? `. ${esc(x[1])}` : ''}</span></a>`).join('') : '<p class="empty">Nothing found. Try one shorter word.</p>'; };
  motion.page(main); i.focus();
}
/* pages used only to make the PDFs */
async function print(kind) {
  document.documentElement.dataset.theme = 'light'; document.body.classList.add('pr'); const us = await Promise.all(IDX.units.map(u => unitData(u.n)));
  main.innerHTML = `<link rel="stylesheet" href="css/print.css"><section class="cov"><img src="img/hero.svg" alt=""><h1>Python to AI</h1><p>${kind === 'notes' ? 'Handwritten notes for all 24 units' : 'The full study book'}</p></section>`;
  for (const u of us) {
    if (kind === 'notes') { u.notes.forEach(p => { const s = h(`<section class="ps"><p class="pu">Unit ${u.n}: ${esc(u.title)}</p></section>`); s.append(notePage(p)); main.append(s); }); continue; }
    const s = h(`<section class="bk"><img class="bi" src="img/u${pad(u.n)}.svg" alt=""><h1>${u.n}. ${esc(u.title)}</h1><p class="idea">${inline1(u.idea)}</p><div class="hook">${md(u.hook)}</div></section>`);
    u.topics.forEach((t, i) => { const b = h(`<article class="bt"><h2>${i + 1}. ${inline1(t.h)}</h2>${md(t.plain)}<p class="like">${inline1(t.like)}</p></article>`); (t.code || []).forEach(c => { b.append(showCode({ ...c, run: false })); if (c.say) b.append(h(`<p class="say">${inline1(c.say)}</p>`)); }); if (t.diagram) b.append(diagram(t.diagram)); if (t.points?.length) b.append(h(`<ul class="pts">${t.points.map(x => `<li>${inline1(x)}</li>`).join('')}</ul>`)); if (t.table) b.append(h(table(t.table, t.h))); if (t.trap) { const x = h('<div class="trap"><div><h4>Common mistake</h4></div><div><h4>Write this instead</h4></div></div>'); x.children[0].append(bare(t.trap.bad)); x.children[1].append(bare(t.trap.good)); x.append(h(`<p>${inline1(t.trap.why)}</p>`)); b.append(x); } s.append(b); });
    s.append(h('<h2>Practice</h2>')); u.practice.forEach(p => { s.append(h(`<article><h3>${esc(p.title)}</h3>${md(p.task)}</article>`)); s.append(showCode({ src: p.solution, title: 'One solution' })); });
    s.append(h(`<div><h2>Interview questions</h2>${u.interview.map(q => `<p><b>${inline1(q.q)}</b><br>${inline1(q.a)}</p>`).join('')}</div>`)); main.append(s);
  }
  await document.fonts.ready; await Promise.all($$('img', main).map(i => i.decode().catch(() => {}))); 
  // Make the handwriting as large as each sheet allows.
  $$('.ps .pg').forEach(g => { const last = g.lastElementChild, sheet = g.parentNode; for (let k = 1.5; k >= .9; k -= .05) { g.style.fontSize = 1.17 * k + 'rem'; g.style.setProperty('--l', 1.93 * k + 'rem'); if (last.getBoundingClientRect().bottom < sheet.getBoundingClientRect().bottom - 40 && [...g.querySelectorAll('pre,table')].every(x => x.scrollWidth <= x.clientWidth + 1)) break; } });
  layDia(); setTimeout(() => { layDia(); document.body.dataset.ready = 1; }, 500);
}

/* shell */
function wireInstall() { $$('.inst').forEach(b => { b.hidden = !install; b.onclick = async () => { install.prompt(); await install.userChoice; install = null; wireInstall(); }; }); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; wireInstall(); });
addEventListener('appinstalled', () => { install = null; wireInstall(); toast('Installed. Open it from your home screen.'); });
const isDark = () => document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
let water, pill;
function paintTheme() {
  if (state.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = state.theme;
  const dark = isDark(), b = $('.th'); if (b) { b.innerHTML = icon(dark ? 'sun' : 'moon'); b.setAttribute('aria-label', `Use ${dark ? 'light' : 'dark'} colours`); } water?.paint();
}
function bars(r) {
  const nav = $('.nav'), firstTime = !pill;
  if (firstTime) {
    nav.innerHTML = `<i class="pill" hidden></i>${NAV.map(([k, t, i]) => `<a href="#/${k}">${icon(i, 24)}<span>${t}</span></a>`).join('')}`; pill = $('.pill', nav);
    $('.top-r').innerHTML = `<a class="ib" href="#/search" aria-label="Search">${icon('search')}</a><button class="ib th"></button>`;
    $('.th').onclick = () => { state.theme = isDark() ? 'light' : 'dark'; paintTheme(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paintTheme); paintTheme();
    new ResizeObserver(() => { const a = $('[aria-current]', nav); a ? motion.marker(pill, a, true) : pill.hidden = true; }).observe(nav);
  }
  $$('a', nav).forEach((a, i) => { const k = NAV[i][0], on = r === k || (k === '' && r === 'u'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) motion.marker(pill, a, firstTime); });
  if (!$('[aria-current]', nav)) pill.hidden = true;
}
// Spotlight Card: a soft light follows the mouse across a row.
main.addEventListener('pointermove', e => { const c = e.pointerType === 'mouse' && e.target.closest('.spot'); if (c) { const b = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - b.left}px`); c.style.setProperty('--my', `${e.clientY - b.top}px`); } }, { passive: true });
function startWater() {
  const c = h('<canvas class="water" aria-hidden="true"></canvas>'); document.body.prepend(c);
  try { water = fluid(c, () => isDark() ? [[.145, .141, .137], [.106, .298, .275]] : [[.953, .949, .945], [.745, .882, .863]], motion.calm); } catch (e) { console.warn('Background is off:', e.message); }
  if (!water) return c.remove(); water.level(shown ? .55 : 1);
  document.addEventListener('play', () => water.hold(true), true); for (const k of ['pause', 'ended']) document.addEventListener(k, () => water.hold(false), true);
}
let leave = null, first = true, shown = '';
async function route() {
  const [r = '', a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (r === 'u' && shown === `u/${a}` && $(`#s-${b || 'watch'}`)) { b ? $(`#s-${b}`).scrollIntoView({ behavior: motion.calm() ? 'auto' : 'smooth' }) : scrollTo(0, 0); return; }
  leave?.(); leave = null; shown = r === 'u' ? `u/${a}` : r; if (r !== 'print') { if (!water && !startWater.done) { startWater.done = 1; setTimeout(() => (window.requestIdleCallback || setTimeout)(startWater, { timeout: 1500 }), 500); } water?.hold(false); water?.level(r ? .55 : 1); } $('.hi')?.remove(); bars(r); scrollTo(0, 0);
  try {
    IDX ??= await get('data/index.json');
    if (r === 'u' && meta(+a)) await unitPage(+a, b); else if (r === 'print') await print(a); else await ({ notes: () => notes(a), play, revise, me, search }[r] || home)();
    document.title = r === 'u' && meta(+a) ? `${meta(+a).title} | Python to AI` : 'Python to AI';
  } catch (e) { console.error(e); main.innerHTML = '<div class="wrap empty"><h1>This page did not load</h1><p style="margin:1rem 0">Check your internet connection, then try again.</p><button class="btn">Try again</button></div>'; shown = ''; $('.btn', main).onclick = () => location.reload(); }
  if (!first) main.focus({ preventScroll: true }); first = false;
}
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && !location.search.includes('nosw')) navigator.serviceWorker.register('sw.js').catch(() => {});
