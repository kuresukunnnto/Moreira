// 問題の台帳: 単元・自動生成問題・難関問題を同じ形で取り出す
import { UNITS } from '../data/index.js';
import { HARD, HARD_BY_ID } from '../data/hard.js';
import { WAZA, WAZA_BY_ID } from '../data/waza.js';
import { GUIDE } from '../data/guide.js';
import { build, rng } from './kit.js';
import { state } from './store.js';
export { UNITS, HARD, HARD_BY_ID, WAZA, WAZA_BY_ID, GUIDE };
export const LINES = { num: '数と式', fun: '関数', geo: '図形', dat: 'データと確率' };
export const GRADES = ['中1', '中2', '中3', '数I・A', '数II・B・C'];
export const UNIT = Object.fromEntries(UNITS.map(u => [u.id, u]));
export const GEN = {}; UNITS.forEach(u => u.gens.forEach(g => { GEN[u.id + '.' + g.id] = { u, g }; }));
WAZA.forEach(w => { if (w.gen) GEN['w.' + w.id] = { u: UNIT[w.unit], g: w.gen, waza: w.id }; });
/** 例題の通し番号。中学は1から、高校は数I・A、数II・Bごとに1から */
export const EX = []; export const EXNO = {};
{ const c = {}; UNITS.forEach(u => { const b = u.grade.startsWith('中') ? '中学' : u.grade; [...u.gens].sort((x, y) => x.lv - y.lv).forEach(g => { const k = u.id + '.' + g.id, no = c[b] = (c[b] || 0) + 1; EXNO[k] = no; EX.push({ k, u, g, no }); }); }); }
export const EX_SEED = 20260401;
/** その問題に使える奥の手 */
export const wazaOf = k => k.startsWith('w.') ? [WAZA_BY_ID[k.slice(2)]] : WAZA.filter(w => w.drill === k);
export const LV = ['', '基本', '標準', '発展', '難関'];
export const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;
export const valid = k => k.startsWith('hard.') ? !!HARD_BY_ID[k.slice(5)] : !!GEN[k];
export function problem({ k, seed }) {
  if (k.startsWith('hard.')) { const h = HARD_BY_ID[k.slice(5)]; return { ...h, kind: 'hard', hid: h.id, name: h.title, u: UNIT[h.unit], lv: 3, hints: h.hints }; }
  const { u, g } = GEN[k]; return { ...build(g, seed), kind: 'gen', name: g.name, u, lv: g.lv, get hints() { return this.hint ? [this.hint] : []; } };
}
/** 苦手・復習時期・レベルを考えて次の問題を選ぶ */
export function choose(keys, lvs, prev) {
  const sk = state().skills, now = Date.now(); let ks = keys.filter(k => GEN[k] && (!lvs || lvs.includes(GEN[k].g.lv))); if (!ks.length) ks = keys.filter(k => GEN[k]); if (ks.length > 1) ks = ks.filter(k => k !== prev);
  const w = ks.map(k => { const s = sk[k]; return !s ? 1.4 : 0.35 + (1 - s.s) * 1.6 + (s.due <= now ? 0.8 : 0); }); let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ks.length; i++) if ((x -= w[i]) <= 0) return ks[i]; return ks[ks.length - 1];
}
export const unitKeys = u => u.gens.map(g => u.id + '.' + g.id);
export function makeSet(keys, n, lvs) { const out = []; let prev = null; const used = {}; for (let i = 0; i < n; i++) { let k; for (let t = 0; t < 8; t++) { k = choose(keys, lvs, prev); if ((used[k] || 0) <= Math.floor(i / Math.max(1, keys.length))) break; } used[k] = (used[k] || 0) + 1; out.push({ k, seed: newSeed() }); prev = k; } return out; }

// ---- 模試のかたち ----
const U = (...ids) => ids.flatMap(i => unitKeys(UNIT[i]));
const byGrade = (...g) => UNITS.filter(u => g.includes(u.grade)).map(u => u.id);
const hardOf = (r, set, n, f = () => true) => r.shuffle(HARD.filter(h => h.set === set && f(h))).slice(0, n).sort((a, b) => a.star - b.star).map(h => ({ k: 'hard.' + h.id, seed: 0 }));
const spread = (r, ids, n, lv) => { const o = r.shuffle(ids); return Array.from({ length: n }, (_, i) => { const ks = unitKeys(UNIT[o[i % o.length]]).filter(k => lv.includes(GEN[k].g.lv)); const k = r.pick(ks.length ? ks : unitKeys(UNIT[o[i % o.length]])); return { k, seed: r.int(1, 2e9) }; }); };
export const MOCKS = [
  { id: 'jhs', name: '中学総合', note: '中1〜中3の全単元から。基礎の抜けを見つける', n: 15, min: 35, make: r => [...spread(r, byGrade('中1'), 4, [1, 2]), ...spread(r, byGrade('中2'), 5, [1, 2]), ...spread(r, byGrade('中3'), 6, [1, 2])] },
  { id: 'hs-std', name: '高校入試 標準', note: '計算・小問から関数、図形、確率まで', n: 16, min: 50, make: r => [...spread(r, ['signed', 'exprcalc', 'factor', 'root', 'quadeq', 'simul'], 6, [1, 2]), ...spread(r, ['prop', 'linfn', 'parab'], 3, [2, 3]), ...spread(r, ['prob2', 'boxplot', 'sample'], 2, [1, 2]), ...spread(r, ['parallel', 'similar', 'circle', 'pythag', 'solid'], 5, [2, 3])] },
  { id: 'hs-hard', name: '難関高校', note: '難関校向け演習から6題。証明を含むことがあります', n: 6, min: 50, make: r => hardOf(r, 'hs', 6) },
  { id: 'ia', name: '数学I・A', note: '高1範囲を9単元から広く', n: 12, min: 45, make: r => spread(r, byGrade('数I・A'), 12, [1, 2]) },
  { id: 'iib', name: '数学II・B・C', note: '高2範囲とベクトルから広く', n: 12, min: 50, make: r => spread(r, byGrade('数II・B・C'), 12, [1, 2]) },
  { id: 'iab-adv', name: '高校 発展', note: '数I・A・II・B・Cの発展問題だけ', n: 10, min: 60, make: r => spread(r, byGrade('数I・A', '数II・B・C'), 10, [3, 4]) },
  { id: 'univ', name: '難関大 文系型', note: '数I・A・II・B範囲の難問4題。証明は自己採点', n: 4, min: 80, make: r => { const p = hardOf(r, 'univ', 1, h => h.rubric), us = new Set(p.map(x => HARD_BY_ID[x.k.slice(5)].unit)); const rest = []; for (const h of r.shuffle(HARD.filter(h => h.set === 'univ' && !h.rubric && h.star >= 2))) if (rest.length < 3 && !us.has(h.unit)) { us.add(h.unit); rest.push({ k: 'hard.' + h.id, seed: 0 }); } return [...rest, ...p]; } },
];
export const makeMock = (m, seed) => m.make(rng(seed));
/** 60秒計算ダッシュに使う、答えが1つの軽い問題 */
export const SPRINT = { jhs1: ['中1の計算', ['signed.add', 'signed.mul', 'letters.sub', 'lineq.basic', 'lineq.ratio']], jhs3: ['中3の計算', ['factor.exp', 'factor.fac', 'root.simp', 'root.add', 'quadeq.fac', 'exprcalc.add']], hs1: ['数I・Aの計算', ['h-numexpr.cross', 'h-numexpr.abs', 'h-quadfn.ineq', 'h-count.comb', 'h-trig1.cosl']], hs2: ['数II・Bの計算', ['h-trig2.val', 'h-exp.log', 'h-exp.exp', 'h-diff.der', 'h-int.def', 'h-complex.calc']] };
