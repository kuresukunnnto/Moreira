// はじめから学ぶ: 本文の形、数式、図、確認問題の答え(別の計算)、オフライン用の一覧を調べる
import { readFileSync, readdirSync } from 'node:fs';
import { LEARN, FIGS, LESSON } from '../js/data/learn/index.js';
import { UNITS, GEN } from '../js/core/bank.js';
import { grade } from '../js/core/expr.js';
import { order } from '../js/core/lesson.js';
import { checkText } from './text.mjs';
let bad = 0, n = 0; const ng = (...a) => { bad++; console.log('NG', ...a); };
const eq = (k, a, b) => Math.abs(a - b) < 1e-9 || ng(k, '答えが合わない', a, b);
// 数を入れる問題の答えを、解説とは別の計算(総当たり・数値計算)で出す
const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), root = (f, a, b) => { for (let i = 0; i < 200; i++) { const m = (a + b) / 2; f(a) * f(m) <= 0 ? b = m : a = m; } return (a + b) / 2; };
const area = (f, a, b, N = 2000) => { const h = (b - a) / N; let s = 0; for (let i = 0; i < N; i++) s += f(a + i * h) + 4 * f(a + (i + .5) * h) + f(a + (i + 1) * h); return s * h / 6; };
const dd = (f, x) => (f(x + 1e-3) - f(x - 1e-3)) / 2e-3, near = x => Math.round(x * 1e4) / 1e4, dice = R(1, 6).flatMap(a => R(1, 6).map(b => [a, b])), cnt = (L, f) => L.filter(f).length, coins = k => R(0, 2 ** k - 1).map(x => x.toString(2).split('1').length - 1);
const mean = L => L.reduce((a, b) => a + b, 0) / L.length, vr = L => mean(L.map(x => (x - mean(L)) ** 2)), perm = k => k ? k * perm(k - 1) : 1;
const A = {
  'factor.2': () => (1 - 6) * (1 + 4) - 1 + 2, 'factor.3': () => 100 - 19 * 1, 'factor.5': () => R(1, 99).find(k => k * k === 49), 'factor.6': () => 2809 - 2209,
  'root.2': () => R(1, 30).filter(k => k * k <= 30).at(-1), 'root.3': () => near(Math.sqrt(50) / Math.SQRT2), 'root.4': () => near((Math.sqrt(18) + Math.sqrt(8)) / Math.SQRT2), 'root.5': () => near((7 ** .5 + 3 ** .5) * (7 ** .5 - 3 ** .5)),
  'quadeq.2': () => R(0, 99).filter(x => x * x - 9 * x + 20 === 0).at(-1), 'quadeq.4': () => R(-99, 99).find(a => 4 + 2 * a - 8 === 0), 'quadeq.5': () => R(5, 99).find(x => x * (x - 4) === 45),
  'parab.1': () => R(1, 99).find(a => a * 4 === 12), 'parab.4': () => (3 * 16 - 3) / (4 - -1), 'parab.5': () => R(-9, 9).filter(x => x * x === 2 * x + 3).at(-1),
  'similar.1': () => 12 / (9 / 6), 'similar.3': () => 6 / (3 / 5), 'similar.4': () => 14 * .5, 'similar.6': () => 15 / (3 / 2),
  'circle.1': () => 35 * 2, 'circle.2': () => { const P = t => [Math.cos(t), Math.sin(t)], [a, b, c] = [P(0), P(Math.PI / 2), P(4)], u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]]; return near(Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI); }, 'circle.3': () => 180 - 68, 'circle.5': () => R(1, 99).find(x => 4 * x === 20),
  'pythag.1': () => Math.hypot(5, 12), 'pythag.4': () => Math.hypot(6, 8), 'pythag.5': () => Math.hypot(2, 3, 6), 'sample.2': () => 5000 * .02,
  'h-numexpr.1': () => Math.log2(5 * 2 ** 2 / 5), 'h-numexpr.2': () => coins(3).filter(c => c === 2).length, 'h-numexpr.6': () => { const x = 2 + 3 ** .5, y = 2 - 3 ** .5; return near(x * x + y * y); },
  'h-set.3': () => 40 - (11 + 8 + 4), 'h-quadfn.1': () => 2 * 9 - 3, 'h-quadfn.3': () => Math.min(...R(-99, 99).map(x => x * x + 10 * x + 30)), 'h-quadfn.4': () => Math.max(...R(-100, 200).map(k => k / 100).map(x => x * x - 2 * x + 3)),
  'h-trig1.2': () => near(Math.cos(Math.asin(.8))), 'h-trig1.4': () => near(5 / Math.sin(Math.PI / 6) / 2), 'h-trig1.6': () => near(14 * Math.sin(Math.PI * 5 / 6)),
  'h-data.2': () => vr([1, 3, 5, 7]), 'h-data.3': () => near(vr([3, -3, 0, 0, 0, 0].map(x => x * 2)) * 1),
  'h-count.1': () => R(1, 4).flatMap(a => R(1, 3).map(b => [a, b])).length, 'h-count.2': () => perm(5) / 5, 'h-count.4': () => cnt(coins(5), c => c === 2), 'h-count.5': () => cnt(coins(4), c => c === 2) / 2, 'h-count.6': () => cnt(R(0, 4).flatMap(x => R(0, 4).map(y => x + y)), s => s <= 4),
  'h-prob.1': () => cnt(dice, ([a, b]) => a + b === 5) / 36, 'h-prob.2': () => cnt(dice, d => d.includes(1)) / 36, 'h-prob.3': () => cnt(coins(3), c => c === 2) / 8, 'h-prob.4': () => { const L = R(0, 4).flatMap(a => R(0, 4).map(b => [a, b])).filter(([a, b]) => a !== b && a < 3); return cnt(L, d => d[1] < 3) / L.length; }, 'h-prob.6': () => mean(coins(2)) * 10,
  'h-geom.1': () => R(1, 9).find(x => x * 12 === (10 - x) * 8), 'h-geom.2': () => 9 - 9 / 3, 'h-geom.4': () => 90 - (90 - 65), 'h-geom.5': () => R(1, 99).find(x => 4 * x === 24), 'h-geom.6': () => R(1, 99).find(f => 6 - 12 + f === 2),
  'h-integer.2': () => { const g = (a, b) => b ? g(b, a % b) : a, a = R(1, 150).find(a => 150 % a === 0 && g(a, 150 / a) === 5); return R(1, 150).find(m => m % a === 0 && m % (150 / a) === 0); }, 'h-integer.3': () => 1024 % 7, 'h-integer.4': () => R(1, 91).filter(d => 143 % d === 0 && 91 % d === 0).at(-1), 'h-integer.6': () => cnt(R(-10, 10), x => x && 10 % x === 0), 'h-integer.7': () => parseInt('212', 3),
  'h-proof.1': () => near([-2, -1, 0, 1, 2].reduce((s, x, i) => s + [-1, 16, -30, 16, -1][i] * (x + 2) ** 4, 0) / 24), 'h-proof.3': () => 13 / 6, 'h-proof.4': () => -4 + 3 + 5, 'h-proof.6': () => Math.min(...R(1, 400).map(k => k / 100).map(x => 4 * x + 1 / x)),
  'h-complex.1': () => 1 * 1 - 2 * -2, 'h-complex.3': () => near((2 + 7 ** .5) ** 2 + (2 - 7 ** .5) ** 2), 'h-complex.4': () => 2 ** 3 + 2 - 5,
  'h-coord.1': () => mean([2, -1, 5]), 'h-coord.3': () => { const x = -1, y = root(y => x * x + y * y + 2 * x - 8 * y + 8, 4, 20); return near(y - 4); }, 'h-coord.4': () => 2 * root(x => x * x + 9 - 25, 0, 5), 'h-trig2.6': () => Math.cos(2 * Math.acos(1 / 3)),
  'h-exp.1': () => 3 ** -2 * 3 ** 4, 'h-exp.2': () => near(16 ** .75), 'h-exp.4': () => R(1, 9).find(k => 3 ** k === 81), 'h-exp.5': () => near(Math.log(36) / Math.log(6)), 'h-exp.7': () => String(3n ** 20n).length,
  'h-diff.1': () => near(dd(x => x * x, 3)), 'h-diff.2': () => near(dd(x => x ** 3 - 4 * x, 2)), 'h-diff.4': () => Math.min(...R(0, 400).map(k => k / 100).map(x => x ** 3 - 12 * x)),
  'h-int.2': () => area(x => 3 * x * x - 2 * x, 0, 2), 'h-int.3': () => area(x => 3 * x * x, 0, 2), 'h-int.5': () => area(x => 2 * x + 4 - 2 * x * x, -1, 2),
  'h-seq.1': () => { let a = 5; for (let i = 1; i < 20; i++) a += 3; return a; }, 'h-seq.2': () => R(0, 9).reduce((s, k) => s + 2 ** k, 0), 'h-seq.3': () => R(1, 10).reduce((s, k) => s + k * k, 0), 'h-seq.4': () => 1 + 1, 'h-seq.5': () => R(1, 9).reduce((s, k) => s + 1 / k / (k + 1), 0),
  'h-stat.1': () => vr([1, 3]), 'h-stat.2': () => vr([2, -2].map(x => 3 * x - 5)), 'h-stat.3': () => Math.sqrt(100 * vr([0, 1])), 'h-stat.4': () => (66 - 50) / 8, 'h-stat.5': () => Math.sqrt(400 / 100),
  'h-vec.2': () => R(-99, 99).find(x => 2 * 9 - -3 * x === 0), 'h-vec.3': () => R(-99, 99).find(x => 4 * x - 24 === 0), 'h-vec.4': () => R(-9, 9).find(d => 9 - 2 * d + 4 === 7),
  'h-vecs.1': () => Math.hypot(2, 3, 6), 'h-vecs.2': () => R(-99, 99).find(x => 2 - x - 3 === 0), 'h-vecs.3': () => near(.5 * 15 * Math.sin(Math.acos(9 / 15))), 'h-vecs.4': () => 1 - 1 / 2 - 1 / 3, 'h-vecs.5': () => Math.sqrt(25 - 16)
};
for (const u of UNITS) {
  const L = LEARN[u.id], quiet = u.grade === '中1' || u.grade === '中2'; if (!L?.length) { ng(u.id, '学ぶ回がない'); continue; }
  const used = new Set();
  L.forEach((l, i) => {
    if (l.no !== i + 1 || !l.t || !l.aim || LESSON[l.id] !== l) ng(l.id, '見出し'); for (const g of l.gens) if (!GEN[g]) ng(l.id, '型がない', g);
    const asks = l.b.filter(b => b.k === 'q' || b.k === 'n'); if (quiet ? asks.length : !asks.length) ng(l.id, quiet ? '中1・中2は説明だけ' : '確認問題がない');
    for (const b of l.b) {
      for (const s of [b.a, b.b, b.q, b.e, b.t, ...(b.s || []), ...(b.o || []), ...(b.r || []).flat()]) if (typeof s === 'string') { const e = checkText(s); if (e) ng(l.id, e); }
      if (['ng', 'def', 'why'].includes(b.k) && !b.b) ng(l.id, '「::」のあとがない', b.a);
      if (b.k === 'fig') { used.add(b.a); const f = FIGS[u.id]?.[b.a]; if (!f) { ng(l.id, '図がない', b.a); continue; } const S = typeof f === 'function' ? [f()] : [1, 2, 4].map(j => f.f(...f.s.map(z => z[j])).fig); if (S.some(s => !/<svg/.test(s) || /NaN|undefined/.test(s))) ng(l.id, '図がこわれている', b.a); }
      if (b.k === 'q') { n++; if (b.o.length < 3 || new Set(b.o).size !== b.o.length || !b.e || [...order(b)].sort().join() !== b.o.map((_, j) => j).join()) ng(l.id, '選択問題の形', b.q); }
      if (b.k === 'n') { n++; if (!b.e || grade(b.a, { ans: b.a, form: 'any' }).r !== 'ok') ng(l.id, '入力問題の形', b.q); const [p, q = 1] = b.a.split('/').map(Number); A[l.id] ? eq(l.id, p / q, A[l.id]()) : ng(l.id, '検算がない', b.q); }
    }
  });
  for (const k in FIGS[u.id] || {}) if (!used.has(k)) ng(u.id, '使っていない図', k);
}
// 新しいファイルがオフライン用の一覧に入っているか
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const d of ['js', 'js/core', 'js/data', 'js/data/learn', 'js/ui']) for (const f of readdirSync(new URL('../' + d, import.meta.url))) if (f.endsWith('.js') && !sw.includes(`"${d}/${f}"`)) ng('sw.js にない', `${d}/${f}`);
console.log(`learn: ${Object.keys(LESSON).length}回、確認問題${n}問、NG ${bad}`); if (bad) process.exit(1);
