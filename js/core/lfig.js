// 「はじめから学ぶ」の図。座標は fig.js、そのほかの図はここでかく
import { fig } from './fig.js';
export { fig, boxFig, histFig } from './fig.js';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 目盛りつきのグラフ。x:[左,右] y:[下,上] xt/yt:[値 または [値,'文字']]。ほかは fig と同じ */
export function gph(o) {
  const [x0, x1] = o.x, [y0, y1] = o.y, h = o.h || 220, w = o.w || 300, k = Math.min((w - 52) / (x1 - x0), (h - 52) / (y1 - y0)), kx = o.eq ? k : (w - 52) / (x1 - x0), ky = o.eq ? k : (h - 52) / (y1 - y0), t = v => Array.isArray(v) ? v : [v, String(v).replace('-', '−')];
  return fig({ ...o, h, ax: [x0, x1, y0, y1], stretch: o.eq ? 0 : 1, txt: [...(o.xt || []).map(t).map(([v, s]) => [v, -14 / ky, s, 'f-tk']), ...(o.yt || []).map(t).map(([v, s]) => [-(6 + 4 * s.length) / kx, v, s, 'f-tk']), ...(o.txt || [])] });
}
const svg = (W, H, s, a) => `<svg class="fig" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${esc(a)}">${s}</svg>`;
const tx = (x, y, s, c = '', a = 'middle') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${esc(s)}</text>`;
/** 数直線。seg:[[左,右,左端をふくむ,右端をふくむ,段]]。左右は null で無限。t:目盛り */
export function nline(lo, hi, ticks, seg = [], lab = '数直線') {
  const W = 310, n = Math.max(1, ...seg.map(s => (s[4] || 0) + 1)), H = 46 + 20 * n, Y = H - 28, X = v => 24 + (v - lo) / (hi - lo) * (W - 48); let s = `<path class="f-axis" d="M8 ${Y}H${W - 10}"/><path class="f-arrow" d="M${W - 4} ${Y}l-8 -4v8z"/>`;
  for (const t of ticks) { const [v, l] = Array.isArray(t) ? t : [t, String(t).replace('-', '−')]; s += `<path class="f-axis" d="M${X(v)} ${Y - 4}v8"/>` + tx(X(v), Y + 20, l); }
  seg.forEach(([a, b, ia, ib, d = 0], i) => { const y = Y - 16 - 20 * d, p = a === null ? 8 : X(a), q = b === null ? W - 14 : X(b), c = i % 2 ? 'hot' : 'l2'; s += `<path class="f-line ${c}" d="M${p} ${a === null ? y : Y}V${y}H${q}V${b === null ? y : Y}"/>`; for (const [v, inc] of [[a, ia], [b, ib]]) if (v !== null) s += `<circle class="f-end ${inc ? 'in' : ''} ${c}" cx="${X(v)}" cy="${Y}" r="4.5"/>`; });
  return svg(W, H, s, lab);
}
/** 2つの集合の図。on は塗る場所 'a'(Aだけ) 'b' 'c'(共通) 'o'(外)、t は {a,b,c,o} の文字 */
export function venn(on = '', t = {}, n = ['A', 'B']) {
  const id = 'v' + Math.random().toString(36).slice(2, 8), A = '<circle cx="115" cy="82" r="52"/>', B = '<circle cx="185" cy="82" r="52"/>'; let s = `<defs><clipPath id="${id}">${B}</clipPath><mask id="${id}a"><rect width="300" height="160" fill="#fff"/><g fill="#000">${B}</g></mask><mask id="${id}b"><rect width="300" height="160" fill="#fff"/><g fill="#000">${A}</g></mask><mask id="${id}o"><rect width="300" height="160" fill="#fff"/><g fill="#000">${A}${B}</g></mask></defs>`;
  if (on.includes('o')) s += `<g class="f-area" mask="url(#${id}o)"><rect x="12" y="12" width="276" height="140"/></g>`; if (on.includes('a')) s += `<g class="f-area" mask="url(#${id}a)">${A}</g>`; if (on.includes('b')) s += `<g class="f-area" mask="url(#${id}b)">${B}</g>`; if (on.includes('c')) s += `<g class="f-area" clip-path="url(#${id})">${A}</g>`;
  s += `<rect class="f-line" x="12" y="12" width="276" height="140"/><g class="f-line">${A}${B}</g>` + tx(72, 44, n[0], 'f-pt') + tx(228, 44, n[1], 'f-pt') + tx(26, 32, 'U', 'f-pt'); for (const [k, x, y] of [['a', 90, 87], ['c', 150, 87], ['b', 210, 87], ['o', 258, 142]]) if (t[k] !== undefined) s += tx(x, y, t[k], 'f-lab');
  return svg(300, 164, s, '集合の図');
}
/** 樹形図。[['表',[['表'],['裏']]],…] の形 */
export function tree(nodes, heads = []) {
  let y = heads.length ? 40 : 18, s = '', mx = 0; const dx = 76, go = (ns, d) => ns.map(([l, ch]) => { let yy; mx = Math.max(mx, d); if (ch && ch.length) { const c = go(ch, d + 1); yy = (c[0] + c[c.length - 1]) / 2; c.forEach(v => s += `<path class="f-thin" d="M${40 + d * dx + 14} ${yy}L${40 + (d + 1) * dx - 14} ${v}"/>`); } else { yy = y; y += 24; } s += tx(40 + d * dx, yy + 5, l); return yy; });
  go(nodes, 0); heads.forEach((h, i) => s += tx(40 + i * dx, 16, h, 'f-pt')); return svg(40 + mx * dx + 50, y, s, '樹形図');
}
/** 棒グラフ(確率分布など) [[名前,値]] */
export function bars(rows, lab = '', fmt = v => v) {
  const W = 300, H = 170, mx = Math.max(...rows.map(r => r[1])), bw = (W - 24) / rows.length; return svg(W, H, rows.map(([n, v], i) => { const h = v / mx * (H - 56); return `<rect class="f-poly" x="${12 + i * bw + bw * .12}" y="${H - 26 - h}" width="${bw * .76}" height="${h}"/>` + tx(12 + (i + .5) * bw, H - 8, n) + tx(12 + (i + .5) * bw, H - 32 - h, fmt(v), 'f-tk'); }).join('') + `<path class="f-axis" d="M10 ${H - 26}H${W - 10}"/>`, lab || '棒グラフ');
}
/** 単位円と角 th(度)。show: 'sc' で cos と sin の長さ */
export function ucirc(th, show = 'sc', lab = 'θ') {
  const r = th * Math.PI / 180, x = Math.cos(r), y = Math.sin(r), pts = { O: [0, 0], P: [x, y, [x || .2, -y || .2]], H: [x, 0], A: [1, 0] }, flat = Math.abs(y) < .02 || Math.abs(x) < .02;
  const arc = [], n = 40; for (let i = 0; i <= n; i++) { const t = r * i / n; arc.push([.22 * Math.cos(t), .22 * Math.sin(t)]); }
  const s = fig({ ax: [-1.3, 1.3, -1.3, 1.3], h: 250, w: 260, pad: 18, pts, hide: 'OHA', circ: [['O', 1]], seg: ['OP', ...(show && !flat ? ['OH:hot', 'HP:l2'] : [])], dots: 'P', right: show && !flat ? ['OHP'] : [], txt: [[1.1, -.13, '1', 'f-tk'], [-1.13, -.13, '−1', 'f-tk'], ...(th ? [[.38 * Math.cos(r / 2), .38 * Math.sin(r / 2), lab]] : [])] });
  const k = (260 - 36) / 2.6, h = 2.6 * k + 36, X = v => 18 + (v + 1.3) * k, Y = v => h - 18 - (v + 1.3) * k; return s.replace('</svg>', `<path class="f-ang" d="${arc.map(([a, b], i) => (i ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(b).toFixed(1)).join('')}"/></svg>`);
}
/** 矢印(ベクトル)の図。pts:{A:[x,y]} ar:[['A','B','a','hot'?]] seg/hide/dots は fig と同じ */
export function vecs({ pts, ar = [], h = 190, w = 290, ...o }) {
  const base = fig({ pts, h, w, ...o }), P = [...Object.values(pts), ...(o.txt || [])], pad = 26, xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), k = Math.min((w - 52) / ((Math.max(...xs) - x0) || 1), (h - 52) / ((Math.max(...ys) - y0) || 1)), H = (Math.max(...ys) - y0) * k + 52, X = x => pad + (x - x0) * k, Y = y => H - pad - (y - y0) * k;
  return base.replace('</svg>', ar.map(([a, b, l = '', c = '', s = 1]) => { const p = pts[a], q = pts[b], X1 = X(p[0]), Y1 = Y(p[1]), X2 = X(q[0]), Y2 = Y(q[1]), d = Math.hypot(X2 - X1, Y2 - Y1), u = (X2 - X1) / d, v = (Y2 - Y1) / d; return `<path class="f-line ${c}" d="M${X1} ${Y1}L${X2 - u * 6} ${Y2 - v * 6}"/><path class="f-head ${c}" d="M${X2} ${Y2}L${X2 - u * 11 - v * 5} ${Y2 - v * 11 + u * 5}L${X2 - u * 11 + v * 5} ${Y2 - v * 11 - u * 5}z"/>` + (l ? tx((X1 + X2) / 2 + v * 14 * s, (Y1 + Y2) / 2 - u * 14 * s + 5, l, 'f-lab') : ''); }).join('') + '</svg>');
}
/** 散布図 */
export const scat = (L, o = {}) => gph({ x: [0, 10.6], y: [0, 10.6], h: 170, w: 200, ...o, pts: Object.fromEntries(L.map((p, i) => ['p' + i, p])), hide: L.map((_, i) => 'p' + i).join(' '), dots: L.map((_, i) => 'p' + i).join(' ') });
