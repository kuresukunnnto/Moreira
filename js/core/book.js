// 問題集(番号つきの決まった問題)。1つの型につき、数字のちがう問題を番号順に4冊へ振り分ける
import { UNITS, UNIT, GEN, HARD } from './bank.js';
import { BOOK } from '../data/book.js';
const BASE = 880000000;
export const bookSeed = j => BASE + j * 7919;
export const bookIdx = s => { const j = (s - BASE) / 7919; return s >= BASE && Number.isInteger(j) ? j : 0; };
/** 型 k で使える番号の一覧(同じ問題が出ないように選んだもの) */
export const idxs = k => { const b = BOOK[k]; return !b ? [] : typeof b === 'number' ? Array.from({ length: b }, (_, i) => i + 1) : b; };
export const BOOKS = [
  { id: 1, name: '基礎', mark: '白', note: '教科書の例題から。計算と定義を確実に', cut: { 1: [0, 10], 2: [0, 4] } },
  { id: 2, name: '標準', mark: '黄', note: '入試の土台。どの型も迷わず手が動くまで', cut: { 1: [10, 14], 2: [4, 14], 3: [0, 3] } },
  { id: 3, name: '応用', mark: '青', note: '差がつく問題。方針を自分で立てる', cut: { 2: [14, 20], 3: [3, 13], 4: [0, 4] } },
  { id: 4, name: '最難関', mark: '赤', note: '発展と難関の型に、難関校向け演習を加えた仕上げ', cut: { 3: [13, 20], 4: [4, 18] }, hard: true },
];
/** 1冊の1単元分 [{k, j}] を、型を混ぜた順番で返す */
export function pages(b, uid) {
  const L = UNIT[uid].gens.filter(g => b.cut[g.lv]).map(g => { const k = uid + '.' + g.id, [x, y] = b.cut[g.lv]; return idxs(k).slice(x, y).map(j => ({ k, j, lv: g.lv })); });
  const out = [], m = Math.max(0, ...L.map(x => x.length)); L.sort((x, y) => (x[0]?.lv || 0) - (y[0]?.lv || 0)); for (let i = 0; i < m; i++) L.forEach(x => { if (x[i]) out.push(x[i]); }); return out;
}
export const hardOf = uid => HARD.filter(h => h.unit === uid);
export const item = p => ({ k: p.k, seed: bookSeed(p.j) });
export const bookCount = b => UNITS.reduce((a, u) => a + pages(b, u.id).length, 0) + (b.hard ? HARD.length : 0);
export const TOTAL = Object.keys(GEN).reduce((a, k) => a + idxs(k).length, 0) + HARD.length;
