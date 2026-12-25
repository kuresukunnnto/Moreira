// 全問題を多数の種で生成し、解答の自己採点・独立検算・数式の描画を確かめる
import { UNITS } from '../js/data/index.js';
import { build } from '../js/core/kit.js';
import { grade } from '../js/core/expr.js';
import { checkText } from './text.mjs';
const N = +(process.argv[2] || 120), only = process.argv[3]; let bad = 0, total = 0, nochk = []; const seenBad = new Set();
const fail = (id, seed, why, p) => { bad++; if (seenBad.has(id + why.slice(0, 3))) return; seenBad.add(id + why.slice(0, 3)); console.log(`✗ ${id} seed=${seed}: ${why}\n   Q: ${String(p?.q || '').replace(/\n/g, ' ')}\n   A: ${JSON.stringify(p?.fields)}\n   S: ${(p?.sol || []).join(' / ')}`); };
const ids = new Set();
for (const u of UNITS) for (const s of [...u.pts.flat(), ...u.fm.map(f => '$' + f[1] + '$'), ...u.ng]) { const e = checkText(s); if (e) { bad++; console.log('✗ 解説', u.id, e); } }
for (const u of UNITS) { if (ids.has(u.id)) console.log('重複', u.id); ids.add(u.id); for (const g of u.gens) {
  const id = u.id + '.' + g.id; if (ids.has(id)) { bad++; console.log('重複', id); } ids.add(id);
  if (only && !id.startsWith(only)) continue;
  const qs = new Set(); let nc = 0;
  for (let k = 0; k < N; k++) {
    const seed = k * 7919 + 13; let p; total++;
    try { p = build(g, seed); } catch (e) { fail(id, seed, '生成エラー ' + e.message + (e.stack.split('\n')[1] || '')); continue; }
    qs.add(p.q + p.fields[0].ans);
    if (p.chk === false) fail(id, seed, '検算が合いません', p); else if (p.chk === undefined && p.fields[0].type !== 'choice') nc++;
    for (const f of p.fields) { const r = grade(f.ans, f); if (r.r !== 'ok') fail(id, seed, '模範解答が正解にならない ' + JSON.stringify(r), p); if (f.choices) { if (f.choices.length < 2 || new Set(f.choices).size !== f.choices.length) fail(id, seed, '選択肢', p); for (const c of f.choices) { const e = checkText(c); if (e) fail(id, seed, e, p); } } }
    for (const s of [p.q, p.hint, ...p.sol]) { const e = checkText(s); if (e) fail(id, seed, e, p); }
    if (/NaN|undefined/.test(p.fig)) fail(id, seed, '図が壊れています', p);
    if (!p.sol.length) fail(id, seed, '解説なし', p);
  }
  if (nc) nochk.push(id); if (qs.size < 4) console.log('△ 種類が少ない', id, qs.size);
} }
if (nochk.length) console.log('検算なし:', nochk.join(' '));
console.log(`${UNITS.length}単元 / ${[...ids].filter(x => x.includes('.')).length}種類の問題 / ${total}問を検査 → ${bad ? bad + '件の問題' : 'すべて合格'}`);
process.exitCode = bad ? 1 : 0;
