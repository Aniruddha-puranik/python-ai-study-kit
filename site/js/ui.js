export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const md = s => esc(s).split('\n\n').map(p => `<p>${inline(p)}</p>`).join('');
export const inline1 = s => inline(esc(s));
// One pass, so that code such as `**kwargs` is never read as bold.
const inline = s => s.replace(/`([^`]+)`|\*\*([^*`]+)\*\*/g, (_, c, b) => c ? `<code>${c}</code>` : `<strong>${b}</strong>`);
export const hand = s => esc(s).split(/(`[^`]+`)/).map(x => x[0] === '`' && x.length > 1 ? `<code>${x.slice(1, -1)}</code>` : x.replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/-&gt;/g, '→')).join('');
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

const PY = /(#[^\n]*)|((?:\b[rbftu]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(@[\w.]+)|\b(False|None|True|and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield|self)\b|\b(\d[\d_]*\.?\d*)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
const SH = /((?:^|\s)#[^\n]*|--[^\n]*(?=\n|$)(?<=-- [^\n]*))|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\$\{?\w+\}?)|\b(SELECT|FROM|WHERE|GROUP|BY|ORDER|JOIN|LEFT|INNER|ON|AS|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|PRIMARY|KEY|FOREIGN|REFERENCES|NOT|NULL|AND|OR|HAVING|LIMIT|DESC|ASC|BEGIN|COMMIT|ROLLBACK|UNIQUE|DEFAULT|RUN|COPY|CMD|WORKDIR|ENV|EXPOSE|ENTRYPOINT|USER|HEALTHCHECK|true|false|null)\b|\b(\d+\.?\d*)\b|(\b)\B/g;
export function hl(src, lang = 'python') {
  if (lang === 'text') return esc(src);
  const re = lang === 'python' ? PY : SH, cls = ['c', 's', 'd', 'k', 'n', 'f']; let out = '', i = 0;
  for (const m of src.matchAll(re)) {
    const g = m.slice(1).findIndex(x => x); if (g < 0) continue;
    out += esc(src.slice(i, m.index)) + `<i class="t-${cls[g]}">${esc(m[0])}</i>`; i = m.index + m[0].length;
  }
  return out + esc(src.slice(i));
}

const P = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', next: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  learn: '<path d="M4 5.5c3-1 5.5-.8 8 1 2.500-1.800 5-2 8-1v13c-3-1-5.500-.8-8 1-2.500-1.800-5-2-8-1z"/><path d="M12 6.500v13"/>', pen: '<path d="M4.500 19.500 6 15 16.500 4.500l3 3L9 18z"/><path d="m14 7 3 3"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>', cards: '<rect x="4" y="7.500" width="12" height="12" rx="2"/><path d="M8 4.500h10a2 2 0 0 1 2 2v10"/>', me: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>',
  down: '<path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1"/>',
  stop: '<rect x="6.500" y="6.500" width="11" height="11" rx="1.500" fill="currentColor" stroke="none"/>', reset: '<path d="M5 12a7 7 0 1 0 2.500-5.300"/><path d="M8 3v4.500h4.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.600 5.600 7 7m10 10 1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', ear: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3.500" y="13" width="4" height="6.500" rx="1.500"/><rect x="16.500" y="13" width="4" height="6.500" rx="1.500"/>',
};
export const icon = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
// The snake grows round the ring as you learn. `n` is the unit number in the middle, `snake` adds the head.
export const ring = (p, size = 40, n = '', snake) => { const r = size / 2 - 3, c = 2 * Math.PI * r; return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(p * 100)}% done"><circle cx="${size / 2}" cy="${size / 2}" r="${r}"/><circle class="v" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>${p >= 1 ? `<path class="ok" d="m${size * .32} ${size * .52} ${size * .13} ${size * .13} ${size * .25}-${size * .27}"/>` : n ? `<text x="${size / 2}" y="${size / 2}" dy=".35em" text-anchor="middle">${n}</text>` : ''}${snake && p < 1 ? `<g class="hd" transform="rotate(${p * 360} ${size / 2} ${size / 2}) translate(${size / 2} ${size / 2 - r}) scale(${size > 60 ? 1.9 : 1.25})"><path d="M7 0h4m2.500-2L11 0l2.500 2"/><ellipse rx="7" ry="5.200"/><circle cx="2" cy="-1.500" r="1.300"/></g>` : ''}</svg>`; };
export function toast(t) { document.querySelector('.toast')?.remove(); const e = h(`<div class="toast" role="status">${esc(t)}</div>`); document.body.append(e); setTimeout(() => e.remove(), 2600); }

// Diagrams: real HTML boxes in a grid (text stays readable on a phone) with the arrows drawn over them.
export function diagram(d, small) {
  // The loop-back arrow runs down whichever side has no boxes in the way.
  const be = d.edges.find(e => e.back), at = id => d.nodes.find(n => n.id === id), clear = (n, s) => !d.nodes.some(m => m.r === n.r && (s < 0 ? m.c < n.c : m.c > n.c));
  const back = !be ? '' : [-1, 1].find(s => clear(at(be.f), s) && clear(at(be.t), s)) === -1 ? 'l' : 'r';
  const top = d.edges.some(e => e.l && !e.back && at(e.f).r === 0 && at(e.t).r === 0);
  const f = h(`<figure class="dia${small ? ' small' : ''}${back ? ` has-back back-${back}` : ''}${top ? ' lab-top' : ''}">${d.title && !small ? `<figcaption>${esc(d.title)}</figcaption>` : ''}<div class="dia-g" style="--cols:${d.cols || 1}"><svg aria-hidden="true"></svg>${d.nodes.map(n => `<div class="dn dn-${n.k || 'step'}" data-id="${esc(n.id)}" style="grid-column:${n.c + 1};grid-row:${n.r + 1}"><b>${esc(n.t)}</b>${n.s ? `<span>${esc(n.s)}</span>` : ''}</div>`).join('')}</div>${d.caption && !small ? `<p>${inline1(d.caption)}</p>` : ''}</figure>`);
  f._d = d; f._back = back; return f;
}
export function layoutDiagram(f) {
  const d = f._d, g = f.querySelector('.dia-g'), svg = g.querySelector('svg'), W = g.offsetWidth, H = g.offsetHeight; if (!W) return;
  const box = id => { const e = g.querySelector(`[data-id="${CSS.escape(id)}"]`); return { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }; };
  const by = Object.fromEntries(d.nodes.map(n => [n.id, n])); let s = '', lab = '';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
  for (const e of d.edges) {
    const a = box(e.f), b = box(e.t), A = by[e.f], B = by[e.t]; let p, m, head;
    if (e.back) {
      const L = f._back === 'l', x = L ? 7 : W - 7, k = L ? 1 : -1, y1 = a.y + a.h / 2, y2 = b.y + b.h / 2, v = y2 < y1 ? -1 : 1, xa = L ? a.x : a.x + a.w, xb = L ? b.x - 3 : b.x + b.w + 3;
      p = `M${xa} ${y1}H${x + 10 * k}Q${x} ${y1} ${x} ${y1 + 10 * v}V${y2 - 10 * v}Q${x} ${y2} ${x + 10 * k} ${y2}H${xb}`; head = [xb, y2, L ? 0 : 180];
      m = [x + 9 * k, a.y - 12, L ? 'start' : 'end'];
    }
    else if (A.r === B.r) { const r = B.c > A.c, x1 = r ? a.x + a.w : a.x, x2 = r ? b.x - 3 : b.x + b.w + 3, y = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2; p = `M${x1} ${y}H${x2}`; head = [x2, y, r ? 0 : 180]; m = [(x1 + x2) / 2, e.l && e.l.length * 7.4 > Math.abs(x2 - x1) - 14 ? Math.min(a.y, b.y) - 8 : y - 9, 'middle']; }
    else { const x1 = a.x + a.w / 2, x2 = b.x + b.w / 2, y1 = a.y + a.h, y2 = b.y - 3, my = y1 + (y2 - y1) * .5; p = Math.abs(x1 - x2) < 2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}C${x1} ${my + 6} ${x2} ${my - 6} ${x2} ${y2}`; head = [x2, y2, 90]; m = Math.abs(x1 - x2) < 2 ? [x1 + 8, my + 4, 'start'] : [(x1 + x2) / 2, my + 4, 'middle']; }
    s += `<path class="ed" d="${p}"/><path class="hd" d="M-8-5 0 0-8 5" transform="translate(${head[0]} ${head[1]}) rotate(${head[2]})"/>`;
    if (e.l) lab += `<text x="${m[0]}" y="${m[1]}" text-anchor="${m[2]}">${esc(e.l)}</text>`;
  }
  svg.innerHTML = s + lab;
}
