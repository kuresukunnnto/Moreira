// 図形・グラフ・統計図の SVG を作る
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/**
 * pts:{A:[x,y]} / seg:['AB','CD:dash','EF:hot'] / poly:['ABC'] / circ:[['O',r]|[x,y,r]]
 * ang:[['ABC','40°']] (頂点はまん中) / right:['ABC'] / len:[['AB','6']] / txt:[[x,y,'文字']]
 * ax:[x0,x1,y0,y1] 座標軸 / fn:[[f,x0,x1,class]] / area:[[f,g,x0,x1]] / hide:'O' ラベルなし / dots:'AB'
 */
export function fig(o) {
  const W = o.w || 300, pad = o.pad ?? 26;
  const P = o.pts || {}, all = Object.values(P).map(p => [p[0], p[1]]);
  const circ = (o.circ || []).map(c => typeof c[0] === 'string' ? [P[c[0]][0], P[c[0]][1], c[1], c[2]] : c);
  circ.forEach(([x, y, r]) => all.push([x - r, y - r], [x + r, y + r]));
  (o.txt || []).forEach(t => all.push([t[0], t[1]]));
  if (o.ax) all.push([o.ax[0], o.ax[2]], [o.ax[1], o.ax[3]]);
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const maxH = o.h || 230;
  let k = (W - 2 * pad) / ((x1 - x0) || 1), ky;
  if (o.ax && o.stretch) ky = (maxH - 2 * pad) / ((y1 - y0) || 1); else { k = Math.min(k, (maxH - 2 * pad) / ((y1 - y0) || 1)); ky = k; }
  const w = (x1 - x0) * k + 2 * pad, h = (y1 - y0) * ky + 2 * pad;
  const X = x => +(pad + (x - x0) * k).toFixed(2), Y = y => +(h - pad - (y - y0) * ky).toFixed(2);
  const names = Object.keys(P), vis = names.filter(n => !(o.hide || '').includes(n));
  const cx = vis.reduce((s, n) => s + P[n][0], 0) / (vis.length || 1), cy = vis.reduce((s, n) => s + P[n][1], 0) / (vis.length || 1);
  let s = '';
  const clip = 'c' + Math.random().toString(36).slice(2, 8);
  for (const [f, g, a, b] of o.area || []) { let d = ''; const N = 60; for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; d += (i ? 'L' : 'M') + X(x) + ' ' + Y(f(x)); } for (let i = N; i >= 0; i--) { const x = a + (b - a) * i / N; d += 'L' + X(x) + ' ' + Y(g(x)); } s += `<path class="f-area" d="${d}Z"/>`; }
  for (const q of o.poly || []) { const [n, c = ''] = q.split(':'); s += `<polygon class="f-poly ${c}" points="${[...n].map(c => X(P[c][0]) + ',' + Y(P[c][1])).join(' ')}"/>`; }
  if (o.ax) {
    const [a, b, c, d] = o.ax;
    s += `<path class="f-axis" d="M${X(a)} ${Y(0)}H${X(b)}M${X(0)} ${Y(c)}V${Y(d)}"/><path class="f-arrow" d="M${X(b) + 5} ${Y(0)}l-8 -4v8zM${X(0)} ${Y(d) - 5}l-4 8h8z"/>`;
    s += `<text class="f-it" x="${X(b) + 7}" y="${Y(0) + 15}" text-anchor="middle">x</text><text class="f-it" x="${X(0) - 18}" y="${Y(d) + 5}">y</text><text x="${X(0) - 9}" y="${Y(0) + 14}" text-anchor="middle">O</text>`;
  }
  for (const [x, y, r, c] of circ) s += `<circle class="f-line ${c || ''}" cx="${X(x)}" cy="${Y(y)}" r="${+(r * k).toFixed(2)}"/>`;
  if (o.fn) {
    s += `<clipPath id="${clip}"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${clip})">`;
    for (const [f, a, b, c] of o.fn) { let d = '', on = false; for (let i = 0; i <= 160; i++) { const x = a + (b - a) * i / 160, y = f(x); if (!isFinite(y) || y > y1 + (y1 - y0) || y < y0 - (y1 - y0)) { on = false; continue; } d += (on ? 'L' : 'M') + X(x) + ' ' + Y(y); on = true; } s += `<path class="f-fn ${c || ''}" d="${d}"/>`; }
    s += '</g>';
  }
  for (const q of o.seg || []) { const [n, c = ''] = q.split(':'); const a = P[n[0]], b = P[n[1]]; s += `<line class="f-line ${c}" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`; }
  const dir = (p, q) => { const dx = X(q[0]) - X(p[0]), dy = Y(q[1]) - Y(p[1]), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  for (const n of o.right || []) { const B = P[n[1]], u = dir(B, P[n[0]]), v = dir(B, P[n[2]]), z = 9; s += `<path class="f-thin" d="M${X(B[0]) + u[0] * z} ${Y(B[1]) + u[1] * z}l${v[0] * z} ${v[1] * z}l${-u[0] * z} ${-u[1] * z}"/>`; }
  for (const [n, t, z = 17] of o.ang || []) {
    const B = P[n[1]], u = dir(B, P[n[0]]), v = dir(B, P[n[2]]), bx = X(B[0]), by = Y(B[1]);
    const sw = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0;
    let mx = u[0] + v[0], my = u[1] + v[1]; const l = Math.hypot(mx, my); if (l < 1e-6) { mx = -u[1]; my = u[0]; } else { mx /= l; my /= l; }
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, far = z + 9 + (half < 0.45 ? 14 : 5);
    s += `<path class="f-ang" d="M${bx + u[0] * z} ${by + u[1] * z}A${z} ${z} 0 0 ${sw} ${bx + v[0] * z} ${by + v[1] * z}"/><text class="f-lab" x="${bx + mx * far}" y="${by + my * far + 4.5}" text-anchor="middle">${esc(t)}</text>`;
  }
  for (const [n, t, side] of o.len || []) {
    const a = P[n[0]], b = P[n[1]], mx = (X(a[0]) + X(b[0])) / 2, my = (Y(a[1]) + Y(b[1])) / 2, u = dir(a, b); let nx = -u[1], ny = u[0];
    if ((X(cx) - mx) * nx + (Y(cy) - my) * ny > 0) { nx = -nx; ny = -ny; } if (side === -1) { nx = -nx; ny = -ny; }
    const off = 9 + Math.abs(nx) * 4 * Math.max(1, String(t).length * 0.9);
    s += `<text class="f-lab" x="${mx + nx * off}" y="${my + ny * off + 5}" text-anchor="middle">${esc(t)}</text>`;
  }
  for (const n of names) {
    if ((o.dots || '').includes(n)) s += `<circle class="f-dot" cx="${X(P[n][0])}" cy="${Y(P[n][1])}" r="3.2"/>`;
    if ((o.hide || '').includes(n)) continue;
    let dx, dy; if (P[n][2]) [dx, dy] = P[n][2]; else { dx = X(P[n][0]) - X(cx); dy = Y(P[n][1]) - Y(cy); } const l = Math.hypot(dx, dy) || 1; if (!dx && !dy) { dx = 0.7; dy = 0.7; }
    s += `<text class="f-pt" x="${X(P[n][0]) + dx / l * 13}" y="${Y(P[n][1]) + dy / l * 13 + 5}" text-anchor="middle">${n}</text>`;
  }
  for (const [x, y, t, c] of o.txt || []) s += `<text class="${c || 'f-lab'}" x="${X(x)}" y="${Y(y) + 5}" text-anchor="middle">${esc(t)}</text>`;
  return `<svg class="fig" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" role="img" aria-label="問題の図">${s}</svg>`;
}
/** 箱ひげ図 rows:[[名前,[min,q1,med,q3,max]]] */
export function boxFig(rows, a, b, step) {
  const W = 310, L = 30, Rr = 12, X = v => L + (v - a) / (b - a) * (W - L - Rr); let s = ''; const H = rows.length * 42 + 30;
  for (let v = a; v <= b; v += step) s += `<line class="f-grid" x1="${X(v)}" x2="${X(v)}" y1="4" y2="${H - 22}"/><text x="${X(v)}" y="${H - 7}" text-anchor="middle">${v}</text>`;
  rows.forEach(([n, q], i) => { const y = 24 + i * 42; s += `<text class="f-pt" x="12" y="${y + 5}" text-anchor="middle">${n}</text><path class="f-line" d="M${X(q[0])} ${y}H${X(q[1])}M${X(q[3])} ${y}H${X(q[4])}M${X(q[0])} ${y - 7}v14M${X(q[4])} ${y - 7}v14"/><rect class="f-poly" x="${X(q[1])}" y="${y - 12}" width="${X(q[3]) - X(q[1])}" height="24"/><line class="f-line hot" x1="${X(q[2])}" x2="${X(q[2])}" y1="${y - 12}" y2="${y + 12}"/>`; });
  return `<svg class="fig" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="箱ひげ図">${s}</svg>`;
}
/** ヒストグラム */
export function histFig(lo, step, fs) {
  const W = 300, H = 170, mx = Math.max(...fs), bw = (W - 50) / fs.length, Y = v => H - 26 - v / mx * (H - 44); let s = '';
  for (let v = 0; v <= mx; v += mx > 8 ? 2 : 1) s += `<line class="f-grid" x1="30" x2="${W - 18}" y1="${Y(v)}" y2="${Y(v)}"/><text x="22" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  fs.forEach((f, i) => s += `<rect class="f-poly" x="${30 + i * bw}" y="${Y(f)}" width="${bw}" height="${Y(0) - Y(f)}"/>`);
  fs.concat(0).forEach((_, i) => s += `<text x="${30 + i * bw}" y="${H - 9}" text-anchor="middle">${lo + i * step}</text>`);
  return `<svg class="fig" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="ヒストグラム">${s}</svg>`;
}
