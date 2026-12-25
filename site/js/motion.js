// All movement lives here. Nothing below runs when the reader asks for reduced motion.
const { gsap, ScrollTrigger } = window; gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ duration: .55, ease: 'power3.out' }); gsap.ticker.lagSmoothing(0); // slow phones skip frames instead of falling behind
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let ctx;
export function page(root, build) { ctx?.revert(); ctx = gsap.context(() => { if (!calm()) { gsap.from(root, { autoAlpha: 0, duration: .3, clearProps: 'all' }); build?.(); } }, root); }
export const addMotion = f => { if (!calm()) ctx?.add(f); };
export const refresh = () => ScrollTrigger.refresh();

export function drawDiagrams(root) {
  root.querySelectorAll('.dia').forEach(f => {
    const nodes = f.querySelectorAll('.dn'), paths = f.querySelectorAll('path.ed'), rest = f.querySelectorAll('path.hd, text');
    const tl = gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 80%', once: true } });
    tl.from(nodes, { scale: .82, autoAlpha: 0, duration: .45, stagger: .1, ease: 'back.out(1.6)', clearProps: 'transform,opacity,visibility' });
    paths.forEach(p => { const l = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: .4, ease: 'power2.inOut', clearProps: 'all' }, .1 * nodes.length + .1 * [...paths].indexOf(p)); });
    tl.from(rest, { autoAlpha: 0, duration: .25, stagger: .04 }, .1 * nodes.length + .3);
  });
}
// The notes are written onto the page line by line, like a pen moving left to right.
export function writeNotes(root) {
  root.querySelectorAll('.pg').forEach(p => gsap.fromTo(p.children, { clipPath: 'inset(-10% 100% -10% 0%)' }, { clipPath: 'inset(-10% -5% -10% 0%)', duration: .5, stagger: .11, ease: 'power1.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: p, start: 'top 75%', once: true } }));
}
const loops = {
  steam: e => gsap.fromTo(e, { y: 6, autoAlpha: .25 }, { y: -10, autoAlpha: 1, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
  float: e => gsap.to(e, { y: -8, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
  swing: e => gsap.fromTo(e, { rotation: -3 }, { rotation: 3, transformOrigin: '50% 0%', duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
  spin: e => gsap.to(e, { rotation: 360, transformOrigin: '50% 50%', duration: 14, ease: 'none', repeat: -1 }),
  pour: e => gsap.fromTo(e, { scaleY: 0 }, { scaleY: 1, transformOrigin: '50% 0%', duration: 1, ease: 'power2.in' }),
  pop: e => gsap.from(e, { scale: 0, transformOrigin: '50% 50%', duration: .6, ease: 'back.out(1.8)' }),
};
export function cover(svg) {
  const parts = [...svg.querySelectorAll('[data-a]')]; const tl = parts.map((e, i) => { const t = loops[e.dataset.a]?.(e); if (t && !t.repeat()) t.delay(.3 + i * .12); return t; }).filter(Boolean);
  ScrollTrigger.create({ trigger: svg, start: 'top bottom', end: 'bottom top', onToggle: s => tl.forEach(t => t.repeat() && (s.isActive ? t.play() : t.pause())) });
}
export function path(root) {
  root.querySelectorAll('.ulist').forEach(l => { const on = l.querySelectorAll('.rail i.on'); if (on.length) gsap.from(on, { scaleY: 0, transformOrigin: '50% 0%', duration: .22, stagger: .16, ease: 'none', scrollTrigger: { trigger: l, start: 'top 75%', once: true } }); });
}

/* Effects in the style of reactbits.dev, rewritten here in plain JavaScript */
// Blur Text: a heading comes into focus word by word.
export function words(e) {
  if (calm()) return; const w = e.textContent.split(' '); e.innerHTML = ''; w.forEach((x, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = x; e.append(s, i < w.length - 1 ? ' ' : ''); });
  gsap.from(e.children, { filter: 'blur(12px)', autoAlpha: 0, y: 18, duration: .8, stagger: .07, clearProps: 'all' });
}
// Click Spark: a small burst for something the learner got right.
export function sparks(e) {
  if (calm() || !e) return; const b = e.getBoundingClientRect(), s = document.createElement('div'); s.className = 'sparks'; s.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height / 2}px`; s.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 12; i++) { const k = document.createElement('i'); s.append(k); gsap.set(k, { rotation: i * 30 }); }
  document.body.append(s); const rx = Math.min(b.width / 2, 90);
  gsap.fromTo(s.children, { x: i => Math.cos(i * Math.PI / 6) * rx * .7, y: i => Math.sin(i * Math.PI / 6) * b.height * .4, scaleX: 1 }, { x: i => Math.cos(i * Math.PI / 6) * (rx + 34), y: i => Math.sin(i * Math.PI / 6) * (b.height / 2 + 34), scaleX: 0, duration: .65, ease: 'power2.out', onComplete: () => s.remove() });
}
// Count Up: a number climbs to its value.
export function count(e, to) { if (calm() || !to) return; const o = { v: 0 }; gsap.to(o, { v: to, duration: 1.1, ease: 'power2.out', onUpdate: () => { e.textContent = Math.round(o.v); } }); }
// Gooey Nav: the front edge of the marker runs ahead and the back edge catches up.
export function marker(pill, a, jump) {
  const L = a.offsetLeft, R = pill.parentNode.clientWidth - L - a.offsetWidth, was = parseFloat(pill.style.left); pill.hidden = false;
  if (jump || calm() || isNaN(was)) return gsap.set(pill, { left: L, right: R });
  const fwd = L > was; gsap.to(pill, { left: L, duration: fwd ? .55 : .28, ease: fwd ? 'back.out(1.3)' : 'power3.out', overwrite: 'auto' }); gsap.to(pill, { right: R, duration: fwd ? .28 : .55, ease: fwd ? 'power3.out' : 'back.out(1.3)' });
}
// The snake draws itself, then puts its tongue out.
export function slither(svg) {
  if (calm()) return; const p = svg.querySelector('.sb'), l = p.getTotalLength(), tl = gsap.timeline();
  tl.fromTo(p, { strokeDasharray: l + 2, strokeDashoffset: l + 2 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'all' }).from(svg.querySelector('.stripes'), { attr: { 'stroke-width': 0 }, duration: .35 }, .95).from(svg.querySelector('.sh'), { scale: 0, transformOrigin: '10% 50%', duration: .5, ease: 'back.out(2)' }, .9).fromTo(svg.querySelector('.st'), { scaleX: 0 }, { scaleX: 1, transformOrigin: '0% 50%', duration: .14, repeat: 5, yoyo: true, repeatDelay: .12 }, 1.4).set(svg.querySelector('.st'), { scaleX: 1 });
}
export const right = e => { if (!calm()) gsap.fromTo(e, { scale: .97 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); };
export const wrong = e => { if (!calm()) gsap.fromTo(e, { x: -7 }, { x: 0, duration: .5, ease: 'elastic.out(1.2,.3)' }); };
export const appear = e => { if (!calm()) gsap.from(e, { y: 14, autoAlpha: 0, duration: .4, clearProps: 'all' }); };
export const ringTo = (svg, from) => { const v = svg?.querySelector('.v'); if (v && !calm()) { const c = +v.getAttribute('stroke-dasharray'); gsap.from(v, { attr: { 'stroke-dashoffset': c * (1 - from) }, duration: .9, ease: 'power2.inOut' }); } };
export const flip = (card, on) => gsap.to(card, { rotationY: on ? 180 : 0, duration: calm() ? 0 : .6, ease: 'power2.inOut' });
export const slideCard = (card, dir) => { if (!calm()) gsap.from(card, { x: 60 * dir, autoAlpha: 0, duration: .35 }); };

// Home: a four-line program runs one line at a time, and the tea stall shows what each line did.
export function trace(el) {
  const names = ['Asha', 'Ravi', 'Zoya'], L = [...el.querySelectorAll('pre span')], fills = el.querySelectorAll('.tea'), who = el.querySelectorAll('.glasses figcaption'), vO = el.querySelector('[data-v=order]'), vC = el.querySelector('[data-v=cups]'), say = el.querySelector('.tracebar p'), btn = el.querySelector('.tracebar button');
  const S = [[0, 'Start with zero cups.', () => { vC.textContent = '0'; }]];
  names.forEach((n, i) => S.push([1, `Take the next name: ${n}.`, () => { vO.textContent = `"${n}"`; }], [2, `Add one. Now cups is ${i + 1}.`, () => { vC.textContent = String(i + 1); }], [3, `Serve ${n}.`, () => { who[i].textContent = n; }, i]));
  S.push([1, 'No names left, so the loop ends.', () => { vO.textContent = '"Zoya"'; }]);
  let i = -1, timer, playing = false;
  const clear = () => { vO.textContent = vC.textContent = ' '; who.forEach(w => w.textContent = ' '); gsap.set(fills, { y: 72 }); };
  const step = () => {
    i++; if (i >= S.length) { i = -1; L.forEach(x => x.classList.remove('on')); playing = false; draw(); return; }
    if (i === 0) clear(); const [ln, t, f, g] = S[i]; L.forEach((x, k) => x.classList.toggle('on', k === ln)); say.textContent = t; f();
    const hit = ln === 1 ? vO.parentNode : ln < 3 ? vC.parentNode : null;
    if (!calm()) { if (hit) gsap.fromTo(hit, { y: -7 }, { y: 0, duration: .5, ease: 'back.out(3)' }); gsap.from(say, { autoAlpha: 0, duration: .25 }); }
    if (g !== undefined) gsap.to(fills[g], { y: 0, duration: calm() ? 0 : .9, ease: 'power1.inOut' });
  };
  const loop = () => { clearTimeout(timer); if (!playing || !el.isConnected) return; step(); if (playing) timer = setTimeout(loop, 1500); };
  const draw = () => { btn.innerHTML = playing ? btn.dataset.stop : btn.dataset.play; btn.setAttribute('aria-label', playing ? 'Pause the program' : 'Run the program'); };
  btn.onclick = () => { playing = !playing; draw(); loop(); };
  clear(); if (calm()) { say.textContent = 'Press play to run it line by line.'; draw(); } else { playing = true; draw(); timer = setTimeout(loop, 700); }
}
