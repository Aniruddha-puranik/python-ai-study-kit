/* Draws one unit's video. load(unit, timing) builds a paused GSAP timeline; seek(t) shows any moment of it.
   Everything is a function of the seconds passed to seek, so two renders of the same unit are identical. */
(() => {
const EASE = "power3.out", W = 1280, H = 604, PAD = 56;
const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rich = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
let tl, spans = [], problems = [], where = "";

/* Shrink text until it fits its box; note it when even the smallest size does not. */
function fit(el, max, min, box = el) {
  const c = getComputedStyle(box), px = v => parseFloat(v) || 0, r = document.createRange(); r.selectNodeContents(el); let s = max;
  const over = () => {
    el.style.fontSize = s + "px"; const t = r.getBoundingClientRect();                     // the box of the glyph lines themselves
    const h = box === el ? px(c.maxHeight) || 1e4 : box.clientHeight - px(c.paddingTop) - px(c.paddingBottom);
    return t.width > box.clientWidth - px(c.paddingLeft) - px(c.paddingRight) + 1 || t.height > h + s * .3;
  };
  while (over()) { if (s <= min) { problems.push(`${where}: text does not fit: ${el.textContent.slice(0, 50)}`); break; } s--; }
  return s;
}
const fitAll = (els, max, min, boxOf = e => e) => { const s = Math.min(...els.map(e => fit(e, max, min, boxOf(e)))); els.forEach(e => e.style.fontSize = s + "px"); return s; };

/* ---- helpers for motion ---- */
const NS = "http://www.w3.org/2000/svg";
function path(svg, d, attrs = {}) {
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", d);
  for (const k in attrs) p.setAttribute(k, attrs[k]);
  svg.append(p); const n = p.getTotalLength(); p.style.strokeDasharray = `${n} ${n + 20}`; p.style.strokeDashoffset = n + 1; p._n = n; return p;
}
const newSvg = () => { const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "draw"); return s; };
const drawIn = (p, at, d = .5, ease = "power2.inOut") => tl.to(p, { strokeDashoffset: 0, duration: d, ease }, at);
const rise = (el, at, d = .6) => { gsap.set(el, { autoAlpha: 0, y: 28 }); tl.to(el, { autoAlpha: 1, y: 0, duration: d, ease: EASE }, at); };
/* An arrow along points [[x,y],...] with rounded corners; the head follows once the line lands. */
function arrow(svg, pts, at, color, d = .45) {
  const [x2, y2] = pts.at(-1), [x1, y1] = pts.at(-2), a = Math.atan2(y2 - y1, x2 - x1), L = 20;
  let s = `M${pts[0]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, r] = [pts[i - 1], pts[i], pts[i + 1]], R = 22, to = (u) => { const l = Math.hypot(u[0] - q[0], u[1] - q[1]); return [q[0] + (u[0] - q[0]) / l * R, q[1] + (u[1] - q[1]) / l * R]; };
    s += `L${to(p)}Q${q} ${to(r)}`;
  }
  s += `L${x2 - Math.cos(a) * 3},${y2 - Math.sin(a) * 3}`;
  const w = k => [x2 - Math.cos(a + k) * L, y2 - Math.sin(a + k) * L];
  const p = path(svg, s), h = path(svg, `M${w(.62)}L${x2},${y2}L${w(-.62)}`);
  p.style.stroke = h.style.stroke = color;
  drawIn(p, at, d); drawIn(h, at + d * .75, .25, "power2.out");
}

/* Which element count is visible from sentence i on (see reference/content-schema.md).
   Without "show" the next element comes with each sentence; an earlier "show" that ran ahead is respected. */
function reveal(scene, total) {
  const at = Array(total).fill(null); let seen = 0;
  scene.say.forEach((s, i) => {
    let n = s.show ?? (seen <= i ? seen + 1 : seen);
    if (i === scene.say.length - 1) n = total;
    for (n = Math.max(seen, Math.min(n, total)); seen < n; seen++) at[seen] = i;
  });
  return at;
}
/* Start time of every element; several that share a sentence follow each other quickly. */
function times(scene, total, say, gap = .22) {
  const idx = reveal(scene, total), n = {};
  return idx.map(i => { n[i] = (n[i] ?? -1) + 1; return say[i][0] + n[i] * gap; });
}

/* ---- Python colouring: a small tokenizer, good enough for nine lines ---- */
const KW = "and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try while with yield True False None " +
  "SELECT FROM WHERE JOIN LEFT ON GROUP BY ORDER DESC INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE PRIMARY KEY LIMIT HAVING AS AND OR NOT NULL RUN COPY CMD WORKDIR EXPOSE ENV";
const KWS = new Set(KW.split(" "));
function colour(src) {
  const re = /(#[^\n]*)|((?:\b[rbfuRBFU]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d[\d_.]*\b)|(\b[A-Za-z_]\w*\b)|([\s\S])/g;
  let out = "", prev = "", m;
  const wrap = (c, t) => t.split("\n").map(x => `<span class="${c}">${esc(x)}</span>`).join("\n");
  while ((m = re.exec(src))) {
    const t = m[0];
    if (m[1]) out += wrap("c", t); else if (m[2]) out += wrap("s", t); else if (m[3]) out += wrap("n", t);
    else if (m[4]) { out += KWS.has(t) ? wrap("k", t) : /^(def|class)$/.test(prev) ? wrap("f", t) : esc(t); prev = t; }
    else out += esc(t);
  }
  return out.split("\n");
}

/* ---- one builder per kind. t0 = when the scene is on screen, say = [[start,end],...] ---- */
const KIND = {
  title(el, s, t0, say, unit) {
    const text = el.appendChild($("div", "text"));
    const no = text.appendChild($("div", "no", `Unit ${unit.n}`));
    const h = text.appendChild($("h1", "", rich(s.title))), p = text.appendChild($("p", "", rich(s.sub || "")));
    if (unit.coverUrl) {
      const c = el.appendChild($("div", "cover")), img = c.appendChild($("img")); img.src = unit.coverUrl;
      gsap.set(c, { x: 60, autoAlpha: 0 }); tl.to(c, { x: 0, autoAlpha: 1, duration: .8, ease: EASE }, t0 + .15);
    } else {
      text.style.width = "860px"; const n = el.insertBefore($("div", "numeral", unit.n), text);
      gsap.set(n, { y: 120 }); tl.to(n, { y: 0, duration: .8, ease: EASE }, t0);
    }
    fit(h, 98, 56); fit(p, 40, 34);
    [no, h, p].forEach((e, i) => rise(e, t0 + .1 + i * .12, .7));
  },

  analogy(el, s, t0, say) {
    const at = times(s, s.pairs.length, say, .5), box = el.appendChild($("div", "pairs"));
    const L = [], R = [];
    s.pairs.forEach(([a, b], i) => {
      const row = box.appendChild($("div", "pair")), l = row.appendChild($("div", "real", `<span>${rich(a)}</span>`)), mid = document.createElementNS(NS, "svg");
      row.append(mid); const r = row.appendChild($("div", "py", `<span>${rich(b)}</span>`)); L.push(l); R.push(r);
      const y = row.clientHeight / 2, w = mid.clientWidth;
      const line = path(mid, `M6 ${y}C${w * .35} ${y - 14} ${w * .65} ${y + 14} ${w - 6} ${y}`);
      line.style.cssText += `;fill:none;stroke:#008272;stroke-width:7;stroke-dasharray:${line._n} ${line._n + 20}`;
      gsap.set(l, { autoAlpha: 0, x: -40 }); gsap.set(r, { autoAlpha: 0, x: 40 });
      tl.to(l, { autoAlpha: 1, x: 0, duration: .5, ease: EASE }, at[i]);
      drawIn(line, at[i] + .35, .45);
      tl.to(r, { autoAlpha: 1, x: 0, duration: .55, ease: EASE }, at[i] + .6);
    });
    for (const g of [L, R]) fitAll(g.map(d => d.firstChild), 56, 36, e => e.parentNode);
  },

  points(el, s, t0, say) {
    const side = el.insertBefore($("div", "side"), el.firstChild);
    const h = el.querySelector("h2"); h.style.maxHeight = "430px"; fit(h, 60, 44);
    const at = times(s, s.items.length, say), rows = el.appendChild($("div", "rows"));
    const sp = s.items.map((x, i) => {
      const r = rows.appendChild($("div", "row")), m = r.appendChild($("b", "mark")), t = r.appendChild($("span", "", rich(x)));
      gsap.set(m, { scaleY: 0 }); tl.to(m, { scaleY: 1, duration: .45, ease: EASE }, at[i]);
      gsap.set(t, { autoAlpha: 0, x: 36 }); tl.to(t, { autoAlpha: 1, x: 0, duration: .6, ease: EASE }, at[i] + .08);
      return t;
    });
    fitAll(sp, s.items.length < 4 ? 54 : 48, 40);
  },

  recap(el, s, t0, say) {
    const at = times(s, s.items.length, say), rows = el.appendChild($("div", "rows"));
    const u = el.insertBefore(newSvg(), rows), h = el.querySelector("h2");
    const r = document.createRange(); r.selectNodeContents(h); const w = r.getBoundingClientRect().width;
    const line = path(u, `M${PAD} 118C${PAD + w * .3} 108 ${PAD + w * .7} 110 ${PAD + w + 10} 114`); line.style.stroke = "#d3e8e5"; drawIn(line, t0 + .5, .5);
    const sp = s.items.map((x, i) => {
      const row = rows.appendChild($("div", "row")), sv = document.createElementNS(NS, "svg"); row.append(sv);
      const tick = path(sv, "M4 34C12 40 18 48 22 56C32 34 46 16 64 4"); tick.style.cssText += ";fill:none;stroke:#fff;stroke-width:8";
      const t = row.appendChild($("span", "", rich(x)));
      gsap.set(t, { autoAlpha: 0, x: 36 }); tl.to(t, { autoAlpha: 1, x: 0, duration: .6, ease: EASE }, at[i]);
      drawIn(tick, at[i] + .15, .45); return t;
    });
    fitAll(sp, 52, 40);
  },

  code(el, s, t0, say) {
    const lines = s.src.replace(/\s+$/, "").split("\n"), n = lines.length, cols = Math.max(...lines.map(l => l.length));
    const out = s.out ? s.out.replace(/\s+$/, "").split("\n") : null, ocols = out ? Math.max(...out.map(l => l.length)) : 0;
    const top = 96, room = H - top - (out ? 0 : 20), CW = .6, LH = 1.36;                       // JetBrains Mono: every glyph is 0.6 em wide
    /* Two layouts, output below or beside; take the one that allows the larger code. */
    const clamp = v => Math.min(58, Math.floor(v));
    const labelW = 170, oneOut = f => (W - 2 * PAD - labelW) / (f * CW);
    const below = f => { const of = Math.min(f, 44), rows = out ? out.reduce((a, l) => a + Math.max(1, Math.ceil(l.length / Math.floor(oneOut(of)))), 0) : 0;
      return { of, h: out ? rows * of * 1.3 + 32 : 0 }; };
    let f = clamp((W - PAD - 28) / (cols * CW)), mode = "below";
    while (f > 30 && n * f * LH + below(f).h + 14 > room) f--;
    let lh = LH; while (lh > 1.2 && n * f * lh + below(f).h + 14 > room) lh -= .02;
    if (out && ocols <= 13) { let g = clamp((W - PAD - 40 - 380) / (cols * CW)); while (g > 30 && n * g * LH + 24 > room) g--; if (g > f + 1) { f = g; mode = "side"; lh = LH; } }
    if (n * f * lh + (mode === "below" ? below(f).h : 0) > room + 2 || cols * f * CW > W - PAD) problems.push(`${where}: code does not fit`);
    const codeH = n * f * lh, box = below(f), free = room - codeH - (mode === "below" ? box.h : 0);
    const src = el.appendChild($("div", "src")); src.style.cssText = `top:${top + free * .4}px;font-size:${f}px;line-height:${f * lh}px`;
    if (mode === "side") src.style.right = "380px";
    const html = colour(lines.join("\n"));
    const L = html.map((h, i) => {
      const l = src.appendChild($("div", "ln", `<div class="band"></div><span class="txt">${h || " "}</span>`)), t = l.lastChild;
      l.style.height = f * lh + "px"; gsap.set(t, { clipPath: "inset(0 100% 0 0)" });
      tl.to(t, { clipPath: "inset(0 0% 0 0)", duration: .5, ease: "power2.out" }, t0 + .3 + i * .05);
      return { band: l.firstChild, t };
    });
    /* Lines in hl[i] light up for sentence i while the rest dim; no hl means everything is at full strength. */
    let lit = new Set(), dim = false;
    say.forEach(([a], i) => {
      const now = new Set(((s.hl || [])[i] || []).map(x => x - 1)), d = now.size > 0, st = i ? a : Math.max(a, t0 + .3);
      L.forEach((l, j) => {
        if (now.has(j) !== lit.has(j)) tl.to(l.band, { scaleX: now.has(j) ? 1 : 0, transformOrigin: now.has(j) ? "0 50%" : "100% 50%", duration: now.has(j) ? .5 : .35, ease: EASE }, st);
        const o = d && !now.has(j) ? .5 : 1, was = dim && !lit.has(j) ? .5 : 1;
        if (o !== was) tl.to(l.t, { opacity: o, duration: .4, ease: "power1.out" }, st);
      });
      lit = now; dim = d;
    });
    if (out) {
      const o = el.appendChild($("div", "outbox")), a = say.at(-1)[0] + .15;
      const lab = o.appendChild($("div", "lab", /^\s*(SELECT|WITH)\b/i.test(s.src) ? "gives" : "prints")), p = o.appendChild($("pre", "", out.map(esc).join("\n")));
      if (mode === "below") {
        o.style.cssText = `left:0;right:0;bottom:0;height:${box.h}px;padding:0 ${PAD}px`; lab.style.width = labelW + "px"; p.style.cssText = `font-size:${box.of}px;line-height:1.3`;
        gsap.set(o, { yPercent: 101 }); tl.to(o, { yPercent: 0, duration: .55, ease: EASE }, a);
      } else {
        const of = Math.min(48, Math.floor((380 - 72) / (ocols * CW)));
        o.style.cssText = `top:${top}px;right:0;bottom:0;width:380px;padding:36px;flex-direction:column;align-items:flex-start;justify-content:center;gap:16px`; p.style.cssText = `font-size:${of}px;line-height:1.35`;
        gsap.set(o, { xPercent: 101 }); tl.to(o, { xPercent: 0, duration: .55, ease: EASE }, a);
      }
    }
  },

  flow(el, s, t0, say) {
    const N = s.nodes, n = N.length, at = times(s, n, say, .45), wrapRow = n === 3 ? 3 : n === 4 ? 2 : 3, gx = n === 4 ? 150 : 74, gy = 78;
    const w = (W - 2 * PAD - gx * (wrapRow - 1)) / wrapRow, h = n === 3 ? 270 : 182, top = n === 3 ? (s.loop ? 150 : 200) : 122;
    /* Row one runs left to right, row two comes back right to left, like reading a circuit. */
    const pos = N.map((_, i) => { const r = i < wrapRow ? 0 : 1, c = r ? wrapRow - 1 - (i - wrapRow) : i; return { x: PAD + c * (w + gx), y: top + r * (h + gy), r, c }; });
    const svg = el.appendChild(newSvg()), els = [];
    N.forEach((d, i) => {
      const p = pos[i], b = el.appendChild($("div", "node")); b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${w}px;height:${h}px;${n < 5 ? "padding:0 24px" : ""}`;
      const fill = b.appendChild($("div", "fill")), t = b.appendChild($("div", "t", rich(d.t))), sm = d.s ? b.appendChild($("div", "s", rich(d.s))) : null; els.push({ b, t, sm });
      const start = at[i] + (i ? .35 : 0);
      if (i) { const q = pos[i - 1];
        arrow(svg, p.r !== q.r ? [[q.x + w / 2, q.y + h + 4], [p.x + w / 2, p.y - 6]] : p.c > q.c ? [[q.x + w + 4, q.y + h / 2], [p.x - 6, p.y + h / 2]] : [[q.x - 4, q.y + h / 2], [p.x + w + 6, p.y + h / 2]], at[i], "#252423"); }
      gsap.set(b, { autoAlpha: 0, y: -34 }); tl.to(b, { autoAlpha: 1, y: 0, duration: .55, ease: EASE }, start);
      /* the step being spoken about is solid, earlier ones fall back to outline */
      gsap.set(fill, { opacity: 1 }); gsap.set(b, { color: "#fff" });
      if (i < n - 1) tl.to(fill, { opacity: 0, duration: .4, ease: "power1.out" }, at[i + 1]).to(b, { color: "#252423", duration: .4, ease: "power1.out" }, at[i + 1]);
    });
    fitAll(els.map(e => e.t), n === 5 ? 46 : 56, 33);
    const sm = els.filter(e => e.sm).map(e => e.sm); if (sm.length) fitAll(sm, n === 5 ? 38 : 42, 34);
    els.forEach(e => { if ((e.sm ? e.sm.offsetTop + e.sm.offsetHeight : 0) > h - 6 || e.t.offsetTop < 2) problems.push(`${where}: node too full: ${e.t.textContent}`); });
    if (s.loop) {
      const a = pos[n - 1], b = pos[0], start = Math.max(at[n - 1] + .9, say.at(-1)[0] + (at[n - 1] < say.at(-1)[0] ? 0 : .9));
      const pts = n === 3 ? [[a.x + w / 2, a.y + h + 4], [a.x + w / 2, a.y + h + 78], [b.x + w / 2, a.y + h + 78], [b.x + w / 2, b.y + h + 8]]
        : n === 4 ? [[a.x + w / 2, a.y - 4], [b.x + w / 2, b.y + h + 8]]
        : [[a.x - 4, a.y + h / 2], [b.x + w / 2, a.y + h / 2], [b.x + w / 2, b.y + h + 8]];
      arrow(svg, pts, start, "#008272", n === 4 ? .45 : .8);
    }
  },

  boxes(el, s, t0, say) {
    const n = s.boxes.length, at = times(s, n, say, .3), g = el.appendChild($("div", "bins")), per = n === 4 ? 2 : Math.min(n, 3);
    g.style.gridTemplateColumns = `repeat(${per}, 1fr)`; g.style.gridAutoRows = n > 3 ? "204px" : n === 3 ? "310px" : "340px";
    const B = s.boxes.map((d, i) => {
      const b = g.appendChild($("div", "bin")), body = b.appendChild($("div", "body")), v = body.appendChild($("div", "val", colour(String(d.value)).join(" "))), nm = b.appendChild($("div", "name", `<span>${esc(d.name)}</span>`));
      v.querySelectorAll("span").forEach(x => x.className = "");
      gsap.set(b, { autoAlpha: 0, y: -40 }); tl.to(b, { autoAlpha: 1, y: 0, duration: .5, ease: EASE }, at[i]);
      gsap.set(v, { y: -170 }); tl.to(v, { y: 0, duration: .55, ease: EASE }, at[i] + .3);      // the value drops into its labelled box
      return { v, body, nm };
    });
    B.forEach(b => b.body.style.paddingInline = Math.max(...s.boxes.map(d => String(d.value).length)) > 14 ? "8px" : "28px");
    fitAll(B.map(b => b.v), 84, 33, e => e.parentNode); fitAll(B.map(b => b.nm.firstChild), 40, 34, e => e.parentNode);
  },

  compare(el, s, t0, say) {
    const at = times(s, 2, say, .6), heads = [], lis = [];
    [["l", s.left], ["r", s.right]].forEach(([c, d], i) => {
      const h = el.appendChild($("div", "half " + c)), hd = h.appendChild($("h3", "", rich(d.h))), ul = h.appendChild($("ul")); heads.push(hd);
      const items = d.items.map(x => { const li = ul.appendChild($("li", "", `<span>${rich(x)}</span>`)); lis.push(li); return li; });
      gsap.set(h, { clipPath: i ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }); tl.to(h, { clipPath: i ? "inset(0 0 0 0%)" : "inset(0 0% 0 0)", duration: .6, ease: EASE }, at[i]);
      [hd, ...items].forEach((e, j) => rise(e, at[i] + .15 + j * .08, .55));
    });
    fitAll(heads, 50, 38); fitAll(lis.map(l => l.firstChild), 46, 35, e => e.parentNode);
  },
};

/* ---- public ---- */
window.load = async (unit, timing) => {
  await Promise.all(["500 34px Hanken", "750 34px Hanken", "500 34px Mono", "700 34px Mono", "700 34px Kalam"].map(f => document.fonts.load(f, "aA\u20b9")));
  if (tl) tl.kill(); problems = [];
  const root = document.getElementById("scenes"), caps = document.getElementById("captions"), bar = document.getElementById("bar"); root.innerHTML = caps.innerHTML = "";
  gsap.set(bar, { scaleX: 0 });
  tl = gsap.timeline({ paused: true });
  const scenes = unit.video.scenes, dur = timing.dur, WIPE = .7; let prev = null, prevEnd = 0, lastCap = null; const marks = [];
  scenes.forEach((s, i) => {
    const say = timing.scenes[i].say; where = `scene ${i + 1} (${s.kind})`;
    if (say.length !== s.say.length) throw new Error(`${where}: timing has ${say.length} sentences, content has ${s.say.length}`);
    const el = root.appendChild($("section", "scene " + s.kind));
    if (s.kind !== "title") { const h = el.appendChild($("h2", "", rich(s.title || ""))); el.append($("div", "unit", `Unit ${unit.n}`)); if (s.kind !== "points") fit(h, s.kind === "code" ? 46 : s.kind === "recap" ? 72 : 56, 38); }
    /* The wipe sits in the pause between scenes, whatever its length is. */
    const cut = i ? Math.max(prevEnd + .05, say[0][0] - .55) : 0; marks.push(cut);
    if (!i) gsap.set(el, { visibility: "visible" });
    else {
      const edge = el.appendChild($("div", "edge")), p = prev;
      gsap.set(el, { clipPath: "inset(0 0 0 100%)" }); gsap.set(edge, { x: W });
      tl.set(el, { visibility: "visible" }, cut)
        .to(el, { clipPath: "inset(0 0 0 0%)", duration: WIPE, ease: "power3.inOut" }, cut)
        .to(edge, { x: -24, duration: WIPE, ease: "power3.inOut" }, cut)
        .to(p, { x: -200, duration: WIPE, ease: "power3.inOut" }, cut).set(p, { visibility: "hidden" }, cut + WIPE);
      const h = el.querySelector("h2"); gsap.set(h, { x: 60, autoAlpha: 0 }); tl.to(h, { x: 0, autoAlpha: 1, duration: .55, ease: EASE }, cut + .3);
    }
    KIND[s.kind](el, s, cut, say.map(([a, b], j) => [j ? a : Math.max(a, cut + (i ? .35 : .1)), b]), unit);
    s.say.forEach((x, j) => {
      const c = caps.appendChild($("div", "cap", `<span>${rich(x.c)}</span>`)), sp = c.firstChild, at = Math.max(0, say[j][0] - .08);
      let z = 40; const two = () => sp.getClientRects().length && sp.offsetHeight > z * 1.22 * 2 + 4;
      for (sp.style.fontSize = z + "px"; z > 32 && two();) sp.style.fontSize = --z + "px";
      if (two()) problems.push(`${where}: caption longer than two lines: ${x.c.slice(0, 50)}`);
      if (lastCap) tl.to(lastCap, { opacity: 0, duration: .12, ease: "none" }, at);
      tl.to(c, { opacity: 1, duration: .18, ease: "none" }, at + (lastCap ? .1 : 0)); lastCap = c;
      tl.to(bar, { scaleX: Math.min(1, say[j][1] / dur), duration: .6, ease: EASE }, at);
      prevEnd = say[j][1];
    });
    prev = el;
  });
  /* Every stretch in which something moves, merged; everything between two stretches is a frozen picture. */
  spans = [];
  for (const [a, b] of tl.getChildren(true, true, false).map(t => [t.startTime(), t.startTime() + t.duration()]).sort((x, y) => x[0] - y[0])) {
    const l = spans.at(-1); if (l && a <= l[1] + .001) l[1] = Math.max(l[1], b); else spans.push([a, b]);
  }
  await Promise.all([...document.images].map(i => i.decode().catch(() => problems.push("cover image could not be drawn"))));
  window.duration = dur; window.sceneStarts = marks; seek(0);
  return { duration: dur, sceneStarts: marks, problems, moving: spans.reduce((a, [x, y]) => a + y - x, 0) };
};
window.seek = t => { tl.time(Math.min(t, tl.duration()), true); };
/* Next time at which the picture differs from the one at t: t itself while something is moving. */
window.holdUntil = t => { for (const [a, b] of spans) { if (t < a) return a; if (t < b) return t; } return window.duration; };
})();
