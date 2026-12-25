import a from './waza1.js';
import b from './waza2.js';
import c from './waza3.js';
import { VEC_WAZA } from './vec.js';
export const WAZA = [...a, ...b, ...c, ...VEC_WAZA];
export const WAZA_BY_ID = Object.fromEntries(WAZA.map(w => [w.id, w]));
