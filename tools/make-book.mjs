// 問題集の番号表 js/data/book.js を作る。型を足したり直したりしたら実行する: npm run book
import { writeFileSync } from 'fs'; import { UNITS } from '../js/data/index.js'; import { WAZA } from '../js/data/waza.js'; import { build } from '../js/core/kit.js';
const NEED = { 1: 14, 2: 20, 3: 20, 4: 18 }, out = {}; let n = 0;
const run = (k, g, need) => { const seen = new Set(), L = []; for (let j = 1; j <= 400 && L.length < need; j++) { let p; try { p = build(g, 880000000 + j * 7919); } catch { continue; } const id = p.q + '|' + p.fields.map(f => f.choices ? f.choices[+f.ans] : f.ans).join('|') + '|' + (/図/.test(p.q) ? p.fig.replace(/c[a-z0-9]{6}/g, '') : ''); if (seen.has(id)) continue; seen.add(id); L.push(j); } n += L.length; out[k] = L.every((j, i) => j === i + 1) ? L.length : L; };
for (const u of UNITS) for (const g of u.gens) run(u.id + '.' + g.id, g, NEED[g.lv]);
for (const w of WAZA) if (w.gen) run('w.' + w.id, w.gen, 15);
writeFileSync(new URL('../js/data/book.js', import.meta.url), '// 自動生成(npm run book)。型ごとに使う問題番号。数だけなら1番から順に全部使う\nexport const BOOK = ' + JSON.stringify(out) + ';\n'); console.log(Object.keys(out).length, '型', n, '問');
