import j1 from './j1.js';
import j2 from './j2.js';
import j3 from './j3.js';
import h1a from './h1a.js';
import h2b from './h2b.js';
import { VEC } from './vec.js';
import { PLUS } from './plus.js';
export const UNITS = [...j1, ...j2, ...j3, ...h1a, ...h2b, ...VEC];
const by = Object.fromEntries(UNITS.map(u => [u.id, u]));
for (const [u, id, name, lv, , , f] of PLUS) { if (by[u].gens.some(g => g.id === id)) throw new Error('重複 ' + u + '.' + id); by[u].gens.push({ id, name, lv, f }); }
