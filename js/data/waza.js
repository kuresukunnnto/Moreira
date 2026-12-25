import a from './waza1.js';
import b from './waza2.js';
import c from './waza3.js';
export const WAZA = [...a, ...b, ...c];
export const WAZA_BY_ID = Object.fromEntries(WAZA.map(w => [w.id, w]));
