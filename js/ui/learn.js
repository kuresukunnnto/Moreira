// はじめから学ぶ: 読む→例でたしかめる→その場で確認、を1回ずつ進める画面
import { $, $$, esc, rich, icon } from './dom.js';
import { UNIT, UNITS, GRADES, GEN } from '../core/bank.js';
import { LEARN, FIGS, LESSON } from '../data/learn/index.js';
import { order } from '../core/lesson.js';
import { grade } from '../core/expr.js';
import * as store from '../core/store.js';
export const lessons = id => LEARN[id] || [];
const done = id => !!store.state().ls?.[id];
export const doneIn = id => lessons(id).filter(l => done(l.id)).length;
/** つぎに読む回。全部読んだら null */
export const nextLesson = id => lessons(id).find(l => !done(l.id)) || null;
const href = l => `l-${l.u}-${l.no}`;
export const COUNT = Object.keys(LESSON).length;
export const doneCount = () => Object.keys(store.state().ls || {}).filter(k => LESSON[k]).length;
const asks = l => l.b.filter(b => b.k === 'q' || b.k === 'n').length;

/** 単元のページに出す、回の一覧 */
export function listHTML(id) {
  const L = lessons(id), n = nextLesson(id);
  return `<section><p class="lead">はじめて習う人のための説明です。上から順に読めば、問題が解けるところまで進めます。</p>${n ? `<div class="row"><button class="btn pri" data-go="${href(n)}">${n.no > 1 ? `${n.no}回めから続ける` : '1回めを読む'}</button></div>` : ''}<ol class="lsl">${L.map(l => `<li><a href="#${href(l)}" class="${done(l.id) ? 'dn' : ''}"><span class="exn">${l.no}</span><div><b>${esc(l.t)}</b><small>${esc(l.aim)}</small></div><em>${done(l.id) ? '済' : ''}</em></a></li>`).join('')}</ol></section>`;
}
/** 全単元の一覧 */
export function index(el, head) {
  const g0 = store.state().settings.grade;
  el.innerHTML = head('はじめから学ぶ', `全${COUNT}回のうち ${doneCount()}回を読みました`) + `<div class="wrap"><p class="lead">習っていない単元も、ここから読めば基礎から始められます。中1・中2は読む説明だけ、中3からは確認の問題つきです。</p>${GRADES.map(g => `<details class="fg" ${g === (g0 || '数I・A') ? 'open' : ''}><summary>${g}</summary><ul class="lsu">${UNITS.filter(u => u.grade === g).map(u => { const n = lessons(u.id).length, d = doneIn(u.id), x = nextLesson(u.id) || lessons(u.id)[0]; return `<li class="l-${u.line}"><a href="#u-${u.id}"><b>${esc(u.name)}</b><span class="mt" aria-hidden="true"><i style="width:${d / n * 100}%"></i></span><small>${d} / ${n}回</small></a><button class="btn" data-go="${href(x)}" aria-label="${esc(u.name)}の${x.no}回めを読む">${d === n ? '読み返す' : d ? '続き' : '読む'}</button></li>`; }).join('')}</ul></details>`).join('')}</div>`;
}

let cur = null, ok = {}, view = {};
const figOf = (l, n) => FIGS[l.u]?.[n];
function block(b, i, l) {
  if (b.k === 'p') return `<p>${rich(b.a)}</p>`;
  if (b.k === 'def') return `<div class="ldf"><b>${rich(b.a)}</b><p>${rich(b.b)}</p></div>`;
  if (b.k === 'pt') return `<div class="lpt">${rich(b.a)}</div>`;
  if (b.k === 'ng') return `<div class="lng"><p><i>×</i><span>${rich(b.a)}</span></p><p><i>○</i><span>${rich(b.b)}</span></p></div>`;
  if (b.k === 'why') return `<details class="lwy"><summary>${rich(b.a)}</summary><p>${rich(b.b)}</p></details>`;
  if (b.k === 'tb') return `<div class="ktb"><table>${b.r.map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  if (b.k === 'fig') { const f = figOf(l, b.a), m = f && typeof f === 'object'; return `<figure class="lfg">${m ? `<div data-mv="${esc(b.a)}"><div class="mvf"></div>${f.s.map(([n, a, z, st, v], j) => `<label class="sl"><i>${esc(n)}</i><input type="range" min="${a}" max="${z}" step="${st}" value="${v}" data-j="${j}"><output>${v}</output></label>`).join('')}<p class="mvt" role="status"></p></div>` : f()}${b.b ? `<figcaption>${rich(b.b)}</figcaption>` : ''}</figure>`; }
  if (b.k === 'ex') return `<section class="lex"><h3>例</h3><div class="q">${rich(b.q)}</div><ol class="steps">${b.s.map((s, j) => `<li ${asks(l) && j > 0 ? 'hidden' : ''}>${rich(s)}</li>`).join('')}</ol>${asks(l) && b.s.length > 1 ? `<div class="row"><button class="btn" data-lx="next">つぎの行を見る</button><button class="lkb" data-lx="all">全部見る</button></div>` : ''}</section>`;
  const head = `<h3>たしかめ</h3><div class="q">${rich(b.q)}</div>`, tail = `<div class="lan" role="status"></div><div class="lae" hidden>${rich(b.e)}</div>`;
  if (b.k === 'q') return `<section class="lqs" data-q="${i}">${head}<div class="choices">${order(b).map(j => `<button type="button" class="choice" data-lc="${j}">${rich(b.o[j])}</button>`).join('')}</div>${tail}</section>`;
  return `<section class="lqs" data-q="${i}">${head}<form class="lin"><label><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="答え" placeholder="答え"></label>${b.u ? `<span class="unit">${esc(b.u)}</span>` : ''}<button class="btn">答え合わせ</button></form>${tail}</section>`;
}
export function open(el, key, topbar) {
  const i = key.lastIndexOf('-'), id = key.slice(0, i), L = lessons(id), l = L[+key.slice(i + 1) - 1]; if (!l) { location.hash = '#learn'; return; }
  const u = UNIT[id]; cur = l; ok = {}; const nx = L[l.no];
  el.innerHTML = `<div class="hero slim"><div class="wrap">${topbar('')}<p class="exh"><span>${esc(u.name)}　${l.no} / ${L.length}回</span>${esc(l.t)}<small>${esc(l.aim)}</small></p></div></div><div class="pbar lpb l-${u.line}"><i style="width:${l.no / L.length * 100}%"></i></div>
  <article class="wrap ls l-${u.line}">${l.no === 1 && u.pre.length ? `<p class="pre">わからなくなったら戻る単元：${u.pre.map(x => `<a href="#u-${x}">${esc(UNIT[x].name)}</a>`).join('')}</p>` : ''}${l.b.map((b, j) => block(b, j, l)).join('')}
  <footer class="lft">${l.gens.length ? `<div class="tiles">${l.gens.map(k => `<button class="tile" data-skill="${k}"><b>${esc(GEN[k].g.name)}</b><span>数字を変えて練習する</span></button>`).join('')}</div>` : ''}<div class="row c"><button class="btn pri" data-lend="${nx ? href(nx) : 'u-' + id}">${nx ? `読み終えた。${nx.no}回めへ` : '読み終えた。単元のページへ'}</button></div></footer>
  <nav class="pn">${l.no > 1 ? `<a href="#${href(L[l.no - 2])}">${icon('left')}<span>${esc(L[l.no - 2].t)}</span></a>` : '<span></span>'}<a href="#u-${id}"><span>${esc(u.name)}の目次</span>${icon('right')}</a></nav></article>`;
  $$('[data-mv]', el).forEach(d => { const f = figOf(l, d.dataset.mv), I = $$('input', d), draw = () => { const v = I.map(x => +x.value), r = f.f(...v); $('.mvf', d).innerHTML = r.fig; $('.mvt', d).innerHTML = rich(r.t || ''); I.forEach((x, j) => x.nextElementSibling.textContent = f.s[j][5] ? f.s[j][5](v[j]) : String(v[j]).replace('-', '−')); }; d.oninput = draw; draw(); });
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lx) { const s = b.closest('.lex'), h = $$('li[hidden]', s); (b.dataset.lx === 'all' ? h : h.slice(0, 1)).forEach(x => x.hidden = false); if (!$('li[hidden]', s)) b.parentElement.remove(); }
    else if (b.dataset.lc !== undefined) { const s = b.closest('.lqs'); if (s.classList.contains('end')) return; const good = b.dataset.lc === '0'; b.setAttribute('aria-pressed', 'true'); $$('.choice', s).forEach(x => { if (x.dataset.lc === '0') x.classList.add('ok'); else if (x === b) x.classList.add('ng'); x.disabled = true; }); mark(s, good, good ? '正解です。' : 'おしい。正しい答えは緑の枠です。', true); }
    else if (b.dataset.lend) { const n = asks(l); store.learn(l.id, Object.values(ok).filter(Boolean).length, n); location.hash = '#' + b.dataset.lend; }
  };
  el.onsubmit = e => {
    e.preventDefault(); const s = e.target.closest('.lqs'), b = l.b[+s.dataset.q], r = grade($('input', s).value, { ans: b.a, form: 'any' }), v = s.dataset.t = +(s.dataset.t || 0) + (r.r === 'err' ? 0 : 1);
    if (r.r === 'err') return mark(s, null, r.msg); const good = r.r === 'ok' || r.r === 'near'; if (good || v >= 2) { $('input', s).disabled = true; $('.btn', s).disabled = true; } mark(s, good, good ? '正解です。' : v >= 2 ? '下の説明を読んで、どこでずれたか確かめましょう。' : 'もう一度考えてみましょう。', good || v >= 2);
  };
}
function mark(s, good, msg, end = false) { const a = $('.lan', s); a.textContent = msg; a.className = 'lan ' + (good ? 'ok' : good === false ? 'ng' : ''); if (good !== null && ok[s.dataset.q] === undefined) ok[s.dataset.q] = good; if (end) { s.classList.add('end'); $('.lae', s).hidden = false; } }
export const found = q => { const L = Object.values(LESSON).filter(l => l.t.includes(q) || l.aim.includes(q) || l.b.some(b => b.k === 'def' && b.a.includes(q))).slice(0, 12); return L.length ? `<section><h2>はじめから学ぶ</h2><ol class="lsl">${L.map(l => `<li><a href="#${href(l)}"><span class="exn">${l.no}</span><div><b>${esc(l.t)}</b><small>${esc(UNIT[l.u].name)}</small></div><em></em></a></li>`).join('')}</ol></section>` : ''; };
