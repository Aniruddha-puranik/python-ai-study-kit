// The notes as a real book: a cover that opens, and paper pages that peel over with your finger, the mouse or the arrow keys.
import { h, esc, icon, layoutDiagram, toast } from './ui.js';
import { calm } from './motion.js';
const { gsap } = window, LINE = 30;

/* The part of a page on one side of the fold. The fold is the line through m, and n points at the side that lifts. */
function cut(pts, m, n, keep) {
  const out = [], d = p => ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]) * keep;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], x = d(a), y = d(b); if (x >= 0) out.push(a); if (x >= 0 !== y >= 0) { const t = x / (x - y); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
  return out;
}
const poly = (p, f) => p.length > 2 ? `polygon(${p.map(q => f(q).map(x => x.toFixed(1) + 'px').join(' ')).join(',')})` : 'polygon(0 0,0 0,0 0)';

/* segs: numbers of the parts, in order. load(n): the blocks of one part. cover: HTML. start(): [part, block] to open at. seen(n, block): the page now open. */
export function book(root, { segs, load, title, cover, start, seen, keys }) {
  root.className = 'book'; root.innerHTML = `<div class="bk-stage"><div class="bk-in"></div></div><div class="bk-bar"><button class="ib bk-p" aria-label="Previous page">${icon('back', 24)}</button><p class="bk-l" aria-live="polite"></p><button class="ib bk-n" aria-label="Next page">${icon('next', 24)}</button></div><div class="bk-more">${segs[0] === 0 ? '<button class="btn ghost bk-c">Contents</button>' : ''}<button class="btn ghost bk-x">Close the book</button></div>`;
  const $ = s => root.querySelector(s), stage = $('.bk-stage'), inn = $('.bk-in'); let w, H, two, U = {}, v = null, T = null, opening = null, busy = 0;

  /* pages */
  const leaf = (n, kids = []) => { const e = h('<article class="pg lf"><div class="in"></div></article>'); e.style.width = w + 'px'; e.style.height = H + 'px'; if (title(n)) e.append(h(`<p class="ft">${esc(title(n))}</p>`)); e.firstChild.append(...kids); return e; };
  const blank = () => leaf(-1);
  function size() {
    const W = root.clientWidth; two = W >= 860; w = Math.floor(two ? Math.min(W / 2 - 14, 560) : Math.min(W - 10, 560));
    H = LINE * Math.floor(Math.max(430, Math.min(innerHeight - (innerWidth > 760 ? 170 : 218), two ? 750 : 780)) / LINE);
    inn.style.width = (two ? 2 * w : w) + 'px'; inn.style.height = H + 'px'; root.classList.toggle('wide', two); root.style.setProperty('--w', w + 'px');
  }
  // Fill page after page with the blocks of one part. Lists may run on to the next page, a heading never stays behind alone.
  function flow(n, sheets) {
    const pages = [], room = H - LINE * 2.5, box = h('<div class="bk-m" aria-hidden="true"></div>'); let p, i = 0; root.append(box);
    const fresh = () => { p = leaf(n); p._b = i; box.append(p); pages.push(p); return p.firstChild; }, full = () => p.firstChild.offsetHeight > room; let at = fresh();
    sheets.forEach((kids, k) => {
      if (k && at.offsetHeight > room * .6) at = fresh();
      for (let b of kids) {
        at.append(b);
        while (full()) {
          if (/^[UO]L$/.test(b.tagName) && b.children.length > 1) {
            const rest = b.cloneNode(false), had = +(b.dataset.c || 0); while (full() && b.children.length > 1) rest.prepend(b.lastElementChild);
            if (!full()) { rest.dataset.c = had + b.children.length; rest.style.counterReset = `n ${rest.dataset.c}`; at = fresh(); at.append(b = rest); continue; }
            b.append(...rest.children);
          }
          const go = [b]; while (/^H/.test(go[0].previousElementSibling?.tagName)) go.unshift(go[0].previousElementSibling); if (!go[0].previousElementSibling) { for (let z = .95; full() && z > .5; z -= .05) p.style.fontSize = z * 1.06 + 'rem', p.style.setProperty('--z', z); break; }
          at = fresh(); at.append(...go);
        }
        i++;
      }
    });
    if (two && pages.length % 2) { const e = leaf(n); e._b = i; e.firstChild.append(h('<p class="own">This page is yours. Close the book and say what you remember.</p>')); pages.push(e); }
    box.querySelectorAll('.dia').forEach(layoutDiagram); box.remove(); return pages;
  }
  const ensure = async n => { const k = `${w}x${H}`, s = await load(n); if (k !== `${w}x${H}`) return ensure(n); return U[n] ??= flow(n, s); };
  const near = () => { if (v) for (const d of [1, -1]) { const n = segs[segs.indexOf(v.s) + d]; if (n !== undefined && !U[n]) ensure(n).catch(() => {}); } };
  const at = q => two ? [U[q.s][q.i], U[q.s][q.i + 1]] : [U[q.s][q.i]];
  const find = (n, b = 0) => { let i = 0; U[n].forEach((p, k) => { if (p._b <= b) i = k; }); return { s: n, i: two ? i - i % 2 : i }; };
  async function step(d) {
    const per = two ? 2 : 1, i = v.i + d * per; if (i >= 0 && i < U[v.s].length) return { s: v.s, i };
    const n = segs[segs.indexOf(v.s) + d]; if (n === undefined) return null; const p = await ensure(n); return { s: n, i: d > 0 ? 0 : p.length - per };
  }

  /* drawing */
  // Pages already in the book are layered with z-index and never re-added: a phone drops the swipe when the touched page is moved in the document.
  const put = (e, x, c = '', z = 1) => { e.removeAttribute('inert'); e.classList.remove('l', 'r', 'flap'); if (c) e.classList.add(...c.split(' ')); Object.assign(e.style, { left: x + 'px', transform: '', clipPath: '', opacity: '', visibility: '', zIndex: z }); if (e.parentNode !== inn) inn.append(e); return e; };
  const side = i => two ? (i ? 'r' : 'l') : 'r';
  function paint() {
    const want = v ? at(v) : []; [...inn.children].forEach(e => want.includes(e) || e.remove()); root.classList.toggle('open', !!v); const c = $('.bk-more'); c.hidden = !v; $('.bk-p').hidden = $('.bk-n').hidden = !v;
    if (!v) { lid(); $('.bk-l').innerHTML = ''; const b = h(`<button class="btn">${start()?.[0] ? `Open at ${esc(title(start()[0]) || 'the start')}` : 'Open the book'}</button>`); b.onclick = () => open(); $('.bk-l').append(b); return; }
    const j = segs.indexOf(v.s), part = (j + v.i / U[v.s].length) / segs.length; inn.style.setProperty('--lp', 2 + Math.round(part * 8) + 'px'); inn.style.setProperty('--rp', (10 - Math.round(part * 8)) + 'px');
    inn.prepend(h('<i class="bd"></i>')); want.forEach((e, i) => put(e, i * w, side(i)));
    if (want[1] && want[0].compareDocumentPosition(want[1]) & 2) want[1].before(want[0]); // read left, then right
    const L = U[v.s].length, last = v.s === segs.at(-1) && v.i + (two ? 2 : 1) >= L, a = v.i + 1; $('.bk-l').textContent = `${title(v.s) || 'Contents'}, ${two ? `pages ${a} and ${a + 1}` : `page ${a}`} of ${L}`;
    $('.bk-p').disabled = false; $('.bk-n').disabled = last; near();
  }
  const show = q => { v = q; paint(); seen?.(v.s, at(v)[0]._b); };

  /* one page turning */
  function turn(q, d, cy) {
    const back = d < 0, now = at(v), nv = at(q), ox = two && !back ? w : 0, sx = two ? w : 0; let front, flap, under;
    if (two) { [front, flap, under] = back ? [now[0], nv[1], nv[0]] : [now[1], nv[0], nv[1]]; put(under, ox, back ? 'l' : 'r'); }
    else { front = back ? nv[0] : now[0]; under = back ? now[0] : nv[0]; flap = blank(); put(under, 0, 'r'); }
    const sh = h('<div class="bk-sh"><i></i></div>'); sh.style.left = ox + 'px'; sh.style.width = w + 'px'; inn.append(sh); put(front, ox, two && back ? 'l' : 'r', 3); const cast = h('<i class="cast"></i>'); inn.append(cast); put(flap, 0, `flap ${two && !back ? 'l' : 'r'}`, 5);
    flap.setAttribute('inert', ''); const lit = h('<i class="lit"></i>'); flap.append(lit);
    const C = [two && back ? 0 : ox + w, cy], end = [2 * sx - C[0], cy], rect = [[ox, 0], [ox + w, 0], [ox + w, H], [ox, H]], K = ox + w, diag = Math.hypot(w, H);
    const hold = (P, S, r) => { const x = P[0] - S[0], y = P[1] - S[1], l = Math.hypot(x, y); return l > r ? [S[0] + x * r / l, S[1] + y * r / l] : P; };
    const t = {
      q, d, cy, C, end, from: !two && back ? end : C, to: !two && back ? C : end, P: null,
      set(P) {
        P = hold(hold(P, [sx, cy], w), [sx, H - cy], diag); t.P = P; const dx = C[0] - P[0], dy = C[1] - P[1], l = Math.hypot(dx, dy), off = l < 1; flap.style.visibility = cast.style.visibility = sh.style.visibility = off ? 'hidden' : ''; if (off) { front.style.clipPath = ''; return; }
        const n = [dx / l, dy / l], m = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2], g = (K - m[0]) * n[0] - m[1] * n[1], ang = Math.atan2(n[1], n[0]), lift = Math.min(1, l / 160) * Math.min(1, (2 * w - l) / 160 + .25);
        front.style.clipPath = poly(cut(rect, m, n, -1), p => [p[0] - ox, p[1]]); flap.style.clipPath = cast.style.clipPath = poly(cut(rect, m, n, 1), p => [K - p[0], p[1]]);
        const M = `matrix(${2 * n[0] ** 2 - 1},${2 * n[0] * n[1]},${-2 * n[0] * n[1]},${1 - 2 * n[1] ** 2},${K - 2 * n[0] * g},${-2 * n[1] * g})`; flap.style.transform = M; cast.style.transform = `translate(${-n[0] * 7}px,${6 * lift}px) ${M}`;
        if (!two) flap.style.opacity = cast.style.opacity = Math.min(1, Math.max(0, (P[0] + w) / (w * .16))); lit.style.transform = `translate(${K - m[0]}px,${m[1]}px) rotate(${Math.atan2(n[1], -n[0])}rad)`; sh.firstChild.style.transform = `translate(${m[0] - ox}px,${m[1]}px) rotate(${ang}rad)`; sh.style.opacity = lift;
      },
      drop() { lit.remove(); if (T === t) T = null; paint(); },
      run(yes, fast) {
        t.tw?.kill(); t.peek = false; t.done = yes; const a = t.P || t.from, b = yes ? t.to : t.from, far = Math.abs(a[0] - b[0]) / (2 * w), o = { k: 0 }, arc = (cy ? -1 : 1) * H * .16 * far;
        t.fin = () => { t.tw.kill(); lit.remove(); flap.remove(); T = null; /* a fresh start keeps its text sharp */ yes ? show(q) : paint(); };
        t.tw = gsap.to(o, { k: 1, duration: Math.max(.18, (fast ? .5 : .85) * Math.sqrt(far)), ease: t.P && fast ? 'power2.out' : 'power2.inOut', onUpdate: () => t.set([a[0] + (b[0] - a[0]) * o.k, a[1] + (b[1] - a[1]) * o.k + Math.sin(Math.PI * o.k) * arc]), onComplete: () => t.fin() });
      },
    };
    t.set(t.from); return T = t;
  }
  async function flip(d, to, cy = H) {
    if (!v) return d > 0 && open(); if (T) { if (T.peek && T.d === d && !to) return T.run(true); T.peek ? T.drop() : T.fin?.(); }
    if (busy) return; busy = 1; try { const q = to || await step(d); if (!v || T) return; if (!q) return d < 0 && close(); if (calm()) return show(q); turn(q, d, cy).run(true); } catch { toast('This page did not load. Check your internet.'); } finally { busy = 0; }
  }
  async function jump(n, b = 0) { try { await ensure(n); const q = find(n, b); if (v && q.s === v.s && q.i === v.i) return; await flip(segs.indexOf(n) > segs.indexOf(v.s) || (n === v.s && q.i > v.i) ? 1 : -1, q); stage.focus({ preventScroll: true }); } catch { toast('This page did not load. Check your internet.'); } }

  /* cover */
  function lid() {
    const x = two ? w : 0, e = h(`<div class="lid"><button class="cv"><span class="sr">Open the book: </span>${cover}</button><div class="lb"></div></div>`); inn.append(h('<i class="bd one"></i>')); e.style.left = x + 'px'; e.style.width = w + 'px';
    gsap.set(inn, { x: two ? -w / 2 : 0 }); inn.append(e); e.firstChild.onclick = () => open(); return e;
  }
  async function open(to) {
    if (v || opening) return; const s = to || start() || [segs[0], 0]; let q;
    opening = 1; try { await ensure(s[0]); q = find(...s); } catch { opening = null; return toast('The book did not load. Check your internet.'); }
    scrollBy({ top: stage.getBoundingClientRect().top - 20, behavior: calm() ? 'auto' : 'smooth' });
    const fin = () => { opening = null; gsap.set(inn, { clearProps: 'transform' }); show(q); stage.focus({ preventScroll: true }); }; if (calm()) return fin();
    const e = inn.querySelector('.lid'), p = at(q); put(p.at(-1), two ? w : 0, 'r'); inn.append(e); if (two) { put(p[0], 0, 'l'); e.lastChild.append(p[0]); }
    gsap.timeline({ onComplete: fin }).to(e, { rotationY: -180, duration: 1.15, ease: 'power2.inOut' }).to(e, { opacity: two ? 1 : 0, duration: .3 }, .8).to(inn, { x: 0, duration: 1.15, ease: 'power2.inOut' }, 0);
  }
  function close() {
    if (!v) return; if (T) T.peek ? T.drop() : T.fin?.(); const p = at(v); v = null; paint(); if (calm()) return stage.focus({ preventScroll: true });
    const e = inn.querySelector('.lid'); put(p.at(-1), two ? w : 0, 'r'); inn.append(e); if (two) { put(p[0], 0, 'l'); e.lastChild.append(p[0]); }
    opening = 1; gsap.timeline({ onComplete: () => { opening = null; p.forEach(x => x.remove()); } }).fromTo(e, { rotationY: -180 }, { rotationY: 0, duration: 1, ease: 'power2.inOut' }).fromTo(e, { opacity: two ? 1 : 0 }, { opacity: 1, duration: .3 }, 0).fromTo(inn, { x: 0 }, { x: two ? -w / 2 : 0, duration: 1, ease: 'power2.inOut' }, 0); stage.focus({ preventScroll: true });
  }

  /* hands: drag, tap an edge, hover a corner */
  stage.tabIndex = -1; let D = null, moved = false;
  const where = e => { const b = inn.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, edge = (x, z) => x > inn.offsetWidth - z ? 1 : x < z ? -1 : 0;
  stage.addEventListener('pointerdown', e => {
    moved = false; if (!v || e.button || opening) return; const p = where(e), m = e.pointerType === 'mouse', z = edge(p[0], m ? 64 : w * .2); if (m && !z) return; if (T && !T.peek) T.fin?.(); if (m) e.preventDefault();
    D = { id: e.pointerId, p, z, m, t: e.timeStamp, last: p, vx: 0, tap: !e.target.closest('a,button') };
  });
  stage.addEventListener('pointermove', async e => {
    if (!D) { if (e.pointerType !== 'mouse' || !v || opening || calm() || busy) return; const p = where(e), z = edge(p[0], 64), cy = p[1] < H / 2 ? 0 : H; stage.style.cursor = z ? 'grab' : ''; if (T?.peek && (T.d !== z || T.cy !== cy)) { const o = T; o.leaving ||= (o.run(false, true), 1); } else if (z && !T && (two || z > 0)) { busy = 1; const q = await step(z).catch(() => null); busy = 0; if (q && v && !T && !D) { const t = turn(q, z, cy); t.peek = true; const o = { k: 0 }; t.tw = gsap.to(o, { k: 1, duration: .35, ease: 'power2.out', onUpdate: () => t.set([t.C[0] - z * 52 * o.k, cy + (cy ? -34 : 34) * o.k]) }); } } return; }
    if (e.pointerId !== D.id) return; const p = where(e), dx = p[0] - D.p[0], dy = p[1] - D.p[1]; D.vx = .7 * D.vx + .3 * (p[0] - D.last[0]) / Math.max(1, e.timeStamp - (D.lt || D.t)); D.last = p; D.lt = e.timeStamp;
    if (!D.on) {
      if (Math.hypot(dx, dy) < 8) return; if (!D.m && Math.abs(dy) > Math.abs(dx)) return D = null; const d = dx < 0 ? 1 : -1, me = D; D.on = 1; moved = true; try { stage.setPointerCapture(e.pointerId); } catch {}
      if (calm()) { D = null; return flip(d); } if (T) { if (T.d === d && T.peek) { T.tw?.kill(); T.peek = false; D.t0 = T; } else T.drop(); }
      if (!D.t0) { const q = await step(d).catch(() => null); if (!q) { if (D === me) D = null; return d < 0 && !D && close(); } if (T) return; const t = turn(q, d, D === me || !D ? (me.p[1] < H * .4 ? 0 : H) : H); me.t0 = t; if (D !== me) return t.run(true, true); }
    }
    if (D?.t0) pull();
  });
  const pull = () => { const t = D.t0, x = D.last[0] - D.p[0], y = D.last[1] - D.p[1], k = two ? 1 + .0004 * Math.abs(x) : 1.7; t.set([t.from[0] + x * k, t.cy + y * .8 + (t.cy ? -1 : 1) * Math.min(46, Math.abs(x) * .3)]); };
  const up = e => {
    if (!D || e.pointerId !== D.id) return; const o = D; D = null;
    if (o.on) { const t = o.t0; if (!t) return; const far = Math.abs(t.P[0] - t.from[0]) / (2 * w), v = -o.vx * t.d; return t.run(e.type !== 'pointercancel' && (v > .35 || (far > .3 && v > -.2)), true); }
    if (e.type === 'pointerup' && o.tap && o.z) flip(o.z, null, o.p[1] < H / 2 ? 0 : H);
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', () => { if (T?.peek && !D) T.run(false, true); });
  stage.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  root.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) jump(+b.dataset.go); });
  $('.bk-p').onclick = () => flip(-1); $('.bk-n').onclick = () => flip(1); $('.bk-x').onclick = close; if ($('.bk-c')) $('.bk-c').onclick = () => jump(0);
  const key = e => { if (!root.isConnected) return removeEventListener('keydown', key); if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !(root.contains(e.target) || (keys && !e.target.closest('.nav,.top')))) return; const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); flip(d); } else if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);

  let rs; const ro = new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(async () => {
    if (!root.isConnected) return ro.disconnect(); const a = w, b = H, keep = v && [v.s, at(v)[0]._b]; size(); if (a === w && Math.abs(b - H) < 120) { H = b; inn.style.height = H + 'px'; return; }
    T?.tw?.kill(); T = D = null; gsap.killTweensOf(inn); opening = null; U = {}; v = null; if (keep) { await ensure(keep[0]); gsap.set(inn, { clearProps: 'transform' }); v = find(...keep); } paint();
  }, 160); });
  size(); paint(); ro.observe(root); near(); return { open };
}
