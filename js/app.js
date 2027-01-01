// 画面の切りかえと各ページ
import { $, $$, esc, rich, tex, icon, toast, ask, copy, saveFile, fmtTime, ansHTML, tabs, tabOf, setTab } from './ui/dom.js';
import { UNITS, UNIT, GEN, HARD, HARD_BY_ID, WAZA, WAZA_BY_ID, GUIDE, EX, EXNO, EX_SEED, wazaOf, LINES, GRADES, LV, MOCKS, SPRINT, makeMock, makeSet, newSeed, problem, choose, unitKeys, valid } from './core/bank.js';
import * as store from './core/store.js';
import * as player from './ui/player.js';
import { compile, tx, parse, evalC } from './core/expr.js';
import { mountSolid } from './ui/solid.js';
import * as train from './ui/train.js';
import * as plan from './ui/plan.js';
import { pull } from './core/share.js';
import * as niji from './ui/niji.js';
import * as kyotsu from './ui/kyotsu.js';
import * as learn from './ui/learn.js';
import { TOTAL, BOOKS } from './core/book.js';
import { installHTML, promptInstall, canPrompt, standalone, onInstallChange } from './ui/install.js';
const st = store.state, main = $('#main'), nav = $('#nav');
const ST = ['未学習', '学習中', 'もう少し', '定着'];
const idx = Object.fromEntries(Object.keys(LINES).map(l => [l, UNITS.filter(u => u.line === l)]));
const neigh = u => { const a = idx[u.line], i = a.indexOf(u); return [a[i - 1], a[i + 1]]; };
export const go = h => { if (location.hash === '#' + h) route(); else location.hash = '#' + h; };
const theme = () => { const t = st().settings.theme; if (t) document.documentElement.dataset.theme = t; else if (!window.claude) delete document.documentElement.dataset.theme; $$('iframe').forEach(f => f.contentWindow?.postMessage({ moreiraTheme: document.documentElement.dataset.theme || '' }, '*')); };

/* ---------- ホーム ---------- */
/** 次におすすめの単元 */
function nextUnit() {
  const s = st(); const last = s.last && UNIT[s.last]; if (last && store.level(last) < 3) return last;
  const g = s.settings.grade || '中1', from = GRADES.indexOf(g); const pool = last ? idx[last.line].concat(UNITS) : UNITS.filter(u => GRADES.indexOf(u.grade) >= from).concat(UNITS); return pool.find(u => store.level(u) < 3) || UNITS[0];
}

function home() {
  const s = st(), u = nextUnit(), d = s.days[store.today()] || { n: 0, ok: 0, sec: 0 }, goal = s.settings.goal, due = store.dueSkills().filter(valid), wr = store.wrongList().filter(k => valid(k.split('#')[0])), ses = player.hasSession(), sk = store.streak();
  const cards = Object.values(s.cards).filter(c => c.due <= Date.now()).length;
  const nr = due.length + wr.length, Q = [['復習', 'review', 'data-act="review"', nr], ['公式カード', 'card', 'data-go="cards"', cards], ['弱点', 'diag', 'data-go="weak"'], ['計画', 'cal', 'data-go="plan"'], ['問題集', 'book', 'data-go="b"'], ['模試', 'clock', 'data-act="mocks"'], ['難関', 'hard', 'data-go="hard"'], standalone() ? ['図を動かす', 'cube', 'data-go="tools"'] : ['アプリ追加', 'phone', 'data-go="app"']];
  main.innerHTML = `<div class="hero home"><div class="wrap"><div class="brand"><b><span class="wm">Lemma</span><small>数学</small></b><p class="day"><b>${d.n}</b>/${goal}問${sk ? `<small>${sk}日連続</small>` : ''}</p><button class="ib" data-go="search" aria-label="単元・公式・問題をさがす">${icon('search')}</button></div><div class="dayb" role="img" aria-label="きょうの目標${goal}問のうち${d.n}問"><i style="width:${Math.min(100, d.n / goal * 100)}%"></i></div>
    ${!s.settings.grade ? `<div class="pickg"><p>どこから始めますか?</p><div class="chips sw">${GRADES.map(g => `<button class="chip" data-grade="${g}">${g}</button>`).join('')}</div></div>` : ''}
    <div class="next l-${u.line}"><a href="#u-${u.id}"><small>${LINES[u.line]}線　${u.grade}　${ST[store.level(u)]}</small><b>${esc(u.name)}</b></a><div class="nxb">${(l => l ? `<button class="btn pri" data-go="l-${u.id}-${l.no}">学ぶ</button>` : '')(learn.nextLesson(u.id))}<button class="btn ${learn.nextLesson(u.id) ? '' : 'pri'}" data-start="${u.id}">解く</button></div></div></div></div>
  <div class="wrap board2">
    ${ses ? `<button class="resume" data-go="play"><b>${esc(ses.title)}の続きから</b><span>${ses.more ? `${ses.i + 1}問目` : `${ses.i + 1} / ${ses.items.length}問目`}${ses.limit ? `　残り ${fmtTime(Math.max(0, ses.limit - ses.used))}` : ''}</span></button>` : ''}
    <div class="quick">${Q.map(([n, ic, a, c]) => `<button ${a}>${icon(ic)}<span>${n}</span>${c ? `<em>${c > 99 ? '99+' : c}</em>` : ''}</button>`).join('')}</div>
    ${plan.homeCard()}${tewaza()}
    <section class="full"><h2>はじめから学ぶ</h2><div class="tiles">${tile('learn', '習っていない単元も、読んで基礎から', `説明→例→たしかめの順に、1回ずつ。全${learn.COUNT}回のうち ${learn.doneCount()}回を読みました`)}</div></section>
    <section class="full"><h2>共通テスト</h2><div class="tiles">${tile('kyo', '共通テスト対策', `誘導つきのマーク式の大問${kyotsu.COUNT}題　${kyotsu.doneCount()}題で8割以上`)}${tile('kyo-mock', '共テ型の模試', '本番と同じ構成・70分・100点。I・AとII・B・Cを3回ずつ')}</div></section>
    <section class="full"><h2>難関大の二次へ</h2><div class="tiles">${tile('niji', '二次の記述', `小問つきの大問${niji.COUNT}題と、東大文系型などの模試　${niji.doneCount()}題で合格点`)}${tile('jhs', '中学の総点検', '中1から中3の抜けを見つけて、そこだけ復習する')}</div></section>
    <section class="full"><h2>路線図</h2>${map()}</section></div>`;
  toGrade();
}
/** 日替わりの奥の手 */
function tewaza() { const g = st().settings.grade, L = WAZA.filter(w => !g || UNIT[w.unit].grade === g || (g === '中3' && UNIT[w.unit].grade.startsWith('中'))), P0 = L.length ? L : WAZA, n = Math.floor(Date.now() / 864e5) * 2; return `<section><h2>きょうの奥の手</h2><div class="shelf wz2">${[n, n + 1].map(i => wzCard(P0[i % P0.length])).join('')}</div></section>`; }
/** 横に走る路線図。左から中1、右へ進むほど先の学年 */
function map() {
  const L = Object.keys(LINES), col = GRADES.map(g => Math.max(...L.map(l => idx[l].filter(u => u.grade === g).length)));
  return `<div class="hmap" tabindex="0" role="region" aria-label="路線図。横に動かせます"><div class="hm-in" style="grid-template-columns:repeat(${col.reduce((a, b) => a + b)},var(--sw))">${GRADES.map((g, i) => `<b class="hg" data-g="${g}" style="grid-column:span ${col[i]}"><span>${g}</span></b>`).join('')}${L.map(l => { const last = idx[l][idx[l].length - 1]; return GRADES.map((g, i) => { const U = idx[l].filter(u => u.grade === g); return Array.from({ length: col[i] }, (_, k) => { const u = U[k]; return u ? `<a href="#u-${u.id}" class="hs l-${l}${u === idx[l][0] ? ' a' : ''}${u === last ? ' z' : ''}"><i class="st s${store.level(u)}"></i><span>${esc(u.name)}</span></a>` : `<span class="hs l-${l}${GRADES.indexOf(g) > GRADES.indexOf(last.grade) || g === last.grade ? ' no' : ''}" aria-hidden="true"></span>`; }).join(''); }).join(''); }).join('')}</div></div>
    <div class="legend">${Object.entries(LINES).map(([l, n]) => `<span class="l-${l}"><i class="ln"></i>${n}</span>`).join('')}<span>${[0, 1, 2, 3].map(i => `<i class="st s${i}"></i>`).join('')} 右ほど定着</span></div>`;
}
/** 自分の学年のところまで横に送る */
function toGrade() { const g = st().settings.grade, b = g && $(`.hg[data-g="${g}"]`), m = $('.hmap'); if (b) m.scrollLeft = Math.max(0, b.offsetLeft - 12); }

/* ---------- 単元 ---------- */
const LAB = { solid: ['solid'], plane: [], linfn: ['function'], prop: ['function'], parab: ['function'], prob2: ['probability'], sample: ['probability'], 'h-prob': ['probability'], similar: ['similar'], pythag: ['solid'], 'h-quadfn': ['graph'], 'h-diff': ['graph'], 'h-int': ['graph'], 'h-exp': ['graph'], 'h-trig2': ['graph'], 'h-coord': ['graph'] };
const LABS = { function: ['関数シミュレーター', '係数を動かし、交点・面積・等積変形・最短距離まで確かめる'], solid: ['空間図形シミュレーター', '立体を回す・切る・開く。切断面や最短距離の問題つき'], probability: ['確率シミュレーター', '表と樹形図で数え、何千回もの実験で確かめる'], similar: ['相似シミュレーター', '図形を動かして、比が保たれる様子を見る'], kanagawa: ['神奈川入試形式の模試', '問1〜問6・50分・100点。難易度を選んで毎回新しい1セット'] };
function unit(id) {
  const u = UNIT[id]; if (!u) return home(); st().last = id; store.save(); const hs = HARD.filter(h => h.unit === id), labs = LAB[id] || [];
  const wz = WAZA.filter(w => w.unit === id);
  const nl = learn.nextLesson(id), T = [['learn', `学ぶ<small>${learn.doneIn(id)}/${learn.lessons(id).length}</small>`], ['read', 'まとめ'], ['ex', `例題<small>${u.gens.length}</small>`], ...(wz.length ? [['wz', `奥の手<small>${wz.length}</small>`]] : []), ['go', '演習']], df = nl ? 'learn' : 'read', tb = T.some(t => t[0] === tabOf('u', df)) ? tabOf('u', df) : df;
  const body = {
    learn: () => learn.listHTML(id),
    read: () => `<section><h2>ポイント</h2><div class="shelf">${u.pts.map(([t, b], i) => `<article class="pt"><h3><small>${i + 1}/${u.pts.length}</small>${esc(t)}</h3><p>${rich(b)}</p></article>`).join('')}</div></section>
    <section><h2>公式</h2><dl class="fm shelf">${u.fm.map(([n, f]) => `<div><dt>${esc(n)}</dt><dd>${tex(f)}</dd></div>`).join('')}</dl></section>
    <section><h2>まちがえやすい所</h2><ul class="ngl g2">${u.ng.map(t => `<li>${rich(t)}</li>`).join('')}</ul></section>${labs.length ? `<section><h2>動かして確かめる</h2><div class="tiles">${labs.map(l => l === 'graph' ? tile('graph', 'グラフ電卓', '式を入れてグラフをかく') : tile('lab-' + l, ...LABS[l])).join('')}</div></section>` : ''}${u.pre.length ? `<p class="pre">先に押さえておきたい単元：${u.pre.map(x => `<a href="#u-${x}"><i class="st s${store.level(UNIT[x])}"></i>${esc(UNIT[x].name)}</a>`).join('')}</p>` : ''}`,
    ex: () => exRows(EX.filter(e => e.u === u)),
    wz: () => `<div class="wzs">${wz.map(wzCard).join('')}</div>`,
    go: () => `<div class="quick q3"><button data-start="${id}">${icon('drill')}<span>おまかせ</span></button><button data-act="ten" data-u="${id}">${icon('clock')}<span>10問テスト</span></button><button data-go="b-2-${id}">${icon('book')}<span>問題集</span></button></div>${hs.length ? `<section><h2>難関校向け</h2>${hardRows(hs)}</section>` : ''}<section><h2>種類をしぼる</h2><ul class="skills">${u.gens.map(g => { const k = st().skills[u.id + '.' + g.id]; return `<li><button data-skill="${u.id}.${g.id}"><span class="lvt v${g.lv}">${LV[g.lv]}</span><b>${esc(g.name)}</b><span class="mt" aria-label="定着度${Math.round((k?.s || 0) * 100)}%"><i style="width:${(k?.s || 0) * 100}%"></i></span><em>${k ? `${k.ok}/${k.n}` : '未'}</em></button></li>`; }).join('')}</ul></section>`,
  };
  main.innerHTML = `<div class="hero slim uh1"><div class="wrap">${topbar()}<div class="uhd l-${u.line}"><p><i class="st s${store.level(u)}"></i>${esc(LINES[u.line])}線　${u.grade}</p><h1>${esc(u.name)}</h1><button class="btn lt" data-start="${id}">解く</button></div><div class="nbs">${neigh(u).map((x, i) => x ? `<a href="#u-${x.id}">${i ? '' : icon('left')}<span>${esc(x.name)}</span>${i ? icon('right') : ''}</a>` : '<span></span>').join('')}</div></div></div>${tabs('u', T, tb)}<div class="wrap unit l-${u.line}">${body[tb]()}</div>`;
}
const topbar = (t = '') => `<div class="brand"><button class="ib" data-act="back" aria-label="戻る">${icon('back')}</button><b>${esc(t)}</b><button class="ib" data-go="search" aria-label="さがす">${icon('search')}</button></div>`;
const tile = (h, t, d) => `<a class="tile" href="#${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a>`;
const head = (t, d = '') => `<div class="phead"><div class="wrap"><h1>${esc(t)}</h1>${d ? `<p>${esc(d)}</p>` : ''}</div></div>`;
const startUnit = (id, extra = {}) => { const u = UNIT[id], keys = unitKeys(u), never = !store.mastery(u).tried, lvs = never ? [1, 2] : [1, 2, 3]; player.start({ title: u.name, back: 'u-' + id, more: { keys, lvs }, items: [{ k: choose(keys, never ? [1] : null), seed: newSeed() }], ...extra }); };

/* ---------- 例題集 ---------- */
const MK = ['', '×', '△', '○'], no3 = n => String(n).padStart(3, '0');
const exRows = L => `<ul class="exl">${L.map(({ k, u, g, no }) => { const m = store.exMark(k); return `<li><a href="#x-${k}" class="l-${u.line}"><span class="exn">${no3(no)}</span><b>${esc(g.name)}</b><span class="lvt v${g.lv}">${LV[g.lv]}</span><em class="mk${m}">${MK[m]}</em></a></li>`; }).join('')}</ul>`;
let xg = '', xm = -1, xu = '';
function examples() {
  const g = xg || st().settings.grade || '中1', US = UNITS.filter(u => u.grade === g), u = US.find(x => x.id === xu) || US.find(x => x.id === st().last) || US[0], L = EX.filter(e => e.u === u), F = L.filter(e => xm < 0 || (xm === 0 ? !store.exMark(e.k) : store.exMark(e.k) === 1 || store.exMark(e.k) === 2)), ok = x => EX.filter(e => e.u === x && store.exMark(e.k) === 3).length;
  main.innerHTML = head('例題', `型ごとに${EX.length}題。問題を見て、方針を立ててから指針へ`) + `<div class="fbar"><div class="wrap"><div class="chips sw">${GRADES.map(x => `<button class="chip" data-xg="${x}" aria-pressed="${x === g}">${x}</button>`).join('')}</div><div class="chips sw us">${US.map(x => `<button class="chip l-${x.line}" data-xu="${x.id}" aria-pressed="${x === u}">${esc(x.name)}<small>${ok(x)}/${x.gens.length}</small></button>`).join('')}</div></div></div><div class="wrap"><div class="lh"><h2 class="uh l-${u.line}"><a href="#u-${u.id}">${esc(u.name)}</a></h2><select data-xsel aria-label="表示する例題">${[[-1, 'すべて'], [0, 'まだ読んでいない'], [1, '×と△だけ']].map(([v, n]) => `<option value="${v}" ${xm === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>${F.length ? exRows(F) : '<p class="empty">あてはまる例題はありません。</p>'}</div>`;
  { const b = $('.us [aria-pressed=true]'), r = b?.parentElement; if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.clientWidth) / 2; }
}
let xs = {};
function example(k) {
  if (!GEN[k] || !EXNO[k]) return examples(); const { u, g } = GEN[k], p = problem({ k, seed: xs[k] || EX_SEED }), gd = GUIDE[u.id][g.id], w = wazaOf(k), i = EX.findIndex(e => e.k === k), a = EX[i - 1], b = EX[i + 1], m = store.exMark(k);
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('')}<p class="exh"><span>例題 ${no3(EXNO[k])}</span>${esc(g.name)}<small>${esc(u.name)}　${LV[g.lv]}</small></p></div></div><div class="wrap ex l-${u.line}"><div>
    <div class="q">${rich(p.q)}</div>${p.solid ? '<div class="solid" id="solid"></div>' : p.fig}
    ${p.fields.some(f => f.choices) ? `<ul class="exch">${p.fields.filter(f => f.choices).flatMap(f => f.choices).map(c => `<li>${rich(c)}</li>`).join('')}</ul>` : ''}
    </div><div><section class="gd big"><p><b>指針</b>${rich(gd[0])}</p>${p.hint ? `<p><b>この問題では</b>${rich(p.hint)}</p>` : ''}</section>
    <details class="exa"><summary>解答を見る</summary><ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol><div class="ans"><b>答え</b>${p.fields.map(f => `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${ansHTML(f)}</span>`).join('')}</div><p class="gd warn"><b>注意</b>${rich(gd[1])}</p></details>
    ${w.map(wzCard).join('')}
    <div class="row"><button class="btn pri" data-skill="${k}">類題を解く</button><button class="btn" data-xs="${k}">別の数字で見る</button></div>
    <div class="exm" role="group" aria-label="この例題の理解度"><span>自分の理解度</span>${[1, 2, 3].map(x => `<button class="mk${x}" data-xk="${k}" data-m="${x}" aria-pressed="${m === x}" aria-label="${['', '解けない', 'あやしい', '自力で解ける'][x]}">${MK[x]}</button>`).join('')}</div>
    </div><nav class="pn">${a ? `<a href="#x-${a.k}">${icon('left')}<span>${no3(a.no)} ${esc(a.g.name)}</span></a>` : '<span></span>'}${b ? `<a href="#x-${b.k}"><span>${no3(b.no)} ${esc(b.g.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
  if (p.solid) mountSolid($('#solid'), p.solid);
}

/* ---------- 奥の手 ---------- */
const wzCard = w => `<a class="wz l-${UNIT[w.unit].line}" href="#w-${w.id}"><b>${esc(w.name)}</b><span>${rich(w.claim)}</span></a>`;
let wf = { g: '', l: '' };
function waza() {
  if (!wf.g) wf.g = st().settings.grade || '中3'; const gs = GRADES.map(g => [g, g]), L = WAZA.filter(w => { const u = UNIT[w.unit]; return (!wf.g || u.grade.startsWith(wf.g)) && (!wf.l || u.line === wf.l); });
  main.innerHTML = head('奥の手', `教科書の次の一歩。速く解くための${WAZA.length}の手筋`) + `<div class="wrap"><div class="filters"><div class="chips sw">${gs.map(([v, n]) => `<button class="chip" data-wg="${v}" aria-pressed="${wf.g === v}">${n}</button>`).join('')}</div><div class="chips sw">${[['', '全分野'], ...Object.entries(LINES)].map(([v, n]) => `<button class="chip ${v ? 'l-' + v : ''}" data-wl="${v}" aria-pressed="${wf.l === v}">${n}</button>`).join('')}</div></div>
    <p class="lead">${L.length}個。「なぜ成り立つか」と「答案で書いてよいか」まで確かめてから使いましょう。</p>${GRADES.map(g => { const x = L.filter(w => UNIT[w.unit].grade === g); return x.length ? `<section><h2>${g}<small>${x.length}</small></h2><div class="shelf wz2">${x.map(wzCard).join('')}</div></section>` : ''; }).join('')}</div>`;
}
function wazaPage(id) {
  const w = WAZA_BY_ID[id]; if (!w) return waza(); const u = UNIT[w.unit], i = WAZA.indexOf(w), a = WAZA[i - 1], b = WAZA[i + 1], sk = st().skills[w.drill], p = problem({ k: w.drill, seed: EX_SEED });
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('')}<p class="exh"><span>奥の手</span>${esc(w.name)}<small>${esc(u.grade)}　${esc(u.name)}</small></p></div></div><div class="wrap wp l-${u.line}"><div>
    <section><h2>使う合図</h2><p>${rich(w.cue)}</p></section>
    <div class="claim">${rich(w.claim)}</div>${w.fig}
    <section><h2>なぜ成り立つか</h2><ol class="steps">${w.why.map(s => `<li>${rich(s)}</li>`).join('')}</ol></section>
    ${w.slow ? `<section><h2>ふつうに解くと</h2><p>${rich(w.slow)}</p></section>` : ''}
    <section class="gd warn big"><p><b>答案では</b>${rich(w.note)}</p></section>
    </div><div><section><h2>使ってみる</h2><div class="exq"><div class="q">${rich(p.q)}</div>${p.solid ? '' : p.fig}<details><summary>解き方を見る</summary><ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol><div class="ans"><b>答え</b>${p.fields.map(f => `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${ansHTML(f)}</span>`).join('')}</div></details></div>
    <div class="row"><button class="btn pri" data-skill="${w.drill}">数字を変えて練習する</button>${w.lab ? `<a class="btn" href="#lab-${w.lab}">立体を動かす</a>` : ''}<a class="btn" href="#u-${u.id}">単元の解説</a></div>${sk ? `<p class="lead">これまで ${sk.n}問中 ${sk.ok}問正解</p>` : ''}</section></div>
    <nav class="pn">${a ? `<a href="#w-${a.id}">${icon('left')}<span>${esc(a.name)}</span></a>` : '<span></span>'}${b ? `<a href="#w-${b.id}"><span>${esc(b.name)}</span>${icon('right')}</a>` : ''}</nav></div>`;
}
function appPage() { main.innerHTML = head('ホーム画面に追加', 'アプリのように、アイコンから開けます') + `<div class="wrap">${installHTML()}</div>`; }

/* ---------- 演習メニュー ---------- */
let cfg = { units: new Set(), lv: new Set([1, 2]), n: 10 };
function drill() {
  main.innerHTML = head('演習', `${Object.keys(GEN).length}種類の問題を、数字を変えて何度でも`) + `<div class="wrap">
    <section><h2>問題集<small>${TOTAL.toLocaleString()}問</small></h2><div class="spines">${BOOKS.map(b => `<a class="b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b></a>`).join('')}<a class="b5" href="#hard"><i>難</i><b>難関演習</b></a></div></section>
    <section><h2>共通テスト</h2><div class="tiles">${tile('kyo', '共通テスト対策', `マーク式の大問${kyotsu.COUNT}題と攻略　${kyotsu.doneCount()}題で8割以上`)}${tile('kyo-mock', '共テ型の模試', '70分・100点。I・AとII・B・Cを3回ずつ')}</div></section>
    <section><h2>書く力・弱点</h2><div class="tiles">${tile('niji', '二次の記述', `大問${niji.COUNT}題と、東大文系型・一橋型・京大文系型の模試　${niji.doneCount()}題で合格点`)}${tile('proof', '証明・記述の練習', `穴うめ・並べかえ・添削 ${train.COUNT}題　${train.doneCount()}題できた`)}${tile('weak', '弱点分析', 'まちがえ方の傾向から、次の問題を選ぶ')}${tile('jhs', '中学の総点検', '中1から中3の抜けを見つけて、そこだけ復習する')}</div></section>
    <section id="mocks"><h2>模試</h2><div class="shelf">${tile('lab-kanagawa', ...LABS.kanagawa)}${MOCKS.map(m => `<button class="tile" data-mock="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.note)}</span><em>${m.n}題・${m.min}分</em></button>`).join('')}</div></section>
    <section><h2>60秒 計算ダッシュ</h2><div class="shelf sm">${Object.entries(SPRINT).map(([k, [n]]) => `<a class="tile" href="#sprint-${k}"><b>${esc(n)}</b><span>自己ベスト ${st().settings['sprint-' + k] || 0}問</span></a>`).join('')}</div></section>
    <section><h2>自分で組み合わせる</h2><form id="cf"><fieldset><legend>単元</legend>${GRADES.map(g => `<div class="ug sw"><button type="button" class="chip g" data-all="${g}">${g} すべて</button>${UNITS.filter(u => u.grade === g).map(u => `<button type="button" class="chip l-${u.line}" data-cu="${u.id}" aria-pressed="${cfg.units.has(u.id)}">${esc(u.name)}</button>`).join('')}</div>`).join('')}</fieldset>
      <fieldset><legend>レベル</legend><div class="chips">${[1, 2, 3, 4].map(l => `<button type="button" class="chip" data-cl="${l}" aria-pressed="${cfg.lv.has(l)}">${LV[l]}</button>`).join('')}</div></fieldset>
      <fieldset><legend>問題数</legend><div class="chips">${[5, 10, 15, 20, 30].map(n => `<button type="button" class="chip" data-cn="${n}" aria-pressed="${cfg.n === n}">${n}問</button>`).join('')}</div></fieldset>
      <div class="row"><button class="btn pri" data-act="custom" type="button">この内容で解く</button><button class="btn" data-act="sheet" type="button">プリントにする</button></div></form></section></div>`;
}
const cfgKeys = () => { const us = cfg.units.size ? [...cfg.units] : UNITS.filter(u => !st().settings.grade || u.grade === st().settings.grade).map(u => u.id); return us.flatMap(i => unitKeys(UNIT[i])); };
function sheet() {
  const items = makeSet(cfgKeys(), cfg.n, [...cfg.lv]), ps = items.map(problem);
  main.innerHTML = `<div class="wrap sheet"><div class="noprint row"><button class="btn" data-act="back">戻る</button>${window.claude ? '' : '<button class="btn pri" data-act="print">印刷・PDFで保存</button>'}<button class="btn" data-act="sheet">問題を作り直す</button></div>
    <h1>数学プリント</h1><p class="nm">名前　　　　　　　　　　　　　　　　月　　日　　　／${ps.length}</p><ol class="pq">${ps.map(p => `<li><div class="q">${rich(p.q)}</div>${p.fig}${p.fields.some(f => f.choices) ? `<div class="pc">${p.fields.filter(f => f.choices).map(f => f.choices.map((c, i) => `<span>${'アイウエオカ'[i]}. ${rich(c)}</span>`).join('')).join('')}</div>` : ''}<div class="sp"></div></li>`).join('')}</ol>
    <h2 class="pb">解答</h2><ol class="pa">${ps.map(p => `<li><div class="ans">${p.fields.map(f => `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${ansHTML(f)}</span>`).join('')}</div><p class="ps">${p.sol.map(rich).join('　')}</p></li>`).join('')}</ol></div>`; scrollTo(0, 0);
}
function startMock(id) { const m = MOCKS.find(x => x.id === id), seed = newSeed(); player.start({ mode: 'mock', title: m.name, back: 'drill', limit: m.min * 60, items: makeMock(m, seed) }); }
const startSprint = id => { const c = SPRINT[id]; if (!c) return go('drill'); player.start({ mode: 'sprint', sid: id, title: c[0], back: 'drill', limit: 60, more: { keys: c[1] }, items: [{ k: choose(c[1]), seed: newSeed() }] }); };
function review() { const wr = store.wrongList().filter(k => valid(k.split('#')[0])).slice(0, 10).map(k => { const [a, b] = k.split('#'); return { k: a, seed: +b }; }), due = store.dueSkills().filter(valid).filter(k => !wr.some(w => w.k === k)).slice(0, 15 - wr.length).map(k => ({ k, seed: newSeed() })); const items = [...due, ...wr]; if (!items.length) return toast('いまは復習する問題がありません'); player.start({ title: '復習', back: 'home', items }); }
function diag(g) { const items = UNITS.filter(u => u.grade === g).flatMap(u => { const ks = unitKeys(u).filter(k => GEN[k].g.lv === 1), k2 = unitKeys(u).filter(k => GEN[k].g.lv === 2); return [ks, k2].filter(a => a.length).map(a => ({ k: a[Math.floor(Math.random() * a.length)], seed: newSeed() })); }); player.start({ mode: 'mock', title: `実力診断 ${g}`, back: 'home', limit: items.length * 150, items }); }

/* ---------- 難関演習 ---------- */
let hf = { set: '', star: 0, un: false, line: '' };
const hardRows = hs => `<ul class="hard">${hs.map(h => { const r = st().hard[h.id]; return `<li><a href="#h-${h.id}" class="l-${UNIT[h.unit].line}"><span class="stars" aria-label="難度${h.star}">${'★'.repeat(h.star)}</span><b>${esc(h.title)}</b><span class="hm">${esc(UNIT[h.unit].name)}　目安${h.min}分</span><em class="${r ? r.best >= 1 ? 'ok' : 'mid' : ''}">${r ? r.best >= 1 ? '○' : `${Math.round(r.best * 100)}点` : ''}</em></a></li>`; }).join('')}</ul>`;
function hard() {
  if (!hf.set) hf.set = st().settings.grade?.startsWith('数') ? 'univ' : 'hs'; const S = HARD.filter(h => h.set === hf.set), ls = Object.keys(LINES).filter(l => S.some(h => UNIT[h.unit].line === l)); if (!ls.includes(hf.line)) hf.line = ls[0];
  const L = S.filter(h => UNIT[h.unit].line === hf.line && (!hf.star || h.star === hf.star) && (!hf.un || !(st().hard[h.id]?.best >= 1))), done = HARD.filter(h => st().hard[h.id]?.best >= 1).length;
  main.innerHTML = head('難関校向け演習', `${HARD.length}問中 ${done}問を解決。目安の時間まで粘ってから、ヒントを1つずつ`) + `<div class="fbar"><div class="wrap"><div class="chips sw">${[['hs', '難関高校'], ['univ', '難関大']].map(([v, n]) => `<button class="chip" data-hs="${v}" aria-pressed="${hf.set === v}">${n}</button>`).join('')}<span class="vr"></span>${[0, 1, 2, 3].map(n => `<button class="chip" data-hr="${n}" aria-pressed="${hf.star === n}">${n ? '★'.repeat(n) : '難度すべて'}</button>`).join('')}<button class="chip" data-hu aria-pressed="${hf.un}">未解決だけ</button></div></div></div><div class="tabs stick" role="tablist">${ls.map(l => `<button role="tab" class="l-${l}" data-hl="${l}" aria-selected="${hf.line === l}">${LINES[l].replace('と確率', '・確率')}</button>`).join('')}</div><div class="wrap">${L.length ? hardRows(L) : '<p class="empty">条件に合う問題がありません。絞り込みをゆるめてください。</p>'}</div>`;
}

/* ---------- 記録 ---------- */
let nt = 'rec';
function stats() {
  const s = st(), days = Object.entries(s.days), tot = days.reduce((a, [, d]) => a + d.n, 0), sec = days.reduce((a, [, d]) => a + d.sec, 0), ok = days.reduce((a, [, d]) => a + d.ok, 0);
  const wl = store.wrongList().filter(k => valid(k.split('#')[0])), fl = store.favList().filter(k => valid(k.split('#')[0]));
  const now = new Date(), cells = []; for (let i = 97; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); cells.push([store.today(d), s.days[store.today(d)]?.n || 0]); }
  const row = k => { const [a, b] = k.split('#'), p = problem({ k: a, seed: +b }); return `<li><details><summary><span class="rt l-${p.u.line}"><i class="dot"></i>${esc(p.u.name)}　${esc(p.name)}</span></summary><div class="rb"><div class="q">${rich(p.q)}</div>${p.fig || ''}<div class="row"><button class="btn pri" data-one="${esc(k)}">解く</button>${nt === 'wrong' ? `<button class="btn" data-clear="${esc(k)}">もう大丈夫</button>` : `<button class="btn" data-unfav="${esc(k)}">外す</button>`}</div></div></details></li>`; };
  main.innerHTML = head('記録') + `<div class="wrap"><div class="tabs" role="tablist">${[['rec', '記録'], ['wrong', `解き直し ${wl.length}`], ['fav', `星 ${fl.length}`], ['set', '設定']].map(([k, n]) => `<button role="tab" aria-selected="${nt === k}" data-nt="${k}">${n}</button>`).join('')}</div>${nt === 'rec' ? `
    <section class="nums"><p><b>${tot}</b>解いた問題</p><p><b>${tot ? Math.round(ok / tot * 100) : 0}<small>%</small></b>正答率</p><p><b>${sec >= 3600 ? (sec / 3600).toFixed(1) + '<small>時間</small>' : Math.round(sec / 60) + '<small>分</small>'}</b>解いた時間</p><p><b>${store.streak()}<small>日</small></b>連続</p></section>
    <section><h2>この14週間</h2><div class="cal" role="img" aria-label="日ごとの学習量">${cells.map(([d, n]) => `<i class="c${n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : 3}" title="${d} ${n}問"></i>`).join('')}</div></section>
    <section><h2>分野ごとの定着度</h2><div class="bars">${Object.entries(LINES).map(([l, n]) => { const v = idx[l].reduce((a, u) => a + store.mastery(u).m, 0) / idx[l].length; return `<div class="bar l-${l}"><span>${n}</span><i><b style="width:${v * 100}%"></b></i><em>${Math.round(v * 100)}%</em></div>`; }).join('')}</div></section>
<div class="row"><button class="btn" data-go="weak">弱点分析を見る</button></div>
    <section><h2>模試の記録</h2>${s.mocks.length ? `<table class="mk"><thead><tr><th>日付</th><th>模試</th><th>得点</th><th>時間</th></tr></thead><tbody>${s.mocks.slice(0, 20).map(m => `<tr><td>${new Date(m.t).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}</td><td>${esc(m.name)}</td><td><b>${+m.score}</b>/${+m.max}</td><td>${fmtTime(+m.sec || 0)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">模試を受けると、ここに得点が並びます。<a href="#drill">模試を選ぶ</a></p>'}</section>`
    : nt === 'set' ? `<section><h2>設定</h2><div class="set"><label>1日の目標<select data-set="goal">${[5, 10, 15, 20, 30, 50].map(n => `<option ${s.settings.goal === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>学年・範囲<select data-set="grade">${['', ...GRADES].map(g => `<option value="${g}" ${s.settings.grade === g ? 'selected' : ''}>${g || '選んでいない'}</option>`).join('')}</select></label><label>画面の明るさ<select data-set="theme">${[['', '端末に合わせる'], ['light', '明るい'], ['dark', '暗い']].map(([v, n]) => `<option value="${v}" ${s.settings.theme === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>数式の入力<select data-set="oskey"><option value="" ${s.settings.oskey ? '' : 'selected'}>専用キーパッド</option><option value="1" ${s.settings.oskey ? 'selected' : ''}>端末のキーボードも使う</option></select></label></div>
      <div class="row"><button class="btn" data-act="export">記録をバックアップ</button><button class="btn" data-act="copyb">バックアップをコピー</button><button class="btn" data-act="import">読み込む</button><button class="btn" data-act="reset">記録を消す</button></div><div id="imp" hidden><textarea id="impt" rows="4" placeholder="バックアップの内容を貼り付け" aria-label="バックアップの内容"></textarea><div class="row"><input type="file" id="impf" accept=".json,application/json" aria-label="バックアップファイル"><button class="btn pri" data-act="doimport">統合する</button></div></div></section>`
    : nt === 'wrong' ? (wl.length ? `<div class="row"><button class="btn pri" data-act="allwrong">まとめて解き直す</button></div><ul class="plist">${wl.slice(0, 40).map(row).join('')}</ul>` : '<p class="empty">間違えた問題が、数字もそのままここに残ります。解き直して正解すると消えます。</p>')
    : (fl.length ? `<ul class="plist">${fl.slice(0, 60).map(row).join('')}</ul>` : '<p class="empty">演習中に星を押すと、その問題をここに残せます。</p>')}</div>`;
}

/* ---------- 道具 ---------- */
function tools() {
  main.innerHTML = head('道具') + `<div class="wrap"><section><h2>シミュレーター室</h2><div class="tiles two">${['function', 'solid', 'probability', 'similar'].map(l => tile('lab-' + l, LABS[l][0].replace('シミュレーター', ''), LABS[l][1])).join('')}${tile('graph', 'グラフ電卓', '好きな式のグラフをかく。文字 a, b, c はスライダーに')}</div></section>
    ${standalone() ? '' : `<section><h2>アプリとして使う</h2><div class="tiles">${tile('app', 'ホーム画面に追加', '追加の手順。オフラインでも使えるようになります')}</div></section>`}
    <section><h2>計算機</h2><div class="calc"><input id="ce" placeholder="例：(1+√5)/2、sin(π/3)、log(2,8)" aria-label="計算する式" autocomplete="off" autocapitalize="off"><output id="co" for="ce"></output></div><div class="calc"><input id="pf" inputmode="numeric" placeholder="素因数分解する自然数 例：2026" aria-label="素因数分解する数"><output id="po" for="pf"></output></div></section>
    <section><h2>公式集</h2><div class="row"><a class="btn pri" href="#cards">公式カードで覚える</a></div><input id="fq" class="sq" type="search" placeholder="公式をさがす 例：余弦、面積" aria-label="公式をさがす"><div id="fl">${formulas('')}</div></section></div>`;
}
const formulas = q => GRADES.map(g => { const h = UNITS.filter(u => u.grade === g).map(u => { const f = u.fm.filter(([n]) => !q || (n + u.name).includes(q)); return f.length ? `<h4><a href="#u-${u.id}">${esc(u.name)}</a></h4><dl class="fm">${f.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${tex(t)}</dd></div>`).join('')}</dl>` : ''; }).join(''); return h ? `<details class="fg" ${q || st().settings.grade === g ? 'open' : ''}><summary>${g}</summary>${h}</details>` : ''; }).join('') || '<p class="empty">見つかりませんでした。別の言葉でさがしてください。</p>';
function gcalc() { const v = $('#ce').value.trim(), o = $('#co'); if (!v) { o.textContent = ''; return; } try { const n = parse(v), r = evalC(n), f = x => +x.toPrecision(12); o.innerHTML = tex(tx(v)) + `<b>＝ ${Math.abs(r.im) < 1e-12 ? f(r.re) : `${f(r.re)} ${r.im < 0 ? '−' : '+'} ${f(Math.abs(r.im))}i`}</b>`; } catch (e) { o.textContent = e.message; } }
function pfac() { let n = Math.floor(+$('#pf').value.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))); const o = $('#po'); if (!(n > 1) || n > 1e12) { o.textContent = $('#pf').value ? '2以上1兆以下の自然数を入れてください' : ''; return; } const N = n, f = []; for (let p = 2; p * p <= n; p++) { let c = 0; while (n % p === 0) { n /= p; c++; } if (c) f.push([p, c]); } if (n > 1) f.push([n, 1]); o.innerHTML = tex(`${N}=${f.map(([p, c]) => c > 1 ? `${p}^{${c}}` : p).join('\\times ')}`) + `<b>${f.length === 1 && f[0][1] === 1 ? '素数' : `約数 ${f.reduce((a, x) => a * (x[1] + 1), 1)}個`}</b>`; }

/* ---------- 公式カード ---------- */
let cd = null;
function cards() { const g = st().settings.grade, all = UNITS.flatMap(u => u.fm.map(([n, t], i) => ({ id: u.id + '#' + i, u, n, t }))), now = Date.now(); const due = all.filter(c => st().cards[c.id] && st().cards[c.id].due <= now), nw = all.filter(c => !st().cards[c.id] && (!g || c.u.grade === g)); cd = { list: [...due.sort(() => Math.random() - .5).slice(0, 15), ...nw.slice(0, Math.max(5, 12 - due.length))], i: 0, open: false, good: 0 }; card(); }
function card() {
  const c = cd.list[cd.i]; if (!c) { main.innerHTML = head('公式カード') + `<div class="wrap"><p class="empty">${cd.list.length ? `${cd.list.length}枚おわりました。覚えていたのは${cd.good}枚。忘れたカードは次に開いたときにまた出ます。` : 'きょうのカードはありません。設定で学年を選ぶと、その学年の公式が出ます。'}</p><div class="row"><button class="btn pri" data-act="cards">もっとめくる</button><a class="btn" href="#home">ホームへ</a></div></div>`; return; }
  main.innerHTML = head('公式カード', `${cd.i + 1} / ${cd.list.length}`) + `<div class="wrap"><button class="fcard l-${c.u.line} ${cd.open ? 'open' : ''}" data-act="flip"><span class="cu">${esc(c.u.name)}</span><b>${esc(c.n)}</b>${cd.open ? `<div class="cf">${tex(c.t, true)}</div>` : '<span class="ch">思い出してからタップ</span>'}</button><div class="row c">${cd.open ? '<button class="btn" data-act="c0">忘れていた</button><button class="btn pri" data-act="c1">覚えていた</button>' : '<button class="btn pri" data-act="flip">裏を見る</button>'}</div></div>`;
}

/* ---------- グラフ電卓 ---------- */
let gr = { f: ['a*x^2+b*x+c', '', ''], a: 1, b: 0, c: -2, cx: 0, cy: 0, sp: 12 };
function graph() {
  main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('グラフ電卓')}</div></div><div class="wrap gw"><canvas id="gc" aria-label="グラフ" role="img"></canvas><p class="ro" id="gr">グラフをなぞると座標が出ます。2本指で拡大、ドラッグで移動。</p>
    <div class="gtools"><button class="btn" data-z="0.7">拡大</button><button class="btn" data-z="1.43">縮小</button><button class="btn" data-z="0">元の位置</button></div>
    ${gr.f.map((f, i) => `<label class="gf g${i}"><span>y =</span><input id="gf${i}" value="${esc(f)}" placeholder="${['x^2-2x-3', '2sin(x)', 'log(2,x)'][i]}" autocomplete="off" autocapitalize="off" aria-label="${i + 1}つ目の式"></label>`).join('')}
    ${['a', 'b', 'c'].map(k => `<label class="sl"><i>${k}</i><input id="gs${k}" type="range" min="-5" max="5" step="0.1" value="${gr[k]}"><output id="gv${k}">${gr[k]}</output></label>`).join('')}<p class="lead">式の中の a, b, c が下のスライダーで動きます。|x|、√(x)、2^x、sin(2x)、log(2,x) も使えます。</p></div>`;
  const cv = $('#gc'), x = cv.getContext('2d'); let W, H, fs = [], tr = null; const css = v => { cv.style.color = `var(${v})`; return getComputedStyle(cv).color; };
  const comp = () => { fs = gr.f.map((s, i) => { const el = $('#gf' + i); el.classList.remove('bad'); if (!s.trim()) return null; try { const n = parse(s); const e = { a: gr.a, b: gr.b, c: gr.c, x: .7 }; evalC(n, e); return t => { try { e.a = gr.a; e.b = gr.b; e.c = gr.c; e.x = t; const v = evalC(n, e); return Math.abs(v.im) < 1e-9 && isFinite(v.re) ? v.re : NaN; } catch { return NaN; } }; } catch { el.classList.add('bad'); return null; } }); draw(); };
  const X = t => W / 2 + (t - gr.cx) * W / gr.sp, Y = t => H / 2 - (t - gr.cy) * W / gr.sp, IX = p => gr.cx + (p - W / 2) * gr.sp / W;
  function draw() { const d = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); const ink = css('--ink'), gl = css('--rule'); let s = 10 ** Math.floor(Math.log10(gr.sp / 5)); while (gr.sp / s > 12) s *= gr.sp / s > 24 ? 5 : 2; x.font = '12px sans-serif'; x.lineWidth = 1; const x0 = IX(0), x1 = IX(W), y0 = gr.cy - H / 2 * gr.sp / W, y1 = gr.cy + H / 2 * gr.sp / W, nf = v => String(+v.toFixed(6));
    x.strokeStyle = gl; x.beginPath(); for (let v = Math.ceil(x0 / s) * s; v <= x1; v += s) { x.moveTo(X(v), 0); x.lineTo(X(v), H); } for (let v = Math.ceil(y0 / s) * s; v <= y1; v += s) { x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); } x.stroke(); x.strokeStyle = ink; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.moveTo(X(0), 0); x.lineTo(X(0), H); x.stroke(); x.fillStyle = css('--sub'); x.textAlign = 'center'; for (let v = Math.ceil(x0 / s) * s; v <= x1; v += s) if (Math.abs(v) > s / 9) x.fillText(nf(v), X(v), Math.min(H - 4, Math.max(12, Y(0) + 14))); x.textAlign = 'right'; for (let v = Math.ceil(y0 / s) * s; v <= y1; v += s) if (Math.abs(v) > s / 9) x.fillText(nf(v), Math.min(W - 4, Math.max(24, X(0) - 5)), Y(v) + 4);
    fs.forEach((f, i) => { if (!f) return; x.strokeStyle = css(['--geo', '--num', '--dat'][i]); x.lineWidth = 2.6; x.beginPath(); let on = false, py = 0; for (let p = 0; p <= W; p += .75) { const v = f(IX(p)), q = Y(v); if (!isFinite(q) || Math.abs(q) > H * 20) { on = false; continue; } if (on && Math.abs(q - py) > H * 1.5) on = false; on ? x.lineTo(p, q) : x.moveTo(p, q); on = true; py = q; } x.stroke(); if (tr !== null) { const v = f(tr); if (isFinite(v)) { x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(X(tr), Y(v), 5, 0, 7); x.fill(); } } }); }
  const read = () => { $('#gr').textContent = tr === null ? '' : `x = ${+tr.toFixed(3)}　` + fs.map((f, i) => f ? `${['①', '②', '③'][i]} y = ${isFinite(f(tr)) ? +f(tr).toFixed(4) : 'なし'}` : '').filter(Boolean).join('　'); };
  const pt = new Map(); let pin = 0; cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.offsetX, e.offsetY]); if (pt.size === 1) { const i = fs.findIndex(f => f && Math.abs(Y(f(IX(e.offsetX))) - e.offsetY) < 26); pin = i >= 0 ? 1 : 0; if (pin) { tr = IX(e.offsetX); read(); draw(); } } else pin = 0; };
  cv.onpointermove = e => { const p = pt.get(e.pointerId); if (!p) return; const q = [e.offsetX, e.offsetY]; if (pt.size === 2) { const o = [...pt.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(q[0] - o[0], q[1] - o[1]); if (a > 8 && b > 8) gr.sp = Math.min(2000, Math.max(.2, gr.sp * a / b)); } else if (pin) { tr = Math.round(IX(q[0]) / (gr.sp / 240)) * (gr.sp / 240); read(); } else { gr.cx -= (q[0] - p[0]) * gr.sp / W; gr.cy += (q[1] - p[1]) * gr.sp / W; } pt.set(e.pointerId, q); draw(); };
  cv.onpointerup = cv.onpointercancel = e => pt.delete(e.pointerId); cv.onwheel = e => { e.preventDefault(); gr.sp = Math.min(2000, Math.max(.2, gr.sp * (e.deltaY > 0 ? 1.12 : .89))); draw(); };
  main.oninput = e => { const id = e.target.id; if (/^gf/.test(id)) { gr.f[+id[2]] = e.target.value; comp(); } else if (/^gs/.test(id)) { gr[id[2]] = +e.target.value; $('#gv' + id[2]).textContent = e.target.value; draw(); if (tr !== null) read(); } };
  $$('[data-z]').forEach(b => b.onclick = () => { const z = +b.dataset.z; if (z) gr.sp *= z; else { gr.sp = 12; gr.cx = gr.cy = 0; } draw(); }); const ro = new ResizeObserver(draw); ro.observe(cv); comp();
}

/* ---------- さがす ---------- */
function search() { main.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('さがす')}<input id="sq" class="sq" type="search" placeholder="単元、問題、公式 例：余弦、確率、接線" aria-label="さがす言葉"></div></div><div class="wrap" id="sr"></div>`; const f = () => { const q = $('#sq').value.trim(), r = $('#sr'); if (!q) { r.innerHTML = `<div class="chips">${['因数分解', '最大', '面積', '確率', '証明', '接線', '最短', '整数'].map(w => `<button class="chip" data-w="${w}">${w}</button>`).join('')}</div>`; return; } const has = s => s.includes(q); const ws = WAZA.filter(w => has(w.name) || has(w.cue) || has(UNIT[w.unit].name)).slice(0, 12); const us = UNITS.filter(u => has(u.name) || u.pts.some(p => has(p[0]))), gs = Object.entries(GEN).filter(([, { u, g }]) => has(g.name) || has(u.name)).slice(0, 24), hs = HARD.filter(h => has(h.title) || has(h.q) || has(UNIT[h.unit].name)).slice(0, 20), fm = UNITS.flatMap(u => u.fm.filter(([n]) => has(n)).map(x => [u, ...x])).slice(0, 12);
  r.innerHTML = (us.length ? `<section><h2>単元</h2><p class="pre">${us.map(u => `<a href="#u-${u.id}"><i class="st s${store.level(u)}"></i>${esc(u.name)}</a>`).join('')}</p></section>` : '') + (fm.length ? `<section><h2>公式</h2><dl class="fm">${fm.map(([, n, t]) => `<div><dt>${esc(n)}</dt><dd>${tex(t)}</dd></div>`).join('')}</dl></section>` : '') + (ws.length ? `<section><h2>奥の手</h2><div class="wzs">${ws.map(wzCard).join('')}</div></section>` : '') + (gs.length ? `<section><h2>問題</h2><ul class="skills">${gs.map(([k, { u, g }]) => `<li><button data-skill="${k}"><span class="lvt v${g.lv}">${LV[g.lv]}</span><b>${esc(u.name)}　${esc(g.name)}</b></button></li>`).join('')}</ul></section>` : '') + (hs.length ? `<section><h2>難関校向け</h2>${hardRows(hs)}</section>` : '') + learn.found(q) + kyotsu.found(q) + niji.found(q) || '<p class="empty">見つかりませんでした。短い言葉でさがしてみてください。</p>'; }; $('#sq').oninput = f; $('#sr').onclick = e => { const w = e.target.closest('[data-w]'); if (w) { $('#sq').value = w.dataset.w; f(); } }; f(); $('#sq').focus(); }

/* ---------- シミュレーター ---------- */
function lab(n) { if (!LABS[n]) return tools(); main.innerHTML = `<div class="labw"><div class="hero slim"><div class="wrap">${topbar(LABS[n][0])}</div></div><iframe src="labs/${n}.html" title="${esc(LABS[n][0])}"></iframe></div>`; $('iframe').onload = theme; }
addEventListener('message', e => { const f = $('iframe'); if (!f || e.source !== f.contentWindow || !e.data) return; if (typeof e.data.moreiraGo === 'string' && /^(drill|stats|lab-[a-z]+)$/.test(e.data.moreiraGo)) go(e.data.moreiraGo); const m = e.data.moreiraMock; if (m && typeof m.total === 'number') { store.addMock({ name: '神奈川入試形式 ' + String(m.level || '').slice(0, 4), score: m.total, max: 100, sec: +m.sec || 0 }); toast('得点を記録に残しました'); } });

/* ---------- ルーター ---------- */
let prev = '', hist = [];
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home'; if (prev === 'play' && h !== 'play') player.leave(); if (h !== prev) { hist.push(prev); hist = hist.slice(-30); } prev = h;
  main.onclick = main.onsubmit = main.oninput = main.onchange = main.onkeydown = main.onmousedown = null; document.body.classList.toggle('playing', h === 'play'); document.body.classList.toggle('lab', h.startsWith('lab-'));
  const tab = h === 'play' ? '' : /^u-|^l-|^learn|^home|^search/.test(h) ? 'home' : /^drill|^sprint|^lab-kana/.test(h) ? 'drill' : /^plan/.test(h) ? 'home' : /^k-|^kyo|^kmock|^n-|^niji|^nmock|^jhs|^h-|^hard|^b(-|$)|^mock|^pr|^weak/.test(h) ? 'drill' : /^x(-|$)/.test(h) ? 'x' : /^w(-|$)/.test(h) ? 'w' : /^stats/.test(h) ? 'stats' : 'tools'; $$('a', nav).forEach(a => a.setAttribute('aria-current', a.hash === '#' + tab ? 'page' : 'false'));
  if (h === 'play') player.render(main, go); else if (h.startsWith('u-')) unit(h.slice(2)); else if (h === 'learn') learn.index(main, head); else if (h.startsWith('l-')) learn.open(main, h.slice(2), topbar); else if (h.startsWith('h-')) { const id = h.slice(2); if (HARD_BY_ID[id]) { hist.pop(); const L = HARD.filter(x => x.set === HARD_BY_ID[id].set), i = L.findIndex(x => x.id === id); history.replaceState(null, '', '#hard'); prev = 'hard'; player.start({ title: '難関校向け', back: 'hard', items: L.slice(i, i + 1).map(x => ({ k: 'hard.' + x.id, seed: 0 })) }); } else hard(); } else if (h === 'kyo') kyotsu.list(main); else if (h === 'kyo-mock') { history.replaceState(null, '', '#kyo'); prev = 'kyo'; setTab('ky', 'mock'); kyotsu.list(main); } else if (h.startsWith('k-')) kyotsu.open(main, h.slice(2)); else if (h === 'kmock') kyotsu.mock(main); else if (h.startsWith('km-')) { history.replaceState(null, '', '#kyo'); prev = 'kyo'; setTab('ky', 'mock'); kyotsu.list(main); kyotsu.startMock(h, go); } else if (h === 'niji') niji.list(main); else if (h.startsWith('n-')) niji.open(main, h.slice(2)); else if (h === 'nmock') niji.mock(main); else if (h.startsWith('nm-')) { history.replaceState(null, '', '#niji'); prev = 'niji'; setTab('nj', 'mock'); niji.list(main); niji.startMock(h, go); } else if (h === 'jhs') niji.jhs(main); else if (h === 'weak') train.weak(main); else if (h === 'proof') train.list(main); else if (h.startsWith('pr-')) train.open(main, h.slice(3)); else if (h.startsWith('x-')) example(h.slice(2)); else if (h.startsWith('b-')) { const [, i, ...r] = h.split('-'); plan.book(main, +i, r.join('-')); } else if (h.startsWith('mock-')) { history.replaceState(null, '', '#drill'); prev = 'drill'; drill(); const b = $(`[data-mock="${h.slice(5)}"]`); if (b) b.click(); } else if (h.startsWith('w-')) wazaPage(h.slice(2)); else if (h.startsWith('lab-')) lab(h.slice(4)); else if (h.startsWith('sprint-')) { history.replaceState(null, '', '#drill'); prev = 'drill'; startSprint(h.slice(7)); } else ({ home, drill, hard, stats, tools, graph, search, cards, x: examples, w: waza, b: () => plan.books(main), plan: () => plan.page(main), app: appPage }[h] || home)();
  if (h !== 'play') scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (d.nj) return niji.click(d, main, go);
  if (d.ky) return kyotsu.click(d, main, go);
  if (train.isProof(d)) return train.click(d, main);
  if (d.bgo || d.bng) return plan.bookClick(d);
  if ((d.pstep || d.puv || d.ptg || d.ptop) || d.pf || d.pl || d.pall || d.pm || d.pck || d.pgo || d.pact) { if (await plan.click(t, main, go) === 'redraw') { const y = scrollY; prev === 'home' ? home() : plan.page(main); scrollTo(0, y); } return; }
  if (d.go) go(d.go); else if (d.start) startUnit(d.start); else if (d.skill) { const { u, g } = GEN[d.skill]; player.start({ title: `${u.name}　${g.name}`, back: prev === 'stats' || prev === 'weak' || /^[wxl]-/.test(prev) ? prev : 'u-' + u.id, more: { keys: [d.skill] }, items: [{ k: d.skill, seed: newSeed() }] }); }
  else if (d.grade) { store.setting('grade', d.grade); home(); } else if (d.mock) { const m = MOCKS.find(x => x.id === d.mock); if (await ask(`${m.name}：${m.n}題・${m.min}分。始めますか?`, '始める')) startMock(d.mock); }
  else if (d.cu) { cfg.units.has(d.cu) ? cfg.units.delete(d.cu) : cfg.units.add(d.cu); t.setAttribute('aria-pressed', cfg.units.has(d.cu)); } else if (d.all) { const us = UNITS.filter(u => u.grade === d.all).map(u => u.id), on = us.every(u => cfg.units.has(u)); us.forEach(u => on ? cfg.units.delete(u) : cfg.units.add(u)); $$('[data-cu]').forEach(b => b.setAttribute('aria-pressed', cfg.units.has(b.dataset.cu))); }
  else if (d.cl) { const l = +d.cl; cfg.lv.has(l) && cfg.lv.size > 1 ? cfg.lv.delete(l) : cfg.lv.add(l); $$('[data-cl]').forEach(b => b.setAttribute('aria-pressed', cfg.lv.has(+b.dataset.cl))); } else if (d.cn) { cfg.n = +d.cn; $$('[data-cn]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
  else if (d.hs !== undefined) { hf.set = d.hs; hard(); } else if (d.hl) { hf.line = d.hl; hard(); } else if (d.hr) { hf.star = +d.hr; hard(); } else if (d.hu !== undefined) { hf.un = !hf.un; hard(); } else if (d.nt) { nt = d.nt; stats(); }
  else if (d.tb) { const [n, v] = d.tb.split('|'); setTab(n, v); const y = scrollY, r = t.closest('.tabs'), top = r ? r.offsetTop : 0; route(); scrollTo(0, Math.min(y, top)); }
  else if (d.xg) { xg = d.xg; xu = ''; examples(); } else if (d.xu) { xu = d.xu; examples(); } else if (d.xs) { xs[d.xs] = newSeed(); example(d.xs); scrollTo(0, 0); }
  else if (d.xk) { const m = +d.m === store.exMark(d.xk) ? 0 : +d.m; store.markEx(d.xk, m); $$('[data-xk]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m)); }
  else if (d.wg !== undefined) { wf.g = d.wg; waza(); } else if (d.wl !== undefined) { wf.l = d.wl; waza(); }
  else if (d.one) { const [k, s] = d.one.split('#'); player.start({ title: nt === 'fav' ? 'お気に入り' : '解き直し', back: 'stats', items: [{ k, seed: +s }] }); } else if (d.clear) { store.clearWrong(d.clear); stats(); } else if (d.unfav) { store.toggleFav(d.unfav); stats(); }
  else if (d.act) ({
    back: () => { const p = hist.pop(); go(p && p !== 'play' && p !== prev ? p : 'home'); hist.pop(); }, review, weakgo: () => train.startWeak(), mocks: () => { go('drill'); setTimeout(() => $('#mocks')?.scrollIntoView(), 80); }, install: async () => { if (!await promptInstall()) appPage(); }, diag: async () => { const g = st().settings.grade || '中1'; if (await ask(`${g}の実力診断を始めますか?(学年は「記録」の設定で変えられます)`, '始める')) diag(g); },
    ten: () => player.start({ title: UNIT[d.u].name + ' 10問テスト', back: 'u-' + d.u, items: makeSet(unitKeys(UNIT[d.u]), 10) }), custom: () => player.start({ title: '組み合わせ演習', back: 'drill', items: makeSet(cfgKeys(), cfg.n, [...cfg.lv]) }), sheet, print: () => print(),
    allwrong: () => player.start({ title: '解き直し', back: 'stats', items: store.wrongList().filter(k => valid(k.split('#')[0])).slice(0, 20).map(k => { const [a, b] = k.split('#'); return { k: a, seed: +b }; }) }),
    export: () => saveFile(`lemma-${store.today()}.json`, store.exportJSON()), copyb: () => copy(store.exportJSON()), import: () => { $('#imp').hidden = !$('#imp').hidden; }, doimport: async () => { try { const f = $('#impf').files[0]; store.importJSON(f ? await f.text() : $('#impt').value); toast('記録を統合しました'); stats(); } catch (x) { toast(x instanceof SyntaxError ? 'バックアップとして読めませんでした' : x.message); } },
    reset: async () => { if (await ask('この端末の学習記録をすべて消しますか? 元には戻せません。', '消す')) { store.reset(); theme(); stats(); } }, cards, flip: () => { cd.open = true; card(); }, c0: () => { store.rateCard(cd.list[cd.i].id, false); cd.i++; cd.open = false; card(); }, c1: () => { store.rateCard(cd.list[cd.i].id, true); cd.good++; cd.i++; cd.open = false; card(); },
  }[d.act] || (() => {}))();
});
document.addEventListener('change', e => { niji.change(e); if (e.target.dataset?.xsel !== undefined) { xm = +e.target.value; examples(); return; } const k = e.target.dataset?.set; if (!k) return; store.setting(k, k === 'goal' ? +e.target.value : e.target.value); theme(); });
document.addEventListener('input', e => { plan.input(e); const i = e.target.id; if (i === 'ce') gcalc(); else if (i === 'pf') pfac(); else if (i === 'fq') $('#fl').innerHTML = formulas(e.target.value.trim()); });
onInstallChange(() => { if (prev === 'app') appPage(); else if (prev === 'home') home(); });
store.onSync(() => { theme(); if (prev !== 'play' && !/^(lab|n|l)-/.test(prev) && !['graph', 'cards', 'search', 'plan', 'nmock'].includes(prev)) route(); });
// Astrolabe の一括設定が変わっていたら、計画に写す。ほかの画面で変えてもどってきたときも同じ
const shared = () => { if (pull() && (prev === 'home' || (prev === 'plan' && !$('#pschool')))) route(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) shared(); }); addEventListener('storage', e => { if (e.key === 'astrolabe-share-v1') shared(); });
pull(); theme(); route(); store.connect();
if ('serviceWorker' in navigator && !window.claude && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* オフライン機能なしで続行 */ });
