// 総点検(2026-12)で直したまちがいが、もどってこないかを確かめる
import { UNITS } from '../js/data/index.js'; import { HARD } from '../js/data/hard.js'; import { build, gcd } from '../js/core/kit.js';
let bad = 0, n = 0; const ng = (...a) => { bad++; console.log('✗', ...a); };
const gen = id => { const [u, g] = id.split('.'); return UNITS.find(x => x.id === u).gens.find(x => x.id === g); };
const each = (id, f) => { let hit = 0; for (let i = 1; i <= 400; i++) { let p; try { p = build(gen(id), i * 7919); } catch { continue; } n++; if (f(p, p.sol.join('\n')) !== undefined) hit++; } if (!hit) ng(id, '調べる問題が1つも出なかった'); };
const nums = s => (s.match(/-?\d+/g) || []).map(Number);
each('factor.use', p => { const m = p.q.match(/x\+y=(-?\d+),\\ xy=(-?\d+)/); if (!m) return; if (m[1] ** 2 < 4 * m[2]) ng('x, y が実数にならない', p.q); return 1; });
each('circle.ins', p => { const m = p.q.match(/OAC=(\d+).*OBC=(\d+)/); if (!m) return; if (+m[1] + +m[2] >= 90) ng('∠AOBが180°以上', p.q); return 1; });
each('linfn.eq', p => { const m = p.q.match(/直線 \$y=(.+?)\$ に平行/); if (!m) return; const tidy = s => String(s).replace(/[*\s]/g, ''); if (tidy(m[1]) === tidy(p.fields[0].ans)) ng('平行でなく同じ直線', p.q); return 1; });
each('h-numexpr.fac2', p => { for (const f of String(p.fields[0].ans).match(/\([^)]*\)/g)) { const c = f.replace(/([+(-])([xy])/g, '$11$2').match(/\d+/g).map(Number); if (c.reduce(gcd) !== 1) ng('まだくくれる因数', f); } return 1; });
each('h-complex.cubic', (p, s) => { const L = s.split('\n').pop().replace(/^\$x=|\$$/g, '').split(',\\ '); if (new Set(L).size !== L.length) ng('同じ解が2回', s); return 1; });
each('h-seq.mix', (p, s) => { if (/T/.test(s) && !/\(1\\cdot/.test(p.q)) ng('かっこがないのに T', p.q); return 1; });
each('h-set.elem', (p, s) => { for (const m of s.matchAll(/\\\{([^}]*)\\\}/g)) { const L = nums(m[1]); if (new Set(L).size !== L.length) ng('集合に同じ要素', m[0]); } return 1; });
each('h-coord.mid', p => { const c = p.q.match(/=(\d+)\$ 上を.*A\$\((-?\d+),/), q = p.q.match(/A\$\((-?\d+),\\ (-?\d+)\)/); if (c ? +c[1] === c[2] ** 2 : q[1] ** 2 === +q[2]) ng('定点が曲線の上', p.q); return 1; });
for (const h of HARD) if (/大小2つのさいころ/.test(h.q) && /大きい方の目/.test(h.q)) ng('さいころの大小があいまい', h.id);
each('prob2.move', p => { if (/大きい方の目/.test(p.q)) ng('さいころの大小があいまい', p.q); return 1; });
console.log(`総点検の再発防止 ${n}問 → ${bad ? bad + '件の問題' : 'すべて合格'}`); process.exitCode = bad ? 1 : 0;
