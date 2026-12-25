// 弱点分析。まちがえ方の記録と定着度から、次に解くべき型を選ぶ(画面には依存しない)
import { GEN, UNIT, unitKeys } from './bank.js';
import { state } from './store.js';
const DAY = 864e5;
export const CAUSE = {
  calc: ['計算・符号のミス', '途中式を1行ずつ書き、最後に答えを元の式へ代入して確かめましょう。急いで暗算した所に多く出ます。'],
  plan: ['方針が立たない', '問題を見て30秒、「何がわかれば答えが出るか」を逆から考える練習を。例題の指針だけを読む日をつくるのも効きます。'],
  know: ['公式・定理を忘れた', '公式カードを1日10枚。使った公式の名前を、答案の横に書くと残りやすくなります。'],
  read: ['問題の読みちがい', '求めるものに下線、条件に番号を。答えを書く前に、もう一度だけ問題文の最後の1行を読みましょう。'],
  miss: ['場合分け・条件の見落とし', '「負の数は?」「0のときは?」「範囲は?」の3つを、答えを出したあとに毎回確かめましょう。'],
};
/** 答え方から、つまずきの種類を推しはかる。本人が選び直せる */
export const guess = r => r.right && r.tries ? 'calc' : (r.inputs || []).some(v => v !== '' && v != null) ? (r.tries >= 2 || r.hints ? 'plan' : 'calc') : r.hints ? 'know' : 'plan';
const w = (t, now) => Math.pow(.5, (now - t) / (21 * DAY)); // 3週間で重みが半分
/** 型ごとの弱さ 0〜。解いたことのない型は対象にしない */
export function ranking(now = Date.now()) {
  const S = state(), m = {}; for (const x of S.miss || []) if (GEN[x.k]) m[x.k] = (m[x.k] || 0) + w(x.t, now);
  return Object.entries(S.skills).filter(([k, v]) => GEN[k] && v.n).map(([k, v]) => ({ k, u: GEN[k].u, g: GEN[k].g, s: v.s, n: v.n, v: (1 - v.s) + Math.min(1, (m[k] || 0) * .3) })).filter(x => x.v >= .4).sort((a, b) => b.v - a.v);
}
/** つまずきの種類ごとの割合 [{c, n, p}] */
export function causes(now = Date.now()) { const c = {}; let t = 0; for (const x of state().miss || []) { const v = w(x.t, now); if (!CAUSE[x.c]) continue; c[x.c] = (c[x.c] || 0) + v; t += v; } return Object.entries(c).map(([k, v]) => ({ c: k, p: v / t })).sort((a, b) => b.p - a.p); }
/** 弱い単元と、その手前でつまずいている単元(もと) */
export function units(now = Date.now()) {
  const by = {}; for (const x of ranking(now)) (by[x.u.id] ||= { u: x.u, v: 0, L: [] }).L.push(x), by[x.u.id].v += x.v;
  const low = id => { const S = state().skills, k = unitKeys(UNIT[id]).filter(k => GEN[k].g.lv <= 2), d = k.filter(x => S[x]); return d.length ? d.reduce((a, x) => a + S[x].s, 0) / d.length : null; };
  return Object.values(by).sort((a, b) => b.v - a.v).map(x => ({ ...x, root: x.u.pre.map(p => ({ p, s: low(p) })).filter(z => z.s !== null && z.s < .6).sort((a, b) => a.s - b.s)[0]?.p || null }));
}
/** 弱点つぶしの問題。弱い型を2問ずつ、手前の単元の基本を1問はさむ */
export function drill(n = 8, now = Date.now()) {
  const R = ranking(now), out = []; if (!R.length) return out; const used = {}, root = units(now).find(x => x.root)?.root;
  if (root) { const S = state().skills, k = unitKeys(UNIT[root]).filter(k => GEN[k].g.lv === 1).sort((a, b) => (S[a]?.s ?? .5) - (S[b]?.s ?? .5))[0]; if (k) out.push(k); }
  for (let r = 0; r < 2; r++) for (const x of R) { if (out.length >= n) break; if ((used[x.u.id] || 0) >= 4) continue; used[x.u.id] = (used[x.u.id] || 0) + 1; out.push(x.k); } return out;
}
/** 計画に入れる「きょうの弱点」。直近のまちがいが少ないうちは出さない */
export const ready = () => (state().miss || []).length >= 3 && ranking().length > 0;
