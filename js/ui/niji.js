// 二次の記述(大問・考え方・模試・答案の作法)と、中学の総点検の画面
import { $, esc, rich, tex, icon, toast, ask, copy, fmtTime, tabs, tabOf } from './dom.js';
import * as store from '../core/store.js';
import * as player from './player.js';
import { UNITS, UNIT, GEN, LINES, newSeed, unitKeys } from '../core/bank.js';
import { NIJI, NIJI_BY_ID, THEMES, THEME, NMOCKS, makeNiji, MANNER, TIME } from '../data/niji.js';
const st = store.state, KEY = 'moreira-niji', rec = id => st().nj?.[id], WEEK = 7 * 864e5;
export const COUNT = NIJI.length, doneCount = () => NIJI.filter(p => rec(p.id)?.best >= 16).length;
const head = (t, d) => `<div class="phead"><div class="wrap"><h1>${t}</h1><p>${d}</p></div></div>`;
const bar = (back, small, t, right = '') => `<div class="hero slim njh"><div class="wrap"><div class="brand"><button class="ib" data-go="${back}" aria-label="一覧へ">${icon('back')}</button><b></b>${right}</div><p class="exh"><span>${small}</span>${t}</p></div></div>`;
const clock = '<span class="clock" id="njc" role="timer">0:00</span>';
let th = '', tick = 0, X = null; // X: 開いている大問

/* ---------- 一覧 ---------- */
const row = p => { const r = rec(p.id), old = r && r.last < 16 && Date.now() - r.t > WEEK; return `<li><a href="#n-${p.id}" class="l-${THEME[p.th].line}"><span class="stars" aria-label="難度${p.star}">${'★'.repeat(p.star)}</span><b>${esc(p.title)}</b><span class="hm">${esc(UNIT[p.unit].name)}　${p.min}分${old ? '　解き直しどき' : ''}</span><em class="${r ? r.best >= 16 ? 'ok' : 'mid' : ''}">${r ? `${r.best}点` : ''}</em></a></li>`; };
const cues = t => `<dl class="cue l-${t.line}">${t.pts.map(([a, b]) => `<div><dt>${rich(a)}</dt><dd>${rich(b)}</dd></div>`).join('')}</dl>`;
export function list(el) {
  const tb = tabOf('nj', 'q'), t = THEME[th] || (th = THEMES[0].id, THEMES[0]), run = load();
  const body = {
    q: () => `<div class="chips sw njt">${THEMES.map(x => { const L = NIJI.filter(p => p.th === x.id); return `<button class="chip l-${x.line}" data-nj="th|${x.id}" aria-pressed="${x === t}">${esc(x.name)}<small>${L.filter(p => rec(p.id)?.best >= 16).length}/${L.length}</small></button>`; }).join('')}</div>
      <section><h2>${esc(t.name)}の大問</h2><ul class="hard">${NIJI.filter(p => p.th === t.id).map(row).join('')}</ul></section>
      <section><h2>この形を見たら</h2>${cues(t)}</section>`,
    mock: () => `${run && !run.saved ? `<button class="resume" data-go="nmock"><b>${esc(run.name)}の続きから</b><span>${run.done ? '自己採点の途中' : `残り ${fmtTime(Math.max(0, (run.end - Date.now()) / 1000))}`}</span></button>` : ''}
      <section><h2>時間を計って、紙に書く</h2><div class="tiles">${NMOCKS.map(m => `<button class="tile" data-nj="mock|${m.id}"><b>${m.name}</b><span>${m.note}</span><em>${m.n}題・${m.min}分</em></button>`).join('')}</div><p class="lead">題数・時間・満点を実際の試験に近づけた模試です。問題はこのアプリの大問から、まだ解いていないものを優先して選びます。過去問ではありません。</p></section>
      <section><h2>時間の使い方</h2><ul class="ngl ok">${TIME.map(x => `<li>${x}</li>`).join('')}</ul></section>`,
    way: () => `<section><h2>減点される書き方と、直し方</h2><ul class="mnr">${MANNER.map(([a, b, c]) => `<li><b>${a}</b><p class="ng">${rich(b)}</p><p class="ok">${rich(c)}</p></li>`).join('')}</ul></section><div class="row"><a class="btn" href="#proof">穴うめ・並べかえ・添削で練習する</a></div>`,
  };
  el.innerHTML = head('二次の記述', `小問つきの大問${COUNT}題。紙に答案を書き、配点つきの基準で自己採点`) + tabs('nj', [['q', '大問'], ['mock', '模試'], ['way', '答案の作法']], tb) + `<div class="wrap">${body[tb]()}</div>`;
  const b = $('.njt [aria-pressed=true]', el); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 16;
}

/** 「さがす」に出す大問 */
export const found = q => { const L = NIJI.filter(p => [p.title, p.q, UNIT[p.unit].name, THEME[p.th].name].some(s => s.includes(q))).slice(0, 12); return L.length ? `<section><h2>二次の記述</h2><ul class="hard">${L.map(row).join('')}</ul></section>` : ''; };

/* ---------- 大問の部品 ---------- */
const no = (p, i) => p.parts.length > 1 ? `<i>(${i + 1})</i>` : '', full = x => x.rub.reduce((a, r) => a + r[0], 0);
const ques = p => `${p.q ? `<div class="q">${rich(p.q)}</div>` : ''}<ol class="njq">${p.parts.map((x, i) => `<li>${no(p, i)}<div>${rich(x.q)}</div></li>`).join('')}</ol>`;
const jpn = s => /[ぁ-んァ-ヶ一-龠]/.test(s);
const lab = s => /^[a-zA-Z(θαβγ].*[_(^]|^[a-zA-Zθαβγ]$|[≦≧<>=]/.test(s) && !jpn(s) ? tex(s.replace(/([≦≧])/g, c => c === '≦' ? '\\leqq ' : '\\geqq ').replace(/tan|sin|cos/g, '\\$& ').replace(/θ/g, '\\theta ').replace(/α/g, '\\alpha ').replace(/β/g, '\\beta ').replace(/γ/g, '\\gamma ').replace(/(\d)\/(\d)/g, '\\dfrac{$1}{$2}')) : esc(s);
const answers = p => `<div class="nja">${p.parts.map((x, i) => `<p>${no(p, i)}${x.ans.length ? x.ans.map(a => `<span><small>${lab(a[0])}</small>${tex(a[1])}</span>`).join('') : '<span><small>証明</small></span>'}</p>`).join('')}</div>`;
const score = (p, rub) => p.parts.reduce((a, x, i) => a + x.rub.reduce((b, r, j) => b + (rub?.[i]?.[j] ? r[0] : 0), 0), 0);
/** 模範答案と採点表。k は自己採点の置き場所を表す文字列 */
const model = (p, rub, k) => p.parts.map((x, i) => `<section class="njs"><h3>${no(p, i) || '答案'}<small>${full(x)}点</small></h3><ol class="steps">${x.steps.map(s => `<li>${rich(s)}</li>`).join('')}</ol><fieldset class="rub"><legend>採点 書けていたものにチェック</legend>${x.rub.map(([n, t], j) => `<label><input type="checkbox" data-njr="${k}|${i}|${j}" ${rub?.[i]?.[j] ? 'checked' : ''}><span>${rich(t)}</span><b>${n}点</b></label>`).join('')}</fieldset></section>`).join('') + `<div class="gd warn"><p><b>減点されやすい所</b>${rich(p.trap)}</p></div>${p.alt ? `<div class="gd"><p><b>別解・見方</b>${rich(p.alt)}</p></div>` : ''}<div class="keyp"><b>この問題の核心</b><p>${rich(p.key)}</p></div>`;
/** ほかのAIや先生に採点を頼むための文 */
const request = p => `次の数学の問題に、私が書いた答案(このあと写真で送ります)を、大学入試の採点者として採点してください。採点基準の項目ごとに点をつけ、合計(20点満点)、減点した理由、書き直すとよい所を教えてください。基準と違う解き方でも、正しければ同じ配点で認めてください。\n\n【問題】${p.title}\n${p.q ? p.q + '\n' : ''}${p.parts.map((x, i) => `(${i + 1}) ${x.q}`).join('\n')}\n\n【採点基準】\n${p.parts.map((x, i) => `(${i + 1})\n${x.rub.map(([n, t]) => `・${n}点：${t}`).join('\n')}${x.ans.length ? `\n答え：${x.ans.map(a => `${a[0]} $${a[1]}$`).join('、')}` : ''}`).join('\n')}`;

/* ---------- 大問1題 ---------- */
export function open(el, id) {
  const p = NIJI_BY_ID[id]; if (!p) return list(el); X = { p, el, hint: 0, ans: false, sol: false, rub: p.parts.map(x => x.rub.map(() => 0)), sec: 0, saved: false }; draw(); run();
}
function run() { clearInterval(tick); tick = setInterval(() => { const c = $('#njc'); if (!c) { clearInterval(tick); return; } if (document.hidden) return; if (location.hash.startsWith('#n-')) { if (!X.sol) X.sec++; c.textContent = fmtTime(X.sec); c.classList.toggle('low', X.sec > X.p.min * 60); } else mockTick(c); }, 1000); }
function draw() {
  const { p, el, hint, ans, sol, rub, saved } = X, r = rec(p.id), L = NIJI.filter(x => x.th === p.th), nx = L[L.indexOf(p) + 1];
  el.innerHTML = bar('niji', esc(THEME[p.th].name), `${esc(p.title)}<small>${'★'.repeat(p.star)}　20点　目安${p.min}分${r ? `　これまでの最高 ${r.best}点` : ''}</small>`, clock.replace('0:00', fmtTime(X.sec))) + `<div class="wrap nj l-${THEME[p.th].line}"><div class="r2c"><div>${ques(p)}
    <div id="njh">${p.hints.slice(0, hint).map((t, i) => `<div class="hint"><b>方針${i + 1}</b><div>${rich(t)}</div></div>`).join('')}</div>${ans || sol ? `<section><h2>答え</h2>${answers(p)}</section>` : ''}
    ${sol ? '' : `<div class="row">${hint < p.hints.length ? `<button class="btn" data-nj="hint">方針のヒント ${hint}/${p.hints.length}</button>` : ''}${ans ? '' : '<button class="btn" data-nj="ans">答えだけ見る</button>'}<button class="btn pri" data-nj="sol">模範答案と採点へ</button></div><p class="lead">紙に答案を書いてから開きましょう。考える時間の目安は${p.min}分です。</p>`}</div>
    <div>${sol ? `<h2>模範答案と採点</h2>${model(p, rub, 'one')}<div class="njsum"><b><span id="njp">${score(p, rub)}</span><small>/20点</small></b><button class="btn pri" data-nj="save" ${saved ? 'disabled' : ''}>${saved ? '記録しました' : 'この点で記録する'}</button></div><div class="row"><button class="btn" data-nj="ask">AIに採点を頼む文をコピー</button><button class="btn" data-nj="again">もう一度解く</button>${nx ? `<a class="btn" href="#n-${nx.id}">次の大問</a>` : ''}<a class="btn" href="#u-${p.unit}">単元の解説</a></div><p class="lead">コピーした文を Claude などのAIに貼り、答案の写真をそえると、同じ基準で見てもらえます。AIの採点はまちがえることもあります。</p>` : ''}</div></div></div>`;
}

/* ---------- 模試 ---------- */
let M = null;
function load() { if (M) return M; try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); M = m && m.ids?.length && m.ids.every(i => NIJI_BY_ID[i]) && NMOCKS.some(x => x.id === m.m) ? m : null; } catch { M = null; } return M; }
const keep = () => { try { M ? localStorage.setItem(KEY, JSON.stringify(M)) : localStorage.removeItem(KEY); } catch { /* 保存できない環境でも続ける */ } };
const total = () => { const m = NMOCKS.find(x => x.id === M.m); return Math.round(M.ids.reduce((a, i, k) => a + score(NIJI_BY_ID[i], M.rub[k]), 0) * m.each / 20); };
export async function startMock(id, go) {
  const m = NMOCKS.find(x => x.id === id), old = load(); if (!m || !await ask(old && !old.saved ? `途中の「${old.name}」は消えます。${m.name}を始めますか?` : `${m.name}：${m.n}題・${m.min}分・${m.full}点。紙と時計を用意して始めますか?`, '始める')) return;
  const L = makeNiji(m, newSeed(), st().nj || {}), now = Date.now(); M = { m: id, name: m.name, ids: L.map(p => p.id), start: now, end: now + m.min * 6e4, done: 0, saved: 0, rub: L.map(p => p.parts.map(x => x.rub.map(() => 0))) }; keep(); go('nmock');
}
function mockTick(c) { if (!M || M.done) return; const s = Math.max(0, Math.round((M.end - Date.now()) / 1000)); c.textContent = fmtTime(s); c.classList.toggle('low', s < 600); if (!s) { toast('時間になりました'); finish(); mock($('#main')); } }
const finish = () => { M.done = Math.min(Date.now(), M.end); keep(); };
export function mock(el) {
  if (!load()) return list(el); const m = NMOCKS.find(x => x.id === M.m), left = Math.max(0, (M.end - Date.now()) / 1000); if (!M.done && !left) finish();
  el.innerHTML = bar('niji', '二次型の模試', `${m.name}<small>${m.n}題・${m.min}分・${m.full}点</small>`, M.done ? '' : clock.replace('0:00', fmtTime(left))) + `<div class="wrap nj">${M.done ? `<div class="njsum top"><b><span id="njp">${total()}</span><small>/${m.full}点</small></b><button class="btn pri" data-nj="msave" ${M.saved ? 'disabled' : ''}>${M.saved ? '記録しました' : 'この点で記録する'}</button></div><p class="lead">1題ずつ開いて、書けていた項目にチェックを入れます。</p>` : ''}
    ${M.ids.map((id, k) => { const p = NIJI_BY_ID[id]; return `<section class="njm l-${THEME[p.th].line}"><h2>第${k + 1}問<small>${m.each}点</small></h2>${ques(p)}${M.done ? `<details><summary>模範答案と採点　<b data-njk="${k}">${score(p, M.rub[k])}</b>/20</summary>${answers(p)}${model(p, M.rub[k], String(k))}</details>` : ''}</section>`; }).join('')}
    <div class="row">${M.done ? '<a class="btn" href="#niji">一覧へ</a>' : '<button class="btn pri" data-nj="end">終了して自己採点へ</button>'}</div>${m.each !== 20 && M.done ? `<p class="lead">1題20点で採点し、${m.each}点満点に直して合計しています。</p>` : ''}</div>`;
  run();
}

/* ---------- 操作 ---------- */
export async function click(d, el, go) {
  const [a, b] = d.nj.split('|'), y = scrollY;
  if (a === 'th') { th = b; list(el); scrollTo(0, y); } else if (a === 'mock') startMock(b, go);
  else if (a === 'hint') { X.hint++; draw(); scrollTo(0, y); } else if (a === 'ans') { X.ans = true; draw(); scrollTo(0, y); }
  else if (a === 'sol') { X.sol = true; draw(); $('.nj h2 ~ .njs', el)?.closest('.r2c > div').scrollIntoView({ block: 'start' }); } else if (a === 'again') { open(el, X.p.id); scrollTo(0, 0); }
  else if (a === 'save') { const s = score(X.p, X.rub); store.niji(X.p.id, s, X.rub, X.sec); X.saved = true; draw(); scrollTo(0, y); toast(s >= 16 ? '合格点です。記録しました' : '記録しました。1週間あけて解き直しましょう'); }
  else if (a === 'ask') copy(request(X.p));
  else if (a === 'end') { if (await ask('終了して自己採点に進みますか? 時計にはもどれません。', '終了する', '続ける')) { finish(); mock(el); scrollTo(0, 0); } }
  else if (a === 'msave') { const m = NMOCKS.find(x => x.id === M.m), sec = Math.round((M.done - M.start) / 1000); M.ids.forEach((id, k) => store.niji(id, score(NIJI_BY_ID[id], M.rub[k]), M.rub[k], Math.round(sec / M.ids.length))); store.addMock({ name: m.name, score: total(), max: m.full, sec }); M.saved = 1; keep(); mock(el); scrollTo(0, 0); toast('得点を記録に残しました'); }
  else if (a === 'jall') jhsTest(UNITS.filter(jhsU)); else if (a === 'jg') jhsTest(UNITS.filter(u => u.grade === b), 2); else if (a === 'jweak') jhsWeak();
}
export function change(e) {
  const d = e.target.dataset?.njr; if (!d) return; const [k, i, j] = d.split('|'), on = e.target.checked ? 1 : 0;
  if (k === 'one') { X.rub[i][j] = on; X.saved = false; $('#njp').textContent = score(X.p, X.rub); const b = $('[data-nj=save]'); b.disabled = false; b.textContent = 'この点で記録する'; }
  else { M.rub[k][i][j] = on; keep(); $(`[data-njk="${k}"]`).textContent = score(NIJI_BY_ID[M.ids[k]], M.rub[k]); $('#njp').textContent = total(); }
}

/* ---------- 中学の総点検 ---------- */
const jhsU = u => u.grade.startsWith('中'), pick = a => a[Math.floor(Math.random() * a.length)];
/** その単元を土台にしている高校の単元 */
const USE = { signed: 'numexpr integer', letters: 'numexpr seq', lineq: 'numexpr quadfn', prop: 'quadfn coord', plane: 'geom trig2', solid: 'trig1 vecs', data1: 'data stat', exprcalc: 'numexpr proof', simul: 'coord vec', linfn: 'quadfn coord', parallel: 'geom set', quad4: 'geom vec', prob2: 'count prob', boxplot: 'data', factor: 'numexpr integer', root: 'numexpr set', quadeq: 'quadfn complex', parab: 'quadfn int', similar: 'geom vec', circle: 'geom coord', pythag: 'trig1 coord', sample: 'stat' };
const uses = u => (USE[u.id] || '').split(' ').map(x => UNIT['h-' + x]).filter(Boolean);
const jhsTest = (U, n = 1) => { const items = U.flatMap(u => { const f = l => unitKeys(u).filter(k => GEN[k].g.lv === l), A = n > 1 ? [f(1), f(2)] : [f(2).length ? f(2) : f(1)]; return A.filter(x => x.length).map(x => ({ k: pick(x), seed: newSeed() })); }); player.start({ mode: 'mock', title: n > 1 ? `${U[0].grade}の点検` : '中学の総点検', back: 'jhs', limit: items.length * 150, items }); };
const weakU = () => UNITS.filter(jhsU).filter(u => { const l = store.level(u); return l > 0 && l < 3; }).sort((a, b) => store.mastery(a).m - store.mastery(b).m);
function jhsWeak() { const U = weakU().slice(0, 5); if (!U.length) return toast('先に総点検を受けると、弱い単元がわかります'); player.start({ title: '中学の復習', back: 'jhs', items: U.flatMap(u => { const S = st().skills, ks = unitKeys(u).filter(k => GEN[k].g.lv <= 2).sort((a, b) => (S[a]?.s ?? .5) - (S[b]?.s ?? .5)).slice(0, 2); return ks.map(k => ({ k, seed: newSeed() })); }) }); }
export function jhs(el) {
  const U = UNITS.filter(jhsU), G = ['中1', '中2', '中3'], ok = U.filter(u => store.level(u) === 3).length, w = weakU();
  el.innerHTML = head('中学の総点検', `中1から中3の${U.length}単元。抜けを見つけて、そこだけ直す`) + `<div class="wrap">
    <div class="row"><button class="btn pri" data-nj="jall">全単元を1問ずつ点検(${U.length}問)</button>${w.length ? `<button class="btn" data-nj="jweak">弱い単元をまとめて復習</button>` : ''}</div><div class="chips">${G.map(g => `<button class="chip" data-nj="jg|${g}">${g}だけ点検</button>`).join('')}<a class="chip" href="#proof">中学の証明</a></div>
    <p class="lead">定着した単元 ${ok}/${U.length}。${w.length ? `いま弱いのは、${w.slice(0, 3).map(u => esc(u.name)).join('、')}です。` : '点検を受けると、弱い単元が先に復習に出ます。'}</p>
    ${G.map(g => `<section><h2>${g}</h2><ul class="jl">${U.filter(u => u.grade === g).map(u => { const h = uses(u); return `<li><a href="#u-${u.id}" class="l-${u.line}"><i class="st s${store.level(u)}"></i><b>${esc(u.name)}</b><span>${h.length ? '高校では　' + h.map(x => esc(x.name)).join('、') : LINES[u.line]}</span></a><button class="btn" data-start="${u.id}">解く</button></li>`; }).join('')}</ul></section>`).join('')}</div>`;
}
