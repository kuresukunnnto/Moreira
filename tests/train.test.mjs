// 証明・記述の練習と弱点分析の検査
import { PROOF, KIND } from '../js/data/proof.js'; import { UNIT, GEN } from '../js/core/bank.js'; import * as store from '../js/core/store.js'; import * as WK from '../js/core/weak.js'; import { checkText } from './text.mjs';
let bad = 0; const E = (...a) => { bad++; console.log('✗', ...a); };
for (const p of PROOF) {
  if (!UNIT[p.unit] || !KIND[p.kind] || (p.set === 'jhs') !== UNIT[p.unit].grade.startsWith('中')) E(p.id, '単元・種類'); const all = [p.title, p.q, p.note, ...(p.body || []).map(t => t.replace(/\{\d\}/g, '□').replace(/\$\s*\(\s*□\s*\)\s*\$/g, '')), ...(p.lines || []), ...(p.extra || []), ...(p.why || []), ...(p.opts || []).flat(), ...(p.better ? [p.better] : [])];
  for (const t of all) { const e = checkText(t); if (e) E(p.id, e); }
  if (p.kind === 'fill') { const n = [...p.body.join('').matchAll(/\{(\d)\}/g)].map(m => +m[1]); if (n.join() !== p.opts.map((_, i) => i).join()) E(p.id, '穴の番号', n); if (p.opts.some(o => o.length !== 3 || new Set(o).size !== 3)) E(p.id, '選択肢'); if (p.body.some(t => t.split(/\{\d\}/).some(s => (s.match(/\$/g) || []).length % 2))) E(p.id, '穴が数式の中にあります'); }
  if (p.kind === 'fix' && (!p.lines[p.bad] || p.why.length !== 3)) E(p.id, '添削');
}
if (new Set(PROOF.map(p => p.id)).size !== PROOF.length) E('id重複');
// 弱点: まちがえた型が先に出て、正解が続くと消える
if (WK.drill().length) E('記録なしで弱点が出る');
const a = 'factor.exp', b = 'root.simp', now = Date.now(); for (let i = 0; i < 3; i++) { store.record(a, 0, { seed: i }); store.miss(a, 'calc', 'a' + i); } store.record(b, 1, { seed: 9 }); store.record(b, 1, { seed: 10 }); store.record(b, 1, { seed: 11 });
if (WK.ranking()[0].k !== a || WK.ranking().some(x => x.k === b)) E('順位', WK.ranking().map(x => x.k)); if (WK.causes()[0].c !== 'calc') E('原因'); if (!WK.ready() || !WK.drill(8).every(k => GEN[k])) E('問題選び'); store.miss(a, 'read', 'a2'); if (store.state().miss.length !== 3) E('選び直しが二重'); if (Math.abs(WK.causes().reduce((s, x) => s + x.p, 0) - 1) > 1e-9) E('割合');
for (let i = 0; i < 6; i++) store.record(a, 1, { seed: 20 + i }); if (WK.ranking(now + 90 * 864e5).some(x => x.k === a)) E('正解しても消えない');
const U = WK.guess({ right: true, tries: 1 }), V = WK.guess({ inputs: [''], tries: 0, hints: 0 }); if (U !== 'calc' || V !== 'plan') E('推定');
console.log(`証明・記述 ${PROOF.length}題と弱点分析 → ${bad ? bad + '件の問題' : 'すべて合格'}`); process.exitCode = bad ? 1 : 0;
