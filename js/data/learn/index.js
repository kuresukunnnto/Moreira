// 「はじめから学ぶ」の本文をまとめる。書き方は js/core/lesson.js の先頭にある
import { parseLessons } from '../../core/lesson.js';
import c1 from './c1.js';
import c2 from './c2.js';
import c3a from './c3a.js';
import c3b from './c3b.js';
import ia1 from './ia1.js';
import ia2 from './ia2.js';
import ia3 from './ia3.js';
import ii1 from './ii1.js';
import ii2 from './ii2.js';
import ii3 from './ii3.js';
import bc from './bc.js';
export const FIGS = {}, LEARN = {}, LESSON = {};
for (const part of [c1, c2, c3a, c3b, ia1, ia2, ia3, ii1, ii2, ii3, bc]) for (const [id, [src, figs = {}]] of Object.entries(part)) { LEARN[id] = parseLessons(src, id); FIGS[id] = figs; LEARN[id].forEach(l => LESSON[l.id] = l); }
