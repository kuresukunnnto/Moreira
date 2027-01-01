// 学習記録の保存・復習スケジュール・端末間の統合
const KEY = 'moreira-v1', SKEY = 'moreira-session';
const DAY = 86400000, GAP = [0, 1, 3, 7, 14, 30, 60];
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fresh = () => ({ v: 1, skills: {}, hard: {}, wrong: {}, fav: {}, cards: {}, ex: {}, bk: {}, prf: {}, nj: {}, kt: {}, ls: {}, miss: [], plan: null, days: {}, mocks: [], settings: { goal: 10, theme: '', grade: '', t: 0 }, last: null });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) S = { ...fresh(), ...j, settings: { ...fresh().settings, ...j.settings } }; if (S.settings.grade === '数II・B') S.settings.grade = '数II・B・C'; } catch { /* 保存が使えない環境でも動く */ }
export const state = () => S;
const subs = new Set(); let remote = null, tm = 0;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 容量不足・使用不可 */ } clearTimeout(tm); tm = setTimeout(push, 1500); }
export const onSync = f => subs.add(f);

/** 問題1問の結果を記録。key='単元.問題', score 0〜1 */
export function record(key, score, { seed = null, sec = 0, kind = 'gen' } = {}) {
  const now = Date.now(), d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n++; if (score >= 1) d.ok++; d.sec += Math.min(sec, 1800);
  if (kind === 'gen') {
    const j = (seed - 880000000) / 7919; if (seed > 880000000 && Number.isInteger(j) && j <= 400) { const b = S.bk[key] ||= {}; b[j] = Math.max(b[j] || 0, score >= 1 ? 2 : 1); }
    const k = S.skills[key] ||= { n: 0, ok: 0, s: 0, box: 0, due: 0, t: 0 };
    k.n++; if (score >= 1) k.ok++; k.s = +(k.s + .45 * (score - k.s)).toFixed(3); k.t = now;
    k.box = score >= 1 ? (k.due > now + DAY / 2 ? k.box || 1 : Math.min(k.box + 1, GAP.length - 1)) : score >= .5 ? Math.max(1, k.box - 1) : 0;
    k.due = k.box ? now + GAP[k.box] * DAY - 6 * 3600e3 : now;
    if (score < 1 && seed !== null) S.wrong[key + '#' + seed] = { t: now, done: 0 };
    else if (seed !== null && S.wrong[key + '#' + seed]) S.wrong[key + '#' + seed] = { t: now, done: 1 };
  } else {
    const h = S.hard[key] ||= { n: 0, best: 0, last: 0, t: 0 }; h.n++; h.best = Math.max(h.best, score); h.last = score; h.t = now;
    S.wrong['hard.' + key + '#0'] = { t: now, done: score >= 1 ? 1 : 0 };
  }
  save();
}
/** 例題の理解度 0=未 1=× 2=△ 3=○ */
export const markEx = (k, m) => { S.ex[k] = { m, t: Date.now() }; save(); };
export const exMark = k => S.ex[k]?.m || 0;
/** 問題集の1問の状態 0=まだ 1=解けていない 2=解けた */
export const bkMark = (k, j) => S.bk[k]?.[j] || 0;
/** まちがえた理由を1件残す。同じ解答の選び直しは上書き */
export function miss(k, c, id) { const L = S.miss ||= [], x = L.find(m => m.id === id); if (x) x.c = c; else L.push({ t: Date.now(), k, c, id }); S.miss = L.slice(-200); save(); }
/** 証明・記述の練習の結果 1=1回で正解 .5=見直して正解 0=答えを見た */
export const proof = (id, s) => { const p = S.prf ||= {}, o = p[id]; p[id] = { s: Math.max(o?.s ?? 0, s), t: Date.now() }; const d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n++; if (s >= 1) d.ok++; save(); };
/** はじめから学ぶの1回分。ok は確認問題で1回めに正解した数。読み終えた数も、その日の学習に数える */
export function learn(id, ok, n) { const L = S.ls ||= {}, o = L[id]; L[id] = { ok: Math.max(o?.ok ?? 0, ok), n, c: (o?.c || 0) + 1, t: Date.now() }; if (!o || today(new Date(o.t)) !== today()) { const d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n += Math.max(1, n); d.ok += n ? ok : 1; } save(); }
/** 二次型の大問の自己採点。pt は20点満点、rub は設問ごとのチェックの並び */
export function niji(id, pt, rub, sec = 0) { const L = S.nj ||= {}, o = L[id]; L[id] = { best: Math.max(o?.best ?? 0, pt), last: pt, n: (o?.n || 0) + 1, rub, t: Date.now() }; const d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n++; if (pt >= 16) d.ok++; d.sec += Math.min(sec, 3600); save(); }
/** 共通テスト型の大問の得点。満点は大問ごとに違うので full も残す */
export function kyotsu(id, pt, sec = 0, full = 0) { const L = S.kt ||= {}, o = L[id]; L[id] = { best: Math.max(o?.best ?? 0, pt), last: pt, full: full || o?.full || 0, n: (o?.n || 0) + 1, t: Date.now() }; const d = S.days[today()] ||= { n: 0, ok: 0, sec: 0 }; d.n++; if (full && pt >= full * .8) d.ok++; d.sec += Math.min(sec, 3600); save(); }
/** sh は、Astrolabe の一括設定(share.js)をどこまで見た計画か。このアプリで作り直した計画は、つぎに設定が変わるまでそのままにする */
export const setPlan = p => { S.plan = p; if (p) { p.t = Date.now(); p.sh = S.settings.sh?.t || 0; } save(); };
export const planDone = (id, on = true) => { const p = S.plan; if (!p) return; if (on) p.done[id] = Date.now(); else delete p.done[id]; p.t = Date.now(); save(); };
export const clearWrong = k => { S.wrong[k] = { t: Date.now(), done: 1 }; save(); };
export const toggleFav = k => { const on = !(S.fav[k] && S.fav[k].on); S.fav[k] = { t: Date.now(), on: on ? 1 : 0 }; save(); return on; };
export const isFav = k => !!(S.fav[k] && S.fav[k].on);
export const wrongList = () => Object.entries(S.wrong).filter(([, v]) => !v.done).sort((a, b) => b[1].t - a[1].t).map(([k]) => k);
export const favList = () => Object.entries(S.fav).filter(([, v]) => v.on).sort((a, b) => b[1].t - a[1].t).map(([k]) => k);
export const dueSkills = () => { const n = Date.now(); return Object.entries(S.skills).filter(([, v]) => v.due <= n).sort((a, b) => a[1].s - b[1].s).map(([k]) => k); };
export function rateCard(k, ok) { const c = S.cards[k] ||= { box: 0, due: 0 }; c.box = ok ? Math.min(c.box + 1, GAP.length - 1) : 0; c.t = Date.now(); c.due = c.t + (ok ? GAP[c.box] * DAY - 6 * 3600e3 : 0); save(); }
/** 定着度は基本と標準の型で測る。発展・難関は回数だけ数える */
export function mastery(u) { const c = u.gens.filter(g => g.lv <= 2), f = g => S.skills[u.id + '.' + g.id]; return { tried: u.gens.filter(f).length, m: c.reduce((a, g) => a + (f(g)?.s || 0), 0) / c.length }; }
export const level = u => { const { tried, m } = mastery(u); return !tried ? 0 : m < .4 ? 1 : m < .75 ? 2 : 3; };
export function streak() { let n = 0; const d = new Date(); if (!S.days[today(d)]) d.setDate(d.getDate() - 1); while (S.days[today(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
export const setting = (k, v) => { S.settings[k] = v; S.settings.t = Date.now(); save(); };
export const addMock = m => { S.mocks.unshift({ t: Date.now(), ...m }); S.mocks = S.mocks.slice(0, 60); save(); };

// 途中のセッション(アプリを閉じても続きから)
export const saveSession = s => { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch { /* 保存不可 */ } };
export const loadSession = () => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch { return null; } };

// バックアップ
export const exportJSON = () => JSON.stringify({ app: 'moreira', at: new Date().toISOString(), data: S });
export function importJSON(txt) { const j = JSON.parse(txt), d = j && j.app === 'moreira' ? j.data : null; if (!d || d.v !== 1) throw new Error('このアプリのバックアップではないようです'); S = merge(S, d); save(); }
export const reset = () => { S = fresh(); S.settings.t = Date.now(); saveSession(null); save(); };
const num = x => typeof x === 'number' && isFinite(x) ? x : 0;
const mergeBk = (a = {}, b = {}) => { const o = JSON.parse(JSON.stringify(a)); for (const k in b) { o[k] ||= {}; for (const j in b[k]) o[k][j] = Math.max(o[k][j] || 0, num(b[k][j])); } return o; };
/** 計画の新しさ。一括設定から自動でできただけの計画は、進めていた計画より古いとみなす */
const age = p => !p ? 0 : p.auto && !Object.keys(p.done || {}).length ? 1 : num(p.t);
export function merge(a, b) {
  const pick = (x = {}, y = {}, f = ['t']) => { const o = { ...x }; for (const k in y) if (y[k] && typeof y[k] === 'object' && (!o[k] || num(y[k][f[0]]) > num(o[k][f[0]]))) o[k] = y[k]; return o; };
  const out = { ...fresh(), skills: pick(a.skills, b.skills), hard: pick(a.hard, b.hard), wrong: pick(a.wrong, b.wrong), fav: pick(a.fav, b.fav), cards: pick(a.cards, b.cards), ex: pick(a.ex, b.ex), bk: mergeBk(a.bk, b.bk), prf: pick(a.prf || {}, b.prf || {}), nj: pick(a.nj || {}, b.nj || {}), kt: pick(a.kt || {}, b.kt || {}), ls: pick(a.ls || {}, b.ls || {}), miss: [...new Map([...(a.miss || []), ...(b.miss || [])].filter(m => m && num(m.t)).map(m => [m.id || m.t, m])).values()].sort((x, y) => x.t - y.t).slice(-200), plan: age(b.plan) > age(a.plan) ? b.plan : a.plan || null, days: pick(a.days, b.days, ['n']) };
  const seen = new Set(); out.mocks = [...(a.mocks || []), ...(b.mocks || [])].filter(m => m && !seen.has(m.t) && seen.add(m.t)).sort((x, y) => y.t - x.t).slice(0, 60);
  out.settings = num((b.settings || {}).t) > num((a.settings || {}).t) ? { ...fresh().settings, ...b.settings } : a.settings; out.last = a.last || b.last || null; return out;
}
// claude.ai 上で開いたときだけ、記録を自分専用の領域にも保存(ほかの環境では何もしない)
let busy = false;
async function push() { if (!remote || busy) return; busy = true; try { await remote.set({ json: JSON.stringify(S), t: Date.now() }); } catch { /* 次の保存で再試行 */ } busy = false; }
export async function connect() {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/progress'); const snap = await doc.get();
    if (snap.metadata && snap.metadata.fromCache && !snap.exists) return;
    if (snap.exists) { const j = JSON.parse(snap.data().json || 'null'); if (j && j.v === 1) { S = merge(S, j); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存不可 */ } } }
    remote = doc; subs.forEach(f => f()); push();
  } catch { /* 端末内の保存だけで続行 */ }
}
