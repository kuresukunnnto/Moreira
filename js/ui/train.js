// 弱点分析と、証明・記述の練習の画面
import { $, $$, esc, rich, icon, toast } from './dom.js';
import * as store from '../core/store.js';
import * as player from './player.js';
import * as WK from '../core/weak.js';
import { UNIT, GEN, LV, newSeed } from '../core/bank.js';
import { PROOF, PROOF_BY_ID, KIND } from '../data/proof.js';
const st = store.state, head = (t, d) => `<div class="phead"><div class="wrap"><h1>${t}</h1><p>${d}</p></div></div>`;
export const startWeak = (back = 'weak', plan) => { const L = WK.drill(8); if (!L.length) { toast('まだ弱点が見つかっていません'); return; } player.start({ title: '弱点つぶし', back, plan, items: L.map(k => ({ k, seed: newSeed() })) }); };

/* ---------- 弱点分析 ---------- */
export function weak(el) {
  const R = WK.ranking(), C = WK.causes(), U = WK.units().slice(0, 4), n = (st().miss || []).length, tot = Object.keys(st().skills).length;
  el.innerHTML = head('弱点分析', 'まちがえ方と定着度から、次に解く問題を選びます') + `<div class="wrap">${!tot ? `<p class="empty">問題を解くと、ここに弱点が出ます。まずは実力診断から始めるのが近道です。</p><div class="row"><button class="btn pri" data-act="diag">実力診断を受ける</button></div>` : `
    <div class="row"><button class="btn pri" data-act="weakgo" ${R.length ? '' : 'disabled'}>弱点つぶしを始める</button><button class="btn" data-act="diag">実力診断</button></div>
    <section><h2>つまずき方<small>${n ? `最近のまちがい${n}件から` : ''}</small></h2>${C.length ? `<div class="bars">${C.map(x => `<div class="bar"><span>${WK.CAUSE[x.c][0]}</span><i><b style="width:${x.p * 100}%"></b></i><em>${Math.round(x.p * 100)}%</em></div>`).join('')}</div><div class="gd warn"><p><b>「${WK.CAUSE[C[0].c][0]}」が多いとき</b>${WK.CAUSE[C[0].c][1]}</p></div>` : '<p class="lead">まちがえた問題の解説で、つまずいた理由を選ぶと、傾向がたまっていきます。</p>'}</section>
    <section><h2>弱い単元</h2>${U.length ? `<ul class="wku">${U.map(x => `<li class="l-${x.u.line}"><a href="#u-${x.u.id}"><b>${esc(x.u.name)}</b></a><p>${x.L.slice(0, 3).map(y => esc(y.g.name)).join('、')}</p>${x.root ? `<p class="rt0">手前の<a href="#u-${x.root}">${esc(UNIT[x.root].name)}</a>から直すと早いです</p>` : ''}</li>`).join('')}</ul>` : '<p class="lead">いまのところ、目立った弱点はありません。発展や難関の問題に進みましょう。</p>'}</section>
    ${R.length ? `<section><h2>弱い型</h2><ul class="skills">${R.slice(0, 10).map(x => `<li><button data-skill="${x.k}"><span class="lvt v${x.g.lv}">${LV[x.g.lv]}</span><b>${esc(x.g.name)}</b><span class="mt" aria-label="定着度${Math.round(x.s * 100)}%"><i style="width:${x.s * 100}%"></i></span><em>${Math.round(x.s * 100)}%</em></button></li>`).join('')}</ul><p class="lead">3週間前のまちがいは、重みを半分にして数えています。正解が続けば、自然に一覧から消えます。</p></section>` : ''}`}</div>`;
}

/* ---------- 証明・記述 ---------- */
let kind = 'fill', P = null;
const best = id => st().prf?.[id]?.s ?? null;
export function list(el) {
  const g = st().settings.grade || '', L = PROOF.filter(p => p.kind === kind).sort((a, b) => (g.startsWith('数') ? 1 : -1) * ((a.set === 'hs' ? 0 : 1) - (b.set === 'hs' ? 0 : 1)));
  el.innerHTML = head('証明・記述', '答えだけでなく、書き方で点を落とさないための練習') + `<div class="tabs stick" role="tablist">${Object.entries(KIND).map(([k, [n]]) => `<button role="tab" data-pk="${k}" aria-selected="${k === kind}">${n}</button>`).join('')}</div><div class="wrap"><p class="lead">${KIND[kind][1]}</p><ul class="hard">${L.map(p => { const b = best(p.id); return `<li><a href="#pr-${p.id}" class="l-${UNIT[p.unit].line}"><span class="stars">${p.set === 'hs' ? '高校' : '中学'}</span><b>${rich(p.title)}</b><span class="hm">${esc(UNIT[p.unit].name)}</span><em class="${b === 1 ? 'ok' : 'mid'}">${b === null ? '' : b === 1 ? '○' : '△'}</em></a></li>`; }).join('')}</ul>
    <section><h2>減点されない答案の約束</h2><ul class="ngl ok g2">${['文字を使う前に「nを整数とする」と説明する', '等しいと書くたびに、理由(仮定・共通・対頂角など)をそえる', '合同条件・相似条件は、覚えたとおりの言葉で書く', '0でわる可能性がないか、わる前に確かめる', '文字を消したら、残った文字の範囲を書く', '最後に「よって」で、聞かれたことに答える'].map(t => `<li>${t}</li>`).join('')}</ul></section></div>`;
}
const shuf = n => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function open(el, id) {
  const p = PROOF_BY_ID[id]; if (!p) return list(el); kind = p.kind;
  P = { p, el, sel: [], cur: 0, done: false, bad: 0, ord: p.kind === 'fill' ? p.opts.map(o => shuf(o.length)) : p.kind === 'order' ? shuf(p.lines.length + p.extra.length) : shuf(3) }; if (p.kind === 'order' && P.ord.every((x, i) => x === i)) P.ord.reverse(); draw();
}
const all = p => [...p.lines, ...p.extra];
function draw() {
  const { p, el, sel, done } = P, L = PROOF.filter(x => x.kind === p.kind && x.set === p.set), nx = L[L.indexOf(p) + 1]; let b = '';
  if (p.kind === 'fill') {
    const bl = i => { const v = sel[i]; return `<button class="blk ${v === undefined ? '' : v === 0 ? done ? 'ok' : 'on' : done ? 'ng' : 'on'} ${!done && P.cur === i ? 'cur' : ''}" data-pb="${i}">${v === undefined ? 'アイウエオカ'[i] : rich(p.opts[i][done ? 0 : v])}</button>`; };
    b = `<div class="ansheet">${p.body.map(t => `<p>${t.split(/(\{\d\})/).map(s => /^\{\d\}$/.test(s) ? bl(+s[1]) : rich(s)).join('')}</p>`).join('')}</div>${done ? '' : `<p class="fl0">${'アイウエオカ'[P.cur]} に入るもの</p><div class="choices one">${P.ord[P.cur].map(j => `<button class="choice" data-po="${j}" aria-pressed="${sel[P.cur] === j}">${rich(p.opts[P.cur][j])}</button>`).join('')}</div>`}`;
  } else if (p.kind === 'order') {
    const A = all(p), rest = P.ord.filter(i => !sel.includes(i));
    b = `<ol class="ansheet ordl">${(done ? p.lines.map((_, i) => i) : sel).map((i, k) => `<li>${done ? rich(A[i]) : `<button data-pu="${k}" aria-label="${k + 1}番目から外す">${rich(A[i])}</button>`}</li>`).join('') || '<li class="emp">下の文を、正しい順に押していきます</li>'}</ol>${done ? '' : `<div class="choices one">${rest.map(i => `<button class="choice" data-pa="${i}">${rich(A[i])}</button>`).join('')}</div>${p.extra.length ? '<p class="lead">使わない文が1つまざっています。</p>' : ''}`}`;
  } else {
    b = `<ol class="ansheet ordl">${p.lines.map((t, i) => `<li class="${done && i === p.bad ? 'badl' : ''}"><button data-pl2="${i}" aria-pressed="${sel[0] === i}">${rich(t)}</button></li>`).join('')}</ol>${done ? '' : sel[0] === undefined ? '<p class="lead">減点される行を1つ押してください。</p>' : `<p class="fl0">減点の理由は?</p><div class="choices one">${P.ord.map(j => `<button class="choice" data-pw="${j}" aria-pressed="${sel[1] === j}">${rich(p.why[j])}</button>`).join('')}</div>`}`;
  }
  const can = p.kind === 'fill' ? p.opts.every((_, i) => sel[i] !== undefined) : p.kind === 'order' ? sel.length === p.lines.length : sel[0] !== undefined && sel[1] !== undefined;
  el.innerHTML = `<div class="hero slim uh1"><div class="wrap"><div class="brand"><button class="ib" data-go="proof" aria-label="一覧へ">${icon('back')}</button><b>${KIND[p.kind][0]}　${rich(p.title)}</b></div></div></div><div class="wrap prf l-${UNIT[p.unit].line}"><div class="r2c"><div><div class="q">${rich(p.q)}</div><div id="pmsg" role="status">${P.msg || ''}</div>${done ? `<div class="sol"><p class="verdict ${P.bad ? '' : 'ok'}">${P.bad ? '見直して完成' : '1回で正解'}</p>${p.kind === 'fix' ? `<div class="gd"><p><b>減点の理由</b>${rich(p.why[0])}</p><p><b>直すなら</b>${rich(p.better)}</p></div>` : ''}<div class="keyp"><b>採点者が見るところ</b><p>${rich(p.note)}</p></div></div>` : ''}</div><div>${b}<div class="row">${done ? `<button class="btn" data-pre="${p.id}">もう一度</button>${nx ? `<a class="btn pri" href="#pr-${nx.id}">次の問題</a>` : '<a class="btn pri" href="#proof">一覧へ</a>'}` : `<button class="btn" data-pgive>答えを見る</button><button class="btn pri" data-pchk ${can ? '' : 'disabled'}>確かめる</button>`}</div></div></div></div>`;
}
const fin = s => { P.done = true; P.msg = ''; store.proof(P.p.id, s); };
export function click(d, el) {
  if (d.pk) { kind = d.pk; list(el); return; } if (d.pre) { open(el, d.pre); return; } if (!P) return; const { p, sel } = P, y = scrollY;
  if (d.pb !== undefined) { if (!P.done) P.cur = +d.pb; } else if (d.po !== undefined) { sel[P.cur] = +d.po; const n = p.opts.findIndex((_, i) => sel[i] === undefined); if (n >= 0) P.cur = n; P.msg = ''; }
  else if (d.pa !== undefined) { if (sel.length < p.lines.length) sel.push(+d.pa); P.msg = ''; } else if (d.pu !== undefined) { sel.splice(+d.pu, 1); P.msg = ''; }
  else if (d.pl2 !== undefined) { if (!P.done) { sel[0] = +d.pl2; P.msg = ''; } } else if (d.pw !== undefined) { sel[1] = +d.pw; P.msg = ''; }
  else if (d.pgive !== undefined) { P.bad = 9; if (p.kind === 'fill') P.sel = p.opts.map(() => 0); fin(0); }
  else if (d.pchk !== undefined) {
    let m = ''; if (p.kind === 'fill') { const n = p.opts.filter((_, i) => sel[i] !== 0).length; if (n) { m = `${n}か所ちがいます。前後の文とのつながりを確かめてください。`; P.cur = p.opts.findIndex((_, i) => sel[i] !== 0); } }
    else if (p.kind === 'order') { const i = sel.findIndex((v, k) => v !== k); if (i >= 0) m = sel[i] >= p.lines.length ? `${i + 1}番目の文は使いません。これから示すことを、先に使っています。` : `${i + 1}番目がちがいます。その文を書くために、先に言っておくことはありませんか。`; }
    else m = sel[0] !== p.bad ? 'その行は正しく書けています。別の行を見直してください。' : sel[1] !== 0 ? '行は合っています。理由をもう一度考えてください。' : '';
    if (m) { P.bad++; P.msg = `<p class="pmsg ng">${m}</p>`; } else fin(P.bad ? .5 : 1);
  }
  draw(); if (P.done || d.pchk !== undefined) scrollTo(0, 0); else scrollTo(0, y);
}
export const isProof = d => ['pk', 'pre', 'pb', 'po', 'pa', 'pu', 'pl2', 'pw', 'pgive', 'pchk'].some(k => d[k] !== undefined);
export const doneCount = () => PROOF.filter(p => best(p.id) === 1).length;
export const COUNT = PROOF.length;
