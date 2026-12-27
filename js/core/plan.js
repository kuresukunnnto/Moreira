// 受験計画。設定から課題の列を作り、受験日までの日に割り当てる(画面には依存しない)
import { UNITS, UNIT, GRADES, EX, WAZA, HARD, MOCKS } from './bank.js';
import { BOOKS, pages } from './book.js';
import { DEPT, YEAR } from '../data/univ.js';
import { NIJI, NMOCKS } from '../data/niji.js';
import { KMOCKS } from '../data/kyotsu.js';
const DAY = 864e5;
export const STAGE = ['中1', '中2', '中3', '高1', '高2', '高3', '既卒'];
export const LEVELS = [['基礎から', '教科書の例題で止まることがある'], ['教科書レベル', '例題はわかるが、入試問題は手が出ない'], ['標準レベル', '標準的な問題集なら、だいたい解ける'], ['応用レベル', '模試で得意科目。初見の問題も方針が立つ'], ['難関レベル', '難関校の過去問が半分くらい解ける']];
export const TIERS = {
  hs: [{ id: 'h1', name: '標準校', top: 2 }, { id: 'h2', name: '上位校', top: 3 }, { id: 'h3', name: '最難関校', top: 4 }],
  univ: [{ id: 'u0', name: '共通テスト中心', top: 2 }, { id: 'u1', name: '標準大', top: 2 }, { id: 'u2', name: '上位大', top: 3 }, { id: 'u3', name: '難関大', top: 4 }, { id: 'u4', name: '最難関大', top: 4 }],
};
// 学校名からの目安。はっきりした名前だけを拾い、わからなければ本人に選んでもらう
const NAMES = {
  h3: '横浜翠嵐,湘南高,日比谷,都立西,国立高,開成,灘高,筑波大附,筑駒,学芸大附,渋谷教育,渋幕,慶應義塾高,慶應女子,早稲田実業,早大学院,早大本庄,早稲田本庄,北野高,旭丘,浦和高,県立浦和,千葉高,県立千葉,東海高,西大和,ラサール,ラ・サール,久留米大附設',
  h2: '柏陽,厚木高,川和,横浜緑ケ丘,横浜緑ヶ丘,多摩高,サイエンスフロンティア,小田原高,平塚江南,横須賀高,希望ケ丘,希望ヶ丘,光陵,横浜平沼,相模原高,茅ケ崎北陵,茅ヶ崎北陵,大和高,戸山,青山高,新宿高,立川高,八王子東,三田高',
  u4: '東京大,東大,京都大,京大', u3: '一橋,東京科学大,東京工業大,東工大,大阪大,阪大,名古屋大,名大,東北大,九州大,九大,北海道大,北大,神戸大,早稲田,慶應,慶応',
  u2: '横浜国立,横国,千葉大,筑波大,お茶の水女子大,東京都立大,都立大,横浜市立大,大阪公立,広島大,岡山大,金沢大,上智,東京理科,明治大,青山学院,立教,中央大,法政,学習院大,関西大,関西学院,関学,同志社,立命館,東京外国語,学芸大',
  u1: '日本大,東洋大,駒澤,駒沢大,専修,神奈川大,東海大,成蹊,成城,明治学院,國學院,武蔵大,獨協,京都産業,近畿大,甲南,龍谷,福岡大,愛知大,南山,芝浦工',
};
export function guessTier(goal, name) { const s = String(name || '').replace(/\s/g, ''); if (s.length < 2) return null; let b = null; for (const [id, l] of Object.entries(NAMES)) if ((id[0] === 'h') === (goal === 'hs')) for (const n of l.split(',')) if (s.includes(n) && (!b || n.length > b.n)) b = { id, n: n.length }; return b && b.id; }
const mid = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const schoolYear = d => d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
/** 学年から、受験日の目安を出す(本人が直す前提) */
export function defaultExam(goal, stage, tier, now = new Date()) {
  const g = STAGE.indexOf(stage), last = goal === 'hs' ? 2 : 5, y = schoolYear(now) + Math.max(0, last - g) + 1, md = goal === 'hs' ? [1, 14] : tier === 'u0' ? [0, 16] : tier === 'u2' || tier === 'u1' ? [1, 10] : [1, 25]; let d = new Date(y, ...md);
  if (d - now < 7 * DAY) d = new Date(y + 1, ...md); return iso(d);
}
/** その学年なら習い終わっていそうな単元 */
export function defaultLearned(stage, now = new Date()) {
  const g = STAGE.indexOf(stage), m = (now.getMonth() + 9) % 12 / 11; // 4月=0, 3月=1
  return UNITS.filter(u => { const s = GRADES.indexOf(u.grade); if (s < g) return true; if (s > g) return false; const L = UNITS.filter(x => x.grade === u.grade); return L.indexOf(u) < Math.floor(L.length * m); }).map(u => u.id);
}
/** 共通テストの1日目。1月13日より後(13日をふくむ)の最初の土曜日 */
export const ctDate = y => { const d = new Date(y, 0, 13); d.setDate(13 + (6 - d.getDay() + 7) % 7); return iso(d); };
/** その計画の共通テストの日。Astrolabe で決めた日(ctd)が本番と同じ年なら、それを使う */
export const ctOf = c => { const y = parseDay(c.exam).getFullYear(); return c.ctd && +c.ctd.slice(0, 4) === y ? c.ctd : ctDate(y); };
export const targets = c => c.goal === 'univ' ? (c.tg || []).map(i => DEPT[i]).filter(Boolean) : [];
/** 志望先の試験日。YEAR 年度以外は、その日付から見積もった目安 */
export const targetDate = (t, y) => { if (!t.date) return null; const [m, d] = t.date.split('-').map(Number); return iso(new Date(y, m - 1, d)); };
/** 志望先をえらんだときの受験日。過ぎていたら翌年にする */
export function examOf(t, stage, now = new Date()) { const y = schoolYear(now) + Math.max(0, 5 - STAGE.indexOf(stage)) + 1, f = Y => targetDate(t, Y) || defaultExam('univ', stage, 'u2', now); const d = f(y); return parseDay(d) - now < 3 * DAY ? f(y + 1) : d; }
/** 志望先から決まる条件。確かめられていない項目があれば、広い方に合わせる。c.ctu は、志望先を一覧から選んでいなくても共通テストを受ける印 */
export function need(c) {
  const T = targets(c); if (!T.length) return { T, ct: !!c.ctu, three: false, light: [], ia: false, res: 0 };
  const ct = T.some(t => t.ct), three = T.some(t => t.scope === '3'), light = []; if (!ct && T.every(t => t.x.includes('s'))) light.push('h-stat'); if (!ct && T.every(t => ['B', 'A'].includes(t.scope))) light.push('h-vec', 'h-vecs'); if (T.every(t => t.x.includes('i') || t.scope === 'ct')) light.push('h-integer');
  return { T, ct, three, light, ia: !ct && T.every(t => t.scope === 'A'), res: c.res === false || STAGE.indexOf(c.stage) < 4 ? 0 : three ? .3 : 0 };
}
/** 共通テストと志望校の試験日を、早い順に */
export function exams(c) {
  const N = need(c), y = parseDay(c.exam).getFullYear(), L = N.T.map((t, i) => ({ d: i ? targetDate(t, y) : c.exam, t, main: !i, name: t.full })).filter(x => x.d); if (N.ct) L.push({ d: ctOf(c), ct: true, name: '大学入学共通テスト' });
  L.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); for (const x of L) x.hit = L.some(z => z !== x && z.d === x.d); return { list: L, est: y !== YEAR };
}
const KEY_JHS = ['factor', 'root', 'quadeq', 'simul', 'linfn', 'parab', 'similar', 'circle', 'pythag', 'prob2'];
export const scope = c => UNITS.filter(u => { const j = u.grade.startsWith('中'); if (c.goal === 'hs') return j; if (!j) return !(c.tg?.length && u.grade === '数II・B・C' && need(c).ia); return STAGE.indexOf(c.stage) < 3 || (c.level <= 1 && KEY_JHS.includes(u.id)); });
const SPD = [1.45, 1.2, 1, .85, .75], MIN = [0, 2, 4, 7, 12], MINJ = [0, 1.5, 3, 5.5, 9], EXM = [0, 3, 5, 7, 10];
export const PHASE = ['', '基礎を固める', '標準を仕上げる', '応用力をつける', '難関に挑む', '仕上げ・過去問'];
/** 1回分の長さ T 分をめやすに区切る */
const chunk = (a, T, w) => { const o = []; let c = [], m = 0; for (const x of a) { const y = w(x); if (c.length && m + y > T * 1.05) { o.push(c); c = []; m = 0; } c.push(x); m += y; } if (c.length) o.push(c); if (o.length > 1 && m < T * .3) { const l = o.pop(); if (o[o.length - 1].reduce((q, x) => q + w(x), 0) + m <= T * 1.2) o[o.length - 1].push(...l); else o.push(l); } return o; };
/**
 * 課題の列。q は問題量の割合(0〜1)。
 * {id, type:'read'|'ex'|'book'|'waza'|'hard'|'niji'|'mock'|'past', ph, u, min, ...}
 */
export function tasks(c, q = 1) {
  const top = (TIERS[c.goal].find(t => t.id === c.tier) || TIERS[c.goal][0]).top, learned = new Set(c.learned), sp = SPD[c.level] || 1, out = [], B = Math.max(10, Math.min(40, .8 * Math.min(...[c.wd, c.hol].filter(x => x > 0), 60))), add = t => out.push({ ...t, min: Math.max(5, Math.round(t.min)) });
  const LT = need(c).light, U = scope(c), sideJ = u => c.goal === 'univ' && u.grade.startsWith('中');
  for (const u of U) {
    const known = learned.has(u.id), k = u.id, m = u.grade.startsWith('中') ? MINJ : MIN, P = known ? .55 : 1;
    if (!known) add({ id: 'r:' + k, type: 'read', ph: 1, u: k, min: Math.min(B, 15 * sp) });
    if (!known || c.level <= 2) chunk(EX.filter(e => e.u === u && e.g.lv <= (known && c.level === 2 ? 1 : 2)), B, e => EXM[e.g.lv] * sp * P).forEach((L, i) => add({ id: `x1:${k}:${i}`, type: 'ex', ph: 1, u: k, keys: L.map(e => e.k), min: L.reduce((a, e) => a + EXM[e.g.lv], 0) * sp * P }));
    const book = (b, ph, w) => { const all = pages(b, k), n = Math.ceil(all.length * Math.min(1, w)); if (n > 0) chunk(all.slice(0, n), B, x => m[x.lv] * sp).forEach((L, i) => add({ id: `b${b.id}:${k}:${i}`, type: 'book', ph, u: k, b: b.id, items: L, min: L.reduce((a, x) => a + m[x.lv], 0) * sp })); };
    if (!known || c.level <= 1) book(BOOKS[0], 1, q * (known ? .6 : 1));
    if (LT.includes(k)) continue; // 志望校の範囲に入っていない単元は基礎だけ
    if (sideJ(u) && top < 9) { book(BOOKS[1], 2, q * .4); continue; }
    if (c.level <= 3 || !known) book(BOOKS[1], 2, q * (c.level === 3 && known ? .5 : 1));
    const w = WAZA.filter(x => x.unit === k); if (w.length) chunk(w, B, () => 5 * sp).forEach((x, i) => add({ id: `w:${k}:${i}`, type: 'waza', ph: 2, u: k, ids: x.map(y => y.id), min: 5 * x.length * sp }));
    if (top >= 3) { const L = EX.filter(e => e.u === u && e.g.lv >= 3 && (top >= 4 || e.g.lv === 3)); if (L.length) chunk(L, B, e => EXM[e.g.lv] * sp).forEach((x, i) => add({ id: `x3:${k}:${i}`, type: 'ex', ph: 3, u: k, keys: x.map(e => e.k), min: x.reduce((a, e) => a + EXM[e.g.lv], 0) * sp })); book(BOOKS[2], 3, q); }
    if (top >= 4) { book(BOOKS[3], 4, q); }
    // 二次型の大問。c.nj は、大問ができたあとに作った計画の印(前からある計画の量は変えない)
    if (c.nj && top >= 4) for (const p of NIJI.filter(p => p.unit === k)) add({ id: 'n:' + p.id, type: 'niji', ph: 4, u: k, ids: [p.id], min: p.min * 1.5 });
    const H = HARD.filter(h => h.unit === k && (top >= 4 || (top === 3 && h.star === 1))); chunk(H, B, h => h.min * 1.6).forEach((x, i) => add({ id: `h:${k}:${i}`, type: 'hard', ph: top >= 4 ? 4 : 3, u: k, ids: x.map(h => h.id), min: x.reduce((a, h) => a + h.min * 1.6, 0) }));
  }
  return out.sort((a, b) => a.ph - b.ph); // 同じ段階の中では単元の順番のまま
}
/** その日に使える分数 */
export const cap = (c, d) => { const w = d.getDay(); return c.days.includes(w) ? (w === 0 || w === 6 ? c.hol : c.wd) : 0; };
/** 学校の進度に合わせるとき、その単元を始めてよい日 */
function openDay(c, u, now, fin) {
  if (c.pace !== 'school' || c.learned.includes(u.id)) return 0; const g = GRADES.indexOf(u.grade), s = STAGE.indexOf(c.stage); if (g < s) return 0;
  const L = UNITS.filter(x => x.grade === u.grade), i = L.indexOf(u), y = schoolYear(now) + (g - s); return Math.min(+new Date(y, 3 + Math.floor(i / L.length * 10), 8), fin - 28 * DAY);
}
export const finalStart = (c, from) => { const e = +parseDay(c.exam), len = e - from; let s = e - Math.min(70 * DAY, len * .22); if (len > 150 * DAY && need(c).ct) s = Math.min(s, parseDay(ctOf(c)) - 28 * DAY); return new Date(Math.max(+from, s)); };
/** 課題を日に割り当てる。復習に2割を残す */
export function pack(c, list, from, now0 = from) {
  const fin = +finalStart(c, mid(parseDay(c.start || iso(from)))), end = +parseDay(c.exam), days = [], rest = list.map(t => ({ ...t, left: t.min, nb: openDay(c, UNIT[t.u], now0, fin) })); let i0 = 0; const R = 1 - need(c).res;
  for (let t = +mid(from); t < end; t = +new Date(new Date(t).getFullYear(), new Date(t).getMonth(), new Date(t).getDate() + 1)) {
    const d = new Date(t), full = cap(c, d); if (!full) continue; const F = t >= fin, day = { d: iso(d), full, items: [], final: F }; let room = full * (F ? .45 : .8) * R;
    while (i0 < rest.length && rest[i0].left <= 0) i0++;
    for (let i = i0; i < rest.length && room > 4; i++) { const x = rest[i]; if (x.left <= 0 || x.nb > t) continue; if (x.min > room && day.items.length) continue; day.items.push(x.id); room -= x.left; x.left = 0; }
    days.push(day);
  }
  return { days, left: rest.filter(x => x.left > 0) };
}
const sum = l => l.reduce((a, t) => a + t.min, 0);
/** 問題量 q を、受験日の仕上げ期間までに終わるように決める */
export function fit(c, now = new Date()) {
  const ok = q => { const l = tasks(c, q), p = pack(c, l, now), fin = finalStart(c, now); const last = [...p.days].reverse().find(d => d.items.length); return !p.left.length && (!last || parseDay(last.d) <= fin); };
  if (ok(1)) return { q: 1, over: 0 }; if (!ok(.12)) { const l = tasks(c, .12), p = pack(c, l, now); return { q: .12, over: Math.round(sum(p.left)) }; }
  let a = .12, b = 1; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; ok(m) ? a = m : b = m; } return { q: +a.toFixed(3), over: 0 };
}
export function make(c, now = new Date()) { const cfg = { ...c, nj: c.goal === 'univ' ? 1 : 0, kt: c.goal === 'univ' ? 1 : 0, start: iso(now) }, f = fit(cfg, now); return { cfg: { ...cfg, q: f.q }, over: f.over, done: {}, t: Date.now(), made: Date.now() }; }
/** その週に解く過去問。次の試験に合わせ、共通テストの後は志望校を順に回す */
function paper(X, from, i) {
  const id = 'p:' + i, L = X.filter(x => x.d >= from); if (!X.length) return { id, type: 'past', name: '志望校の過去問 1回分', min: 90 };
  const ct = L.find(x => x.ct), own = L.filter(x => !x.ct); if (!own.length || (ct && (i % 3 || parseDay(ct.d) - parseDay(from) < 14 * DAY))) return { id, type: 'past', name: '共通テストの過去問 数学2科目', min: 140 };
  const near = own.find(x => parseDay(x.d) - parseDay(from) < 8 * DAY), x = near || own.find(z => z.main && i % 2) || own[i % own.length]; return { id, type: 'past', name: `${x.name} の過去問 1回分`, min: x.t.sec?.min || 90 };
}
/** 第1志望に形が近い二次型の模試 */
const nmock = c => { const s = (targets(c)[0]?.full || '') + (c.school || ''); return /一橋/.test(s) ? 'nm-hit' : /京都大|(^|[^東])京大/.test(s) ? 'nm-kyodai' : 'nm-todai'; };
/** 共通テストまでの週に入れる共テ型の模試。I・AとII・B・Cを交互に。c.kt は、模試ができたあとに作った計画の印 */
const CTM = [1, 2, 3].flatMap(n => KMOCKS.filter(m => m.set === n));
const usesCt = c => !!c.kt && (need(c).ct || (!targets(c).length && c.tier === 'u0'));
/** 仕上げ期間の週ごとの課題(模試・過去問) */
export function finals(c, now = new Date()) {
  const s = finalStart(c, parseDay(c.start)), e = parseDay(c.exam), W = [], top = (TIERS[c.goal].find(t => t.id === c.tier) || {}).top, M = c.goal === 'hs' ? (top >= 3 ? ['hs-std', 'hs-hard'] : ['jhs', 'hs-std']) : top >= 4 ? [...(c.nj ? [nmock(c)] : []), 'univ', 'iab-adv'] : top === 3 ? ['iab-adv', 'ia', 'iib'] : ['ia', 'iib'];
  const X = need(c).T.length ? exams(c).list.filter(x => x.ct || x.t.sec || x.t.scope === null) : [];
  const ctd = usesCt(c) ? (need(c).ct ? ctOf(c) : c.exam) : '';
  let i = 0, j = 0; for (let t = +s; t < +e; t += 7 * DAY, i++) { const ct = iso(new Date(t + 3 * DAY)) < ctd && i < CTM.length, m = ct ? CTM[i] : [...MOCKS, ...NMOCKS].find(x => x.id === M[j % M.length]); if (!ct) j++; W.push({ from: iso(new Date(t)), to: iso(new Date(Math.min(+e - DAY, t + 6 * DAY))), items: [{ id: 'm:' + i, type: 'mock', mock: m.id, name: m.name, min: m.min }, paper(X, iso(new Date(t)), i)] }); } return W;
}
/** 残りの課題を今日から割り直して、段階ごとの期間と進み具合を出す */
export function status(P, now = new Date()) {
  const c = P.cfg, all = tasks(c, c.q), rest = all.filter(t => !P.done[t.id]), p = pack(c, rest, now), by = Object.fromEntries(all.map(t => [t.id, t])), ph = [1, 2, 3, 4].map(n => { const T = all.filter(t => t.ph === n); if (!T.length) return null; const D = p.days.filter(d => d.items.some(i => by[i].ph === n)); return { n, name: PHASE[n], total: T.length, done: T.filter(t => P.done[t.id]).length, from: D[0]?.d, to: D[D.length - 1]?.d, min: sum(T) }; }).filter(Boolean);
  const fin = finalStart(c, parseDay(c.start)), last = [...p.days].reverse().find(d => d.items.length), slack = last ? Math.round((fin - parseDay(last.d)) / DAY) : Math.round((fin - now) / DAY), days = Math.max(0, Math.ceil((parseDay(c.exam) - mid(now)) / DAY));
  return { all, by, rest, days: p.days, late: p.left.length ? sum(p.left) : 0, slack, ph, fin: iso(fin), toExam: days, pct: all.length ? (all.length - rest.length) / all.length : 1 };
}

/** 課題にふくまれる中身。設定を変えても、済んだ分を引きつぐために使う */
const atoms = t => t.type === 'read' ? ['r' + t.u] : t.type === 'ex' ? t.keys.map(k => 'x' + k) : t.type === 'book' ? t.items.map(x => `b${x.k}#${x.j}`) : t.ids.map(i => t.type[0] + i);
export function carry(old, P) { const S = new Set(tasks(old.cfg, old.cfg.q).filter(t => old.done[t.id]).flatMap(atoms)); for (const t of tasks(P.cfg, P.cfg.q)) if (atoms(t).every(a => S.has(a))) P.done[t.id] = old.done[t.id] || Date.now(); return P; }
