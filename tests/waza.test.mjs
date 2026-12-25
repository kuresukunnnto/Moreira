// 奥の手の専用問題と解説文を検査する
import { WAZA } from '../js/data/waza.js'; import { UNITS } from '../js/data/index.js'; import { build } from '../js/core/kit.js'; import { grade } from '../js/core/expr.js'; import { checkText } from './text.mjs';
const N = +(process.argv[2] || 150), only = process.argv[3]; let bad = 0, total = 0; const seen = new Set(), keys = new Set(UNITS.flatMap(u => u.gens.map(g => u.id + '.' + g.id))), units = new Set(UNITS.map(u => u.id));
const E = (id, w, p) => { bad++; const k = id + w.slice(0, 4); if (seen.has(k)) return; seen.add(k); console.log('✗', id, w, p ? '\n   Q: ' + p.q.replace(/\n/g, ' ') + '\n   A: ' + p.fields.map(f => f.label + f.ans).join(' | ') + '\n   S: ' + p.sol.join(' / ') : ''); };
const ids = new Set();
for (const w of WAZA) {
  if (only && w.id !== only) continue; if (ids.has(w.id)) E(w.id, '重複'); ids.add(w.id); if (!units.has(w.unit)) E(w.id, '単元 ' + w.unit);
  for (const s of [w.name, w.cue, w.claim, ...w.why, w.note, w.slow]) { const e = checkText(s); if (e) E(w.id, '解説 ' + e); } if (/NaN/.test(w.fig)) E(w.id, '図');
  if (!w.gen) { if (!keys.has(w.drill)) E(w.id, '練習なし ' + w.drill); continue; }
  const qs = new Set(); for (let k = 0; k < N; k++) { total++; let p; try { p = build(w.gen, k * 7919 + 13); } catch (e) { E(w.id, '生成 ' + e.message + (e.stack.split('\n')[1] || '')); continue; } qs.add(p.q + p.fig.replace(/c[a-z0-9]{6}/g, '')); if (p.chk !== true) E(w.id, '検算 ' + p.chk, p); for (const f of p.fields) { const g = grade(f.ans, f); if (g.r !== 'ok') E(w.id, '採点 ' + JSON.stringify(g), p); } for (const s of [p.q, p.hint, ...p.sol]) { const e = checkText(s); if (e) E(w.id, e, p); } if (/NaN/.test(p.fig)) E(w.id, '図こわれ', p); }
  if (qs.size < 6) console.log('△ 種類が少ない', w.id, qs.size);
}
console.log(`奥の手 ${WAZA.length}個(専用問題 ${WAZA.filter(w => w.gen).length}種類) / ${total}問 → ${bad ? bad + '件の問題' : 'すべて合格'}`); process.exitCode = bad ? 1 : 0;
// 例題の指針がすべての問題についているか
{ const { GUIDE } = await import('../js/data/guide.js'); let n = 0, ng = 0; for (const u of UNITS) for (const g of u.gens) { const x = GUIDE[u.id]?.[g.id]; if (!x) { ng++; console.log('✗ 指針なし', u.id, g.id); continue; } n++; for (const s of x) { const e = checkText(s); if (e) { ng++; console.log('✗ 指針', u.id, g.id, e); } } } for (const u in GUIDE) for (const k in GUIDE[u]) if (!keys.has(u + '.' + k)) { ng++; console.log('✗ 余分な指針', u, k); } console.log(`指針 ${n}件 → ${ng ? ng + '件の問題' : 'すべて合格'}`); if (ng) process.exitCode = 1; }
