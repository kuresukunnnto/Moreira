// Astrolabe(まとめアプリ)の「一括設定」を受け取る。Astrolabe は共通の保存場所に志望校と日程を置くだけで、
// このアプリの記録を書くのは、いつもこのアプリ自身。形は Astrolabe の js/core/share.js とそろえる
import { state, save, setPlan } from './store.js';
import { GRADES } from './bank.js';
import * as PL from './plan.js';
import { DEPT, DEPTS } from '../data/univ.js';
const KEY = 'astrolabe-share-v1', MIN = [0, 15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360]; // 計画の画面で選べる分数
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s), list = x => Array.isArray(x) ? x : [];
export function read() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j && j.v === 1 && j.t > 0 && isDate(j.exam) ? j : null; } catch { return null; } }
const near = m => MIN.reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a), order = PL.TIERS.univ.map(t => t.id), NEAR = 864e5 * 1.5;
/** 共通の設定から決まる項目。old は、いまの計画の設定 */
function part(j, old = {}) {
  const G = list(j.goals), ids = G.map(g => DEPT[g.tg]?.id || DEPTS.find(d => d.full === g.name)?.id), school = String(G[0]?.name || old.school || '').slice(0, 40), ct = isDate(j.ct) ? j.ct : '';
  // 第一志望が大学の一覧にないときは、併願だけを入れると第一志望とまちがえるので、学校の名前だけにする
  const tg = !G.length ? old.tg || [] : ids[0] ? [...new Set(ids.filter(Boolean))].slice(0, 6) : [], moved = school !== old.school || JSON.stringify(tg) !== JSON.stringify(old.tg || []);
  const tier = !moved && old.tier ? old.tier : tg.length ? tg.map(i => DEPT[i].tier).sort((a, b) => order.indexOf(b) - order.indexOf(a))[0] : PL.guessTier('univ', school) || old.tier || 'u2';
  return { school, tg, tier, exam: j.exam, ctd: ct, ctu: ct ? 1 : 0 };
}
/** 共通の設定が新しくなっていたら、受験計画に写す。解いた記録にはさわらず、済んだ課題は引きつぐ。変えたら true
 *  settings.sh: 最後に写した設定 { t, was: 変える前の計画(null は新しく作った), ok: 知らせを閉じた }。plan.sh は、その計画に写してある設定の時刻 */
export function pull(j = read(), now = new Date()) {
  const S = state(), P = S.plan; if (!j || !list(j.on).includes('math') || j.t <= (P ? P.sh || 0 : S.settings.sh?.t || 0) || P?.cfg.goal === 'hs' || PL.parseDay(j.exam) - now < NEAR) return false;
  if (P) {
    const c = P.cfg, n = part(j, c), diff = Object.keys(n).filter(k => JSON.stringify(n[k]) !== JSON.stringify(c[k] ?? (k === 'tg' ? [] : k === 'ctu' ? 0 : '')));
    if (!diff.length) { P.sh = j.t; S.settings.sh = { t: j.t, ok: 1 }; save(); return false; }
    const was = { cfg: c, done: { ...P.done } };
    if (diff.join() === 'school') P.cfg = { ...c, ...n }; else { const { q, start, ...rest } = c; setPlan(PL.carry(P, PL.make({ ...rest, ...n }, now))); }
    S.plan.sh = j.t; S.settings.sh = { t: j.t, was }; save(); return true;
  }
  const y = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, e = PL.parseDay(j.exam), left = (e.getMonth() >= 3 ? e.getFullYear() : e.getFullYear() - 1) - y, stage = PL.STAGE[Math.max(0, 5 - Math.max(0, left))];
  const [a, b] = list(j.min?.math), wd = a || b ? near(a || 0) : 60, hol = a || b ? near(b || 0) : 120;
  setPlan({ ...PL.make({ goal: 'univ', stage, level: 1, learned: PL.defaultLearned(stage, now), days: [0, 1, 2, 3, 4, 5, 6], wd: wd || (hol ? 0 : 15), hol, pace: 'school', ...part(j) }, now), auto: 1 });
  S.settings.sh = { t: j.t, was: null }; S.settings.grade ||= GRADES[Math.min(PL.STAGE.indexOf(stage), 4)]; S.plan.sh = j.t; save(); return true;
}
/** 知らせることがあるときだけ、その中身 */
export const news = () => { const h = state().settings.sh; return h && !h.ok && state().plan ? h : null; };
export const close = () => { const h = state().settings.sh; if (h) { state().settings.sh = { t: h.t, ok: 1 }; save(); } };
/** 写す前にもどす。写したあとに済ませた課題も引きつぐ。つぎに Astrolabe で変えるまでは、そのまま */
export function undo() { const h = news(); if (!h) return; setPlan(h.was ? PL.carry(state().plan, { cfg: h.was.cfg, done: { ...h.was.done }, made: Date.now() }) : null); close(); }
