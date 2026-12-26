// 共通テスト対策(マーク式の大問・本番と同じ構成の模試・攻略)の画面
import { $, $$, esc, rich, icon, toast, ask, fmtTime, tabs, tabOf } from './dom.js';
import * as store from '../core/store.js';
import { UNIT, HARD, WAZA } from '../core/bank.js';
import { grade, blanks } from '../core/mark.js';
import { KYO, KYO_BY_ID, SLOTS, SLOT, SUBS, KMOCKS, FORM, KTIME, GOALS, macro } from '../data/kyotsu.js';
const st = store.state, KEY = 'moreira-kyotsu', rec = id => st().kt?.[id], WEEK = 7 * 864e5, KEYS = ['-', ...'0123456789'], CIR = '⓪①②③④⑤⑥⑦⑧⑨', show = c => c === '-' ? '−' : c;
export const COUNT = KYO.length, doneCount = () => KYO.filter(k => rec(k.id)?.best >= SLOT[k.slot].pt * .8).length;
const rk = s => rich(macro(s));
let tick = 0, X = null, M = null, cur = null, sub = 'A'; // X: 開いている大問 / M: 模試 / cur: いまマークする空欄

/* ---------- 一覧 ---------- */
const row = k => { const s = SLOT[k.slot], r = rec(k.id), old = r && r.last < s.pt * .8 && Date.now() - r.t > WEEK; return `<li><a href="#k-${k.id}" class="l-${s.line}"><span class="kset">第${k.set}回</span><b>${esc(k.title)}</b><span class="hm">${s.min}分${old ? '　解き直しどき' : ''}</span><em class="${r ? r.best >= s.pt * .8 ? 'ok' : 'mid' : ''}">${r ? `${r.best}/${s.pt}` : ''}</em></a></li>`; };
const pickSub = () => `<div class="chips sw njt">${Object.entries(SUBS).map(([k, n]) => `<button class="chip" data-ky="sub|${k}" aria-pressed="${k === sub}">${n}</button>`).join('')}</div>`;
const past = m => st().mocks.filter(x => x.name === m.name);
/** 場所ごとの、いちばん新しい得点の割合。低いものから3つを弱点とする */
const weak = () => SLOTS.map(s => { const L = KYO.filter(k => k.slot === s.id && rec(k.id)).map(k => rec(k.id)); return { s, n: L.length, p: L.length ? L.reduce((a, r) => a + r.last, 0) / L.length / s.pt : 1 }; }).filter(x => x.n && x.p < .8).sort((a, b) => a.p - b.p).slice(0, 3);
export function list(el) {
  const tb = tabOf('ky', 'q'), run = load(), S = SLOTS.filter(s => s.sub === sub), W = weak();
  const body = {
    q: () => pickSub() + (W.length ? `<p class="lead">いま点を落としやすいのは、${W.map(w => esc(w.s.name)).join('、')}です。</p>` : '') + S.map(s => `<section class="ksl l-${s.line}"><h2>${s.no}　${esc(s.name)}<small>${s.pt}点・${s.min}分</small></h2><ul class="hard">${KYO.filter(k => k.slot === s.id).map(row).join('')}</ul></section>`).join(''),
    mock: () => `${run && !run.saved ? `<button class="resume" data-go="kmock"><b>${esc(run.name)}の続きから</b><span>残り ${fmtTime(Math.max(0, (run.end - Date.now()) / 1000))}</span></button>` : ''}
      ${Object.entries(SUBS).map(([k, n]) => `<section><h2>${n}</h2><div class="tiles">${KMOCKS.filter(m => m.sub === k).map(m => { const p = past(m); return `<button class="tile" data-ky="mock|${m.id}"><b>第${m.set}回</b><span>${p.length ? `最高 ${Math.max(...p.map(x => x.score))}点　${p.length}回受験` : '本番と同じ構成。まだ受けていません'}</span><em>${m.min}分・${m.full}点</em></button>`; }).join('')}</div></section>`).join('')}
      <p class="lead">問題はすべて書き下ろしで、過去問ではありません。模試の大問は「大問」の一覧と同じものです。初見で力をはかりたい回は、先に解かずに残しておきましょう。</p>`,
    way: () => pickSub() + `<section><h2>${SUBS[sub]}の形</h2><ul class="ngl ok">${FORM[sub].map(x => `<li>${x}</li>`).join('')}</ul></section>
      <section><h2>時間の配分</h2><ol class="kbar">${S.map(s => `<li class="l-${s.line}" style="flex:${s.min}"><b>${s.min}</b><span>${s.no.replace('問', '')}</span></li>`).join('')}</ol><ul class="ngl ok">${KTIME.map(x => `<li>${x}</li>`).join('')}</ul></section>
      <section><h2>場所ごとの取り方</h2>${S.map(s => `<div class="ktip l-${s.line}"><h3>${s.no}　${esc(s.name)}</h3><ul>${s.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p>${s.units.map(u => `<a href="#u-${u}">${esc(UNIT[u].name)}</a>`).join('')}</p></div>`).join('')}</section>
      <section><h2>目標点ごとの進め方</h2><dl class="cue">${GOALS.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>`,
  };
  el.innerHTML = `<div class="phead"><div class="wrap"><h1>共通テスト対策</h1><p>誘導つきのマーク式の大問${COUNT}題と、70分の模試6回分</p></div></div>` + tabs('ky', [['q', '大問'], ['mock', '模試'], ['way', '攻略']], tb) + `<div class="wrap">${body[tb]()}</div>`;
}
/** 「さがす」に出す大問 */
export const found = q => { const L = KYO.filter(k => [k.title, SLOT[k.slot].name, UNIT[k.unit].name].some(s => s.includes(q))).slice(0, 12); return L.length ? `<section><h2>共通テスト対策</h2><ul class="hard">${L.map(row).join('')}</ul></section>` : ''; };

/* ---------- 問題と解答欄 ---------- */
const opt = o => `<ol class="kop${o.every(x => typeof x === 'string' && x.replace(/\$[^$]*\$/g, 'xxxxx').length < 13) ? ' sh' : ''}">${o.map((x, i) => `<li><i>${CIR[i]}</i><div>${typeof x === 'string' ? rk(x) : x.f}</div></li>`).join('')}</ol>`;
const table = t => `<div class="ktb"><table>${t.map((r, i) => `<tr>${r.map((c, j) => i && j ? `<td>${rich(c)}</td>` : `<th>${rich(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
const block = b => typeof b === 'string' ? b.split(/\n\n+/).map(t => `<div class="kq">${rk(t)}</div>`).join('') : b.o ? opt(b.o) : b.f ? `<div class="kfig">${b.f}</div>` : table(b.t);
const cells = (p, r, g, i) => `<div class="kans" role="group" aria-label="解答欄">${p.ans.map(([n, v, pt], j) => { const x = g?.parts[i][j]; return `<span class="kg${x ? x.ok ? ' ok' : ' ng' : ''}">${[...n].map((c, m) => `<button data-ky="at|${c}" data-kc="${c}" ${g ? 'disabled' : ''} aria-label="空欄${c}　${r[c] ? show(r[c]) : '未記入'}"><small>${c}</small><b>${r[c] ? show(r[c]) : ''}</b>${x && r[c] !== v[m] ? `<u>${show(v[m])}</u>` : ''}</button>`).join('')}<em>${pt}点</em></span>`; }).join('')}</div>`;
const paper = (k, r, g) => k.parts.map((p, i) => `<section class="kpt">${k.parts.length > 1 ? `<h3>(${i + 1})</h3>` : ''}${p.q.map(block).join('')}${cells(p, r, g, i)}${g ? `<details ${g.parts[i].every(x => x.ok) ? '' : 'open'}><summary>解説</summary><ol class="steps">${p.sol.map(s => `<li>${rk(s)}</li>`).join('')}</ol></details>` : ''}</section>`).join('') + (g ? `<div class="keyp"><b>この大問で身につけること</b><p>${rich(k.key)}</p></div>` : '');
const pad = () => `<div class="kpad" role="group" aria-label="マーク"><p id="kcur"></p><div>${KEYS.map(c => `<button data-ky="put|${c}" aria-label="${c === '-' ? 'マイナス' : c}">${show(c)}</button>`).join('')}<button data-ky="put|" aria-label="消す">${icon('undo')}</button></div></div>`;
const bar = (back, small, t, right = '') => `<div class="hero slim njh"><div class="wrap"><div class="brand"><button class="ib" data-go="${back}" aria-label="一覧へ">${icon('back')}</button><b></b>${right}</div><p class="exh"><span>${small}</span>${t}</p></div></div>`;
const clock = s => `<span class="clock" id="kyc" role="timer">${fmtTime(s)}</span>`;
const mode = () => location.hash === '#kmock' ? 'm' : 'q', K = () => mode() === 'm' ? KYO_BY_ID[M.ids[M.at]] : X.k, R = () => mode() === 'm' ? (M.r[K().id] ||= {}) : X.r;
/** 選んでいる空欄を示す。画面の外なら見える所まで動かす */
function mark(move) {
  const L = blanks(K()); if (!L.includes(cur)) cur = L.find(c => !R()[c]) || L[0]; $$('[data-kc]').forEach(b => { const on = b.dataset.kc === cur; b.classList.toggle('cur', on); if (on && move) { const q = b.getBoundingClientRect(); if (q.top < 60 || q.bottom > innerHeight - 190) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
  const c = $('#kcur'); if (c) c.innerHTML = `<b>${cur}</b>をマーク　<span>${L.filter(x => R()[x]).length}/${L.length}</span>`;
}
function put(v) {
  const L = blanks(K()), r = R(), b = $(`[data-kc="${cur}"]`); if (!b) return; if (v) r[cur] = v; else delete r[cur];
  $('b', b).textContent = v ? show(v) : ''; b.setAttribute('aria-label', `空欄${cur}　${v ? show(v) : '未記入'}`); if (mode() === 'm') keep(); const i = L.indexOf(cur); if (v && i < L.length - 1) cur = L[i + 1]; mark(true);
}
function run() { clearInterval(tick); tick = setInterval(() => { const c = $('#kyc'); if (!c) { clearInterval(tick); return; } if (mode() === 'm') { if (M.done) return; const s = Math.max(0, Math.round((M.end - Date.now()) / 1000)); c.textContent = fmtTime(s); c.classList.toggle('low', s < 300); if (!s) { toast('時間になりました'); finish(); mock($('#main')); scrollTo(0, 0); } } else if (!document.hidden && !X.g) { X.sec++; c.textContent = fmtTime(X.sec); c.classList.toggle('low', X.sec > SLOT[X.k.slot].min * 60); } }, 1000); }
const sum = L => L.reduce((a, b) => a + b, 0), empty = (k, r) => blanks(k).filter(c => !r[c]).length;
const next = k => { const u = UNIT[k.unit], w = WAZA.filter(x => x.unit === k.unit).length, h = HARD.some(x => x.unit === k.unit); return `<div class="row"><a class="btn" href="#u-${k.unit}">${esc(u.name)}の解説と例題</a><button class="btn" data-start="${k.unit}">この単元の演習</button>${w ? `<a class="btn" href="#w">奥の手</a>` : ''}</div>`; };

/* ---------- 大問1題 ---------- */
export function open(el, id) { const k = KYO_BY_ID[id]; if (!k) return list(el); X = { k, el, r: {}, g: null, sec: 0 }; cur = null; sub = SLOT[k.slot].sub; draw(); run(); }
function draw() {
  const { k, r, g, sec, el } = X, s = SLOT[k.slot], o = rec(k.id), L = KYO.filter(x => x.slot === k.slot), nx = L[L.indexOf(k) + 1];
  el.innerHTML = bar('kyo', `${SUBS[s.sub]}　${s.no}　${esc(s.name)}`, `${esc(k.title)}<small>${s.pt}点　目安${s.min}分${o ? `　これまでの最高 ${o.best}点` : ''}</small>`, clock(sec)) + `<div class="wrap ky l-${s.line}">${g ? `<div class="njsum top"><b><span>${g.pt}</span><small>/${s.pt}点</small></b><p>かかった時間 ${fmtTime(sec)}　目安 ${s.min}分</p></div>` : ''}${paper(k, r, g)}
    ${g ? `<div class="row"><button class="btn pri" data-ky="again">もう一度解く</button>${nx ? `<a class="btn" href="#k-${nx.id}">同じ場所の次の大問</a>` : ''}</div>${next(k)}` : '<div class="row"><button class="btn pri" data-ky="done">採点する</button></div>'}</div>${g ? '' : pad()}`;
  if (!g) mark();
}

/* ---------- 模試 ---------- */
function load() { if (M) return M; try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); M = m && KMOCKS.some(x => x.id === m.m) && m.ids?.length === 6 && m.ids.every(i => KYO_BY_ID[i]) && m.r ? m : null; } catch { M = null; } return M; }
const keep = () => { try { M ? localStorage.setItem(KEY, JSON.stringify(M)) : localStorage.removeItem(KEY); } catch { /* 保存できない環境でも続ける */ } };
const total = () => sum(M.ids.map(i => grade(KYO_BY_ID[i], M.r[i]).pt));
export async function startMock(id, go) {
  const m = KMOCKS.find(x => x.id === id), old = load(); if (!m || !await ask(old && !old.saved ? `途中の「${old.name}」は消えます。${m.name}を始めますか?` : `${m.name}：大問6つ分・${m.min}分・${m.full}点。計算用紙を用意して始めますか?`, '始める')) return;
  const now = Date.now(); M = { m: id, name: m.name, ids: m.ids, at: 0, r: {}, start: now, end: now + m.min * 6e4, done: 0, saved: 0 }; cur = null; keep(); go('kmock');
}
function finish() {
  M.done = Math.min(Date.now(), M.end); if (!M.saved) { const sec = Math.round((M.done - M.start) / 1000); M.ids.forEach(i => { const k = KYO_BY_ID[i]; store.kyotsu(i, grade(k, M.r[i]).pt, Math.round(sec / 6), SLOT[k.slot].pt); }); store.addMock({ name: M.name, score: total(), max: 100, sec }); M.saved = 1; } keep();
}
export function mock(el) {
  if (!load()) return list(el); const m = KMOCKS.find(x => x.id === M.m); if (!M.done && Date.now() >= M.end) finish(); const k = KYO_BY_ID[M.ids[M.at]], s = SLOT[k.slot], G = M.done ? M.ids.map(i => grade(KYO_BY_ID[i], M.r[i])) : null;
  const nav = `<div class="knav" role="tablist">${M.ids.map((i, j) => { const q = KYO_BY_ID[i], z = SLOT[q.slot], r = M.r[i] || {}, n = blanks(q).length; return `<button role="tab" aria-selected="${j === M.at}" data-ky="at6|${j}" class="l-${z.line}"><b>${z.no.replace('問', '')}</b><small>${G ? `${G[j].pt}/${z.pt}` : `${n - empty(q, r)}/${n}`}</small></button>`; }).join('')}</div>`;
  const low = G ? M.ids.map((i, j) => ({ q: KYO_BY_ID[i], p: G[j].pt / SLOT[KYO_BY_ID[i].slot].pt })).filter(x => x.p < .8).sort((a, b) => a.p - b.p).slice(0, 3) : [];
  el.innerHTML = bar('kyo', '共テ型の模試', `${esc(m.name)}<small>${m.min}分・${m.full}点</small>`, G ? '' : clock(Math.max(0, (M.end - Date.now()) / 1000))) + `<div class="wrap ky l-${s.line}">${G ? `<div class="njsum top"><b><span>${total()}</span><small>/100点</small></b><p>${fmtTime((M.done - M.start) / 1000)}で終了。記録に残しました</p></div>${low.length ? `<p class="lead">次に直すところ：${low.map(x => `<a href="#u-${x.q.unit}">${esc(UNIT[x.q.unit].name)}</a>`).join('、')}</p>` : ''}` : ''}${nav}<h2 class="kh">${s.no}　${esc(s.name)}<small>${s.pt}点・目安${s.min}分</small></h2>${paper(k, M.r[k.id] || {}, G && G[M.at])}
    <div class="row">${M.at < 5 ? `<button class="btn${G ? '' : ' pri'}" data-ky="at6|${M.at + 1}">次の大問へ</button>` : ''}${G ? '<a class="btn" href="#kyo">一覧へ</a>' : `<button class="btn${M.at === 5 ? ' pri' : ''}" data-ky="end">終了して採点する</button>`}</div>${G ? next(k) : ''}</div>${G ? '' : pad()}`;
  if (!G) mark(); run();
}

/* ---------- 操作 ---------- */
export async function click(d, el, go) {
  const [a, b] = d.ky.split('|'), y = scrollY;
  if (a === 'at') { cur = b; mark(); } else if (a === 'put') put(b); else if (a === 'sub') { sub = b; list(el); scrollTo(0, y); } else if (a === 'mock') startMock(b, go);
  else if (a === 'done') { const k = X.k, n = empty(k, X.r); if (n && !await ask(`まだ${n}か所あいています。採点しますか?`, '採点する', '続ける')) return; X.g = grade(k, X.r); store.kyotsu(k.id, X.g.pt, X.sec, SLOT[k.slot].pt); draw(); scrollTo(0, 0); toast('採点して記録しました'); }
  else if (a === 'again') { open(el, X.k.id); scrollTo(0, 0); } else if (a === 'at6') { M.at = +b; cur = null; keep(); mock(el); scrollTo(0, 0); }
  else if (a === 'end') { const n = sum(M.ids.map(i => empty(KYO_BY_ID[i], M.r[i] || {}))); if (await ask(`${n ? `まだ${n}か所あいています。` : ''}終了して採点しますか?`, '採点する', '続ける') && !M.done) { finish(); M.at = 0; keep(); mock(el); scrollTo(0, 0); } }
}
/** パソコンのキーボードでもマークできる */
addEventListener('keydown', e => { if (!$('.kpad') || $('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; if (KEYS.includes(e.key)) { e.preventDefault(); put(e.key); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); if (!R()[cur]) { const L = blanks(K()), i = L.indexOf(cur); if (i > 0) cur = L[i - 1]; } put(''); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const L = blanks(K()), i = L.indexOf(cur) + (e.key === 'ArrowLeft' ? -1 : 1); if (L[i]) { e.preventDefault(); cur = L[i]; mark(true); } } });
