// 受験計画: いろいろな設定で、前提どおりの計画になるか
import { STAGE, TIERS, LEVELS, make, status, tasks, defaultExam, defaultLearned, parseDay, guessTier, finals, cap, iso } from '../js/core/plan.js'; import { problem } from '../js/core/bank.js'; import { item, BOOKS, pages, TOTAL, bookSeed, bookIdx } from '../js/core/book.js'; import { UNITS } from '../js/data/index.js';
let bad = 0, n = 0; const E = (...a) => { bad++; if (bad < 20) console.log('✗', ...a); }; const nows = [new Date(2026, 11, 26), new Date(2027, 3, 10), new Date(2027, 8, 1)], T0 = Date.now(); let mx = 0;
for (const now of nows) for (const goal of ['hs', 'univ']) for (const stage of goal === 'hs' ? STAGE.slice(0, 3) : STAGE) for (const tier of TIERS[goal]) for (const level of [0, 2, 4]) for (const [wd, hol] of [[30, 60], [90, 180]]) {
  if (n % 1 === 0) { n++; const c = { goal, stage, tier: tier.id, level, exam: defaultExam(goal, stage, tier.id, now), learned: defaultLearned(stage, now), days: [0, 1, 2, 3, 4, 5, 6], wd, hol, pace: STAGE.indexOf(stage) < (goal === 'hs' ? 2 : 5) ? 'school' : 'free' }; const t = Date.now(), P = make(c, now), s = status(P, now); mx = Math.max(mx, Date.now() - t); const id = [iso(now), stage, tier.name, level, wd].join(' ');
    if (parseDay(c.exam) <= now) E(id, '受験日', c.exam); if (new Set(s.all.map(x => x.id)).size !== s.all.length) E(id, 'id重複');
    if (!s.all.length) E(id, '課題なし'); if (s.all.some(x => !(x.min > 0) || !x.u)) E(id, '時間');
    const put = s.days.flatMap(d => d.items); if (new Set(put).size !== put.length) E(id, '二重の割り当て'); if (!P.over && put.length !== s.all.length) E(id, '入り切らない', put.length, s.all.length); if (!P.over && P.cfg.q > .12 && s.slack < -7) E(id, '遅れ', s.slack);
    for (const d of s.days) { const m = d.items.reduce((a, i) => a + s.by[i].min, 0); if (d.items.length > 1 && m > d.full * 1.0 + 1) E(id, d.d, '詰めすぎ', m, d.full); }
    P.done = Object.fromEntries(put.slice(0, 10).map(i => [i, 1])); const s2 = status(P, now); if (s2.rest.length !== s.rest.length - Math.min(10, put.length)) E(id, '消し込み'); if (!finals(P.cfg).length) E(id, '仕上げなし'); }
}
for (const b of BOOKS) for (const u of UNITS) { const L = pages(b, u.id); const x = L[L.length >> 1]; if (x) { const p = problem(item(x)); if (!p.q || bookIdx(bookSeed(x.j)) !== x.j) E('問題集', b.name, u.id); } }
const G = [['hs', '横浜翠嵐高校', 'h3'], ['hs', '柏陽', 'h2'], ['univ', '東京大学', 'u4'], ['univ', '東京都立大学', 'u2'], ['univ', '早稲田大学', 'u3'], ['univ', '日本大学', 'u1'], ['univ', '中央大学', 'u2'], ['univ', 'どこか大学', null], ['univ', '東京理科大学', 'u2']]; for (const [g, s, t] of G) if (guessTier(g, s) !== t) E('学校名', s, guessTier(g, s));
console.log(`受験計画 ${n}通り(最長 ${mx}ms)・問題集 ${TOTAL}問 → ${bad ? bad + '件の問題' : 'すべて合格'}`); process.exitCode = bad ? 1 : 0;
