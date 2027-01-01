// 受験計画と問題集の画面
import { $, $$, esc, icon, toast, ask, tabs, tabOf, setTab } from './dom.js';
import * as store from '../core/store.js';
import * as player from './player.js';
import { UNITS, UNIT, GRADES, EXNO, WAZA_BY_ID, HARD_BY_ID, HARD, LINES, MOCKS } from '../core/bank.js';
import { BOOKS, pages, item, hardOf, bookCount, TOTAL } from '../core/book.js';
import * as PL from '../core/plan.js';
import * as share from '../core/share.js';
import { ready as weakReady } from '../core/weak.js';
import { startWeak } from './train.js';
import { NIJI_BY_ID } from '../data/niji.js';
import { UNIV, AREAS, DEPTS, DEPT, SCOPE, YEAR, CHECKED } from '../data/univ.js';
const st = store.state, no3 = n => String(n).padStart(3, '0'), W = '日月火水木金土', yd = s => { const d = PL.parseDay(s), y = d.getFullYear(); return `${y !== new Date().getFullYear() ? y + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日`; }, jd = s => { const d = PL.parseDay(s); return `${d.getMonth() + 1}月${d.getDate()}日(${W[d.getDay()]})`; }, hm = m => m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? `${Math.round(m % 60)}分` : ''}` : `${Math.round(m)}分`;
let F = null, edit = false, step = 0; // 入力中の設定
const TY = { read: '学ぶ', ex: '例題', book: '問題集', waza: '奥の手', hard: '難関演習', niji: '二次の記述', mock: '模試', past: '過去問', weak: '弱点' };

/** 課題の見出しと中身 */
function label(t) {
  const u = t.u && UNIT[t.u];
  if (t.type === 'weak') return ['弱点つぶし', 'まちがえ方から選んだ問題'];
  if (t.type === 'read') return [u.name, 'はじめから読んで、ポイントをつかむ'];
  if (t.type === 'ex') { const n = t.keys.map(k => EXNO[k]); return [u.name, `例題 ${n.map(no3).join('・')}`]; }
  if (t.type === 'book') return [u.name, `問題集「${BOOKS[t.b - 1].name}」${t.items.length}問`];
  if (t.type === 'waza') return [u.name, t.ids.map(i => WAZA_BY_ID[i].name).join('、')];
  if (t.type === 'niji') return [u.name, t.ids.map(i => NIJI_BY_ID[i].title).join('、')];
  if (t.type === 'hard') return [u.name, t.ids.map(i => HARD_BY_ID[i].title).join('、')];
  return [t.name, t.type === 'past' ? '時間を計って解き、直しまで' : 'アプリの模試'];
}
/** 横に並べる課題カード */
const tcard = (t, done) => { const [a, b] = label(t), u = t.u && UNIT[t.u]; return `<li class="tc ${done ? 'dn' : ''} ${u ? 'l-' + u.line : ''}"><p>${TY[t.type]}　${Math.round(t.min)}分</p><b>${esc(a)}</b><span>${esc(b)}</span><div>${done || t.type === 'past' ? '' : `<button class="btn pri" data-pgo="${t.id}">はじめる</button>`}<button class="ck" role="checkbox" aria-checked="${!!done}" data-pck="${t.id}" aria-label="${esc(a)}を${done ? 'まだにする' : '終わりにする'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6"/></svg></button></div></li>`; };
/** きょうの課題は、その日に最初に開いたときに決めて動かさない */
function today(s) {
  const P = st().plan, d = store.today(); if (P.today?.d !== d) { const x = s.days[0]; P.today = { d, ids: x && x.d === d ? x.items : [], f: x && x.d === d ? x.final : false }; store.setPlan(P); }
  if (P.today.w === undefined || (!P.today.w && weakReady())) { P.today.w = weakReady(); if (P.today.w) store.setPlan(P); }
  return [...P.today.ids.map(i => s.by[i]).filter(Boolean), ...(P.today.w ? [{ id: 'k:' + d, type: 'weak', min: 15 }] : [])];
}
const weekOf = (P, d = store.today()) => PL.finals(P.cfg).find(w => w.from <= d && d <= w.to);

/** Astrolabe の一括設定を写したことの知らせ */
function shareNote() {
  const h = share.news(); if (!h) return ''; const c = st().plan.cfg, d = PL.parseDay(c.exam);
  return `<div class="shn"><p><b>Astrolabeの設定を入れました</b><br>${esc(c.school || '本番')}(${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日)に合わせて、${h.was ? '計画を直しました。済んだ課題はそのままです。' : `計画をつくりました。学年は「${c.stage}」、学力は「${PL.LEVELS[c.level][0]}」にしてあります。ちがうときは、計画の「設定」で直してください。`}</p><div class="row"><button class="btn" data-pact="shok">閉じる</button><button class="btn" data-pact="shun">もとに戻す</button></div></div>`;
}
export function homeCard() {
  const P = st().plan; if (!P) return `<section class="plc"><a class="plno" href="#plan"><b>受験計画をつくる</b><span>志望校と受験日から逆算して、毎日やることを決めます</span>${icon('right')}</a></section>`;
  const s = PL.status(P), T = today(s), k = T.filter(t => !P.done[t.id]);
  return `<section class="plc"><h2>きょうの課題<small>${T.length ? `${T.length - k.length}/${T.length}　残り約${hm(k.reduce((a, t) => a + t.min, 0))}` : ''}</small><a href="#plan">${esc(P.cfg.school || TIERNAME(P.cfg))} あと${s.toExam}日</a></h2>${shareNote()}${k.length ? `<ul class="shelf tcs">${k.slice(0, 4).map(t => tcard(t, false)).join('')}</ul>` : `<p>${T.length ? 'きょうの分は終わりです。よくがんばりました。' : 'きょうは新しい課題がない日です。復習にあてましょう。'}</p>`}</section>`;
}
const TIERNAME = c => PL.TIERS[c.goal].find(t => t.id === c.tier)?.name || '受験';

/* ---------- 志望校 ---------- */
let uv = null; const md = s => { const [m, d] = s.split('-'); return `${m}月${d}日`; };
const pt = d => d.scope === 'ct' ? '共通テストの数学だけ' : d.sec?.p ? `数学${d.sec.p}点${d.sec.t ? ` / ${d.sec.t}点` : ''}${d.sec.min ? `　${d.sec.min}分` : ''}` : d.sec?.min ? `数学${d.sec.min}分` : '';
/** 志望校えらび。大学→学部の順に選ぶ */
function picker() {
  const T = F.tg || [];
  return `${T.length ? `<ul class="tgs">${T.map((i, n) => `<li><span>${n ? '併願' : '第一志望'}</span><b>${esc(DEPT[i].full)}</b><div>${n ? `<button type="button" data-ptop="${i}">第一志望にする</button>` : ''}<button type="button" data-ptg="${i}">外す</button></div></li>`).join('')}</ul>` : ''}
    <label class="fld">大学をさがす<input id="puq" class="sq" type="search" placeholder="例：横国、東大、早稲田" autocomplete="off"></label>
    <div id="puv">${AREAS.map(([a, n]) => `<div class="uar"><p class="fl0">${n}</p><div class="chips">${Object.entries(UNIV).filter(([, u]) => u[1] === a).map(([k, u]) => `<button type="button" class="chip" data-puv="${k}" data-q="${u[0]} ${u[2]}" aria-pressed="${uv === k}">${u[0].replace(/大学$/, '大')}</button>`).join('')}</div>${uv && UNIV[uv][1] === a ? `<ul class="dps" id="pdp">${DEPTS.filter(d => d.u === uv).map(d => `<li><button type="button" data-ptg="${d.id}" aria-pressed="${T.includes(d.id)}"><b>${esc(d.name)}</b><span>${d.date ? md(d.date) : '試験日は要項で'}${d.sel ? '　数学は選択' : ''}</span><span>${pt(d)}</span><small>${d.scope ? SCOPE[d.scope] : '範囲は要項で'}</small></button></li>`).join('')}</ul>` : ''}</div>`).join('')}</div><p class="lead" id="puno" hidden>一覧に見つかりません。下の欄に名前を書けば、そのまま計画を作れます。</p>`;
}
/** 選んだ志望校を、難しさ・受験日・学校名に反映する */
function applyTg() { const d = DEPT[F.tg[0]]; if (!d) { F.school = ''; return; } F.school = d.full; F.exam = PL.examOf(d, F.stage); F.auto = false; F.exAuto = true; const o = PL.TIERS.univ.map(t => t.id); F.tier = F.tg.map(i => DEPT[i].tier).sort((a, b) => o.indexOf(b) - o.indexOf(a))[0]; }
/** 志望校の情報(計画の画面) */
function goals(c) {
  const N = PL.need(c), X = PL.exams(c), y = PL.parseDay(c.exam).getFullYear(), hit = X.list.filter(x => x.hit), un = i => UNIT[i].name;
  if (!N.T.length) return c.goal === 'univ' ? '<section><p class="empty">志望校を選ぶと、試験日の並びと数学の範囲がここに出ます。</p><button class="btn" data-pact="edit">志望校を選ぶ</button></section>' : '';
  return `<section><h2>試験日の並び</h2><ol class="exs">${X.list.map(x => `<li class="${x.main ? 'mn' : ''} ${x.d < store.today() ? 'past' : ''}"><time>${jd(x.d)}</time><b>${esc(x.name)}</b>${x.main ? '<span>第一志望</span>' : ''}</li>`).join('')}</ol>${N.T.filter((t, i) => i && !t.date).map(t => `<p class="lead">${esc(t.full)}の試験日は、要項で確かめてください。</p>`).join('')}${hit.length ? `<p class="pmsg ng">${jd(hit[0].d)}は試験が重なっています。両方は受けられないことがあるので、日程を見直しましょう。</p>` : ''}<p class="lead">${X.est ? `${y}年の日付は、${YEAR}年度入試の日付から見積もった目安です。` : `${YEAR}年度入試の日付です。`}出願の前に、必ず大学の要項で確かめてください。</p></section>
    <section><h2>数学の試験</h2><ul class="tgc">${N.T.map((t, i) => { const p = t.sec?.p && t.sec.t ? t.sec.p / t.sec.t : 0; return `<li><p>${i ? '併願' : '第一志望'}</p><h3>${esc(t.full)}</h3><dl>${t.ct ? `<dt>共通テスト</dt><dd>${t.ct.m ? `数学${t.ct.m}点${t.ct.t ? ` / ${t.ct.t}点` : ''}` : '数学を使用'}${t.ct.n ? `<small>${t.ct.n}</small>` : ''}</dd>` : ''}<dt>大学の試験</dt><dd>${t.scope === 'ct' ? '数学の科目なし' : pt(t) || '配点は要項で'}${t.sel ? '<small>数学は選択科目</small>' : ''}</dd><dt>範囲</dt><dd>${t.scope ? SCOPE[t.scope] : '要項で確認'}</dd></dl>${p ? `<div class="shr"><i style="width:${p * 100}%"></i></div><p>大学の試験のうち、数学が${Math.round(p * 100)}%</p>` : ''}${t.note ? `<p>${esc(t.note)}</p>` : ''}<a href="${t.src}" target="_blank" rel="noopener">もとにした資料</a></li>`; }).join('')}</ul><p class="lead">${CHECKED}に調べた${YEAR}年度の情報です。配点や時間が書かれていない所は、確かめられなかった項目です。</p></section>
    <section><h2>計画への反映</h2><ul class="ngl">${N.three ? `<li>数III・Cが必要な志望校があります。数Cのベクトルはこのアプリで学べます。数IIIと複素数平面などはないので、${N.res ? '毎日の時間の3割をそのために空けてあります。教科書や別の問題集で進めてください。' : '別の教材で進めてください。'}</li>` : ''}${N.ct ? '<li>共通テストまでは共通テストの過去問を中心に、その後は大学の過去問に切りかえます。</li>' : '<li>共通テストを使わない組み合わせなので、仕上げは大学の過去問が中心です。</li>'}${N.light.length ? `<li>${N.light.map(un).join('と')}は、志望校の試験範囲に入っていないので、基礎だけにしました。</li>` : ''}${N.ia ? '<li>志望校の範囲に合わせて、数I・Aだけの計画にしました。</li>' : ''}<li>難しさは、選んだ学校のうちいちばん上の段階に合わせています。</li></ul></section>`;
}

/* ---------- 設定 ---------- */
function blank() { const g = st().settings.grade, stage = g?.startsWith('中') ? g : g === '数I・A' ? '高1' : g === '数II・B・C' ? '高2' : '中3', goal = stage.startsWith('中') ? 'hs' : 'univ', tier = goal === 'hs' ? 'h2' : 'u2'; return { goal, school: '', tier, stage, level: 1, exam: PL.defaultExam(goal, stage, tier), learned: PL.defaultLearned(stage), days: [0, 1, 2, 3, 4, 5, 6], wd: 60, hol: 120, pace: 'school', auto: true, exAuto: true }; }
const chip = (k, v, n, on) => `<button type="button" class="chip" data-pf="${k}" data-v="${esc(v)}" aria-pressed="${on}">${esc(n)}</button>`;
const mins = [0, 15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360];
function form(el) {
  F ||= st().plan && edit ? { ...st().plan.cfg, auto: false, exAuto: false } : blank(); const last = F.goal === 'hs' ? '中3' : '高3', young = PL.STAGE.indexOf(F.stage) < PL.STAGE.indexOf(last), stg = F.goal === 'hs' ? PL.STAGE.slice(0, 3) : PL.STAGE;
  el.innerHTML = `<div class="phead"><div class="wrap"><h1>受験計画</h1><p>${step + 1} / 4　${['目標', 'いまの自分', '習った範囲', '使える時間'][step]}</p><div class="steps4">${[0, 1, 2, 3].map(i => `<button data-pstep="${i}" class="${i <= step ? 'on' : ''}" aria-label="${i + 1}番目へ"></button>`).join('')}</div></div></div><div class="wrap pf">
    <section ${step === 0 ? '' : 'hidden'}><h2>目標</h2><div class="chips">${chip('goal', 'hs', '高校受験', F.goal === 'hs')}${chip('goal', 'univ', '大学受験', F.goal === 'univ')}</div>
      ${F.goal === 'univ' ? picker() : ''}<label class="fld" ${F.goal === 'univ' && F.tg?.length ? 'hidden' : ''}>${F.goal === 'univ' ? '一覧にない学校の名前' : '志望校'}<input id="pschool" class="sq" value="${esc(F.school)}" placeholder="${F.goal === 'hs' ? '例：県立○○高校' : '例：○○大学 経済学部'}" autocomplete="off"></label>
      <p class="fl0">学校の難しさ</p><div class="chips" id="ptier">${PL.TIERS[F.goal].map(t => chip('tier', t.id, t.name, F.tier === t.id)).join('')}</div><p class="lead" id="pguess">${F.goal === 'univ' && F.tg?.length ? '選んだ学校から決めた目安です。変えることもできます。' : F.auto && PL.guessTier(F.goal, F.school) ? '学校名からの目安です。ちがっていたら選び直してください。' : '分類は目安です。過去問を見て、近いものを選んでください。'}</p>
      <label class="fld">受験日<input type="date" id="pexam" class="sq" value="${F.exam}" min="${PL.iso(new Date(Date.now() + 864e5 * 3))}"></label><p class="lead">${F.goal === 'univ' && F.tg?.length && DEPT[F.tg[0]].date ? (PL.parseDay(F.exam).getFullYear() === YEAR ? `第一志望の${YEAR}年度の試験日です。出願の前に要項で確かめてください。` : `${YEAR}年度の試験日から見積もった目安です。要項が出たら直してください。`) : '最初の日付は、例年の時期からのおよその目安です。募集要項を見て、正しい日に直してください。'}</p></section>
    <section ${step === 1 ? '' : 'hidden'}><h2>いまの自分</h2><p class="fl0">学年</p><div class="chips">${stg.map(x => chip('stage', x, x, F.stage === x)).join('')}</div>
      <p class="fl0">数学の学力</p><div class="lvs">${PL.LEVELS.map(([a, b], i) => `<button type="button" data-pf="level" data-v="${i}" aria-pressed="${F.level === i}"><b>${a}</b><span>${b}</span></button>`).join('')}</div>
      </section><section class="lrn" ${step === 2 ? '' : 'hidden'}><h2>習い終わった単元</h2><p class="lead">学年から仮に選んであります。習った単元だけを濃い色にしてください。</p>${GRADES.map(g => { const L = PL.scope(F).filter(u => u.grade === g); return L.length ? `<div class="ug"><button type="button" class="chip g" data-pall="${g}">${g} すべて</button>${L.map(u => `<button type="button" class="chip l-${u.line}" data-pl="${u.id}" aria-pressed="${F.learned.includes(u.id)}">${esc(u.name)}</button>`).join('')}</div>` : ''; }).join('')}</section>
    <section ${step === 3 ? '' : 'hidden'}><h2>数学に使える時間</h2><p class="fl0">勉強する曜日</p><div class="chips wk">${[1, 2, 3, 4, 5, 6, 0].map(d => chip('day', d, W[d], F.days.includes(d))).join('')}</div>
      <div class="two"><label class="fld">平日1日<select id="pwd">${mins.map(m => `<option value="${m}" ${F.wd === m ? 'selected' : ''}>${m ? hm(m) : 'しない'}</option>`).join('')}</select></label><label class="fld">土日1日<select id="phol">${mins.map(m => `<option value="${m}" ${F.hol === m ? 'selected' : ''}>${m ? hm(m) : 'しない'}</option>`).join('')}</select></label></div>
      ${F.goal === 'univ' && PL.need(F).three && PL.STAGE.indexOf(F.stage) >= 4 ? `<p class="fl0">数IIIなどの勉強時間</p><div class="chips">${chip('res', '1', '3割を空けておく', F.res !== false)}${chip('res', '0', '別に時間をとる', F.res === false)}</div><p class="lead">志望校に必要な範囲のうち、数IIIと数Cの複素数平面などは、このアプリにありません。</p>` : ''}
      ${young ? `<p class="fl0">まだ習っていない範囲</p><div class="chips">${chip('pace', 'school', '学校の進度に合わせる', F.pace === 'school')}${chip('pace', 'free', 'どんどん先取りする', F.pace !== 'school')}</div>` : ''}</section>
    <div class="row fbtn">${step ? `<button class="btn" data-pstep="${step - 1}">戻る</button>` : st().plan ? '<button class="btn" data-pact="cancel">やめる</button>' : ''}${step < 3 ? `<button class="btn pri" data-pstep="${step + 1}">次へ</button>` : '<button class="btn pri" data-pact="make">計画をつくる</button>'}</div></div>`;
  const q = $('#puq'); if (q) q.oninput = () => { const v = q.value.trim(); let n = 0; $$('[data-puv]').forEach(b => { const on = !v || b.dataset.q.includes(v); b.hidden = !on; n += on; }); $$('.uar').forEach(a => { a.hidden = !$$('[data-puv]', a).some(b => !b.hidden); }); $('#puno').hidden = n > 0; };
}
const keep = () => { if ($('#pschool')) { if (!(F.goal === 'univ' && F.tg?.length)) F.school = $('#pschool').value.trim().slice(0, 40); F.exam = $('#pexam').value || F.exam; F.wd = +$('#pwd').value; F.hol = +$('#phol').value; } };

/* ---------- 計画 ---------- */
let mo = null;
function board(el) {
  const P = st().plan, c = P.cfg, s = PL.status(P), T = today(s), wk = PL.finals(c), nowW = weekOf(P), tier = TIERNAME(c), n = s.all.filter(t => t.type === 'book').reduce((a, t) => a + t.items.length, 0), nx = s.all.filter(t => t.type === 'ex').reduce((a, t) => a + t.keys.length, 0), nh = s.all.filter(t => t.type === 'hard').reduce((a, t) => a + t.ids.length, 0);
  const due = store.dueSkills().length + store.wrongList().length, msg = s.late ? `いまの時間では${hm(s.late)}ぶんの課題が入り切りません。1日の時間を増やすか、学校の難しさを見直しましょう。` : s.slack < 0 && c.q <= .13 ? `受験日までの時間が少ないので、いちばん大事な型だけにしぼりました。それでも仕上げ期間に${-s.slack}日ほど食い込みます。1日の時間を少し増やせると安心です。` : s.slack < 0 ? `予定より${-s.slack}日おくれています。きょうから組み直した計画を表示しています。` : c.q < .3 ? `時間が限られているので、大事な型にしぼった計画です。余裕があれば、単元ページから問題を足してください。` : s.slack > 21 ? `新しい課題は${s.slack}日の余裕をもって一巡します。空いた日は、×と△の例題と、まちがえた問題の2周目に使いましょう。` : `予定どおりです。仕上げ期間まで${s.slack}日の余裕があります。`;
  const months = {}; s.days.forEach(d => { const m = d.d.slice(0, 7); (months[m] ||= []).push(d); }); const M = Object.keys(months); if (!M.includes(mo)) mo = M[0];
  const total = s.ph.reduce((a, p) => a + p.min, 0) || 1;
  let tb = tabOf('p', 'today'); if (tb === 'goal' && c.goal !== 'univ') tb = 'today'; const ctd = c.goal === 'univ' && PL.need(c).ct ? PL.ctOf(c) : null; const body = {
    today: () => `${T.length ? `<ul class="tcs g">${T.map(t => tcard(t, P.done[t.id])).join('')}</ul>` : '<p class="empty">きょうは新しい課題がない日です。復習にあてましょう。</p>'}<div class="row">${T.every(t => P.done[t.id]) && s.rest.length ? '<button class="btn" data-pact="more">もう1つ進める</button>' : ''}<button class="btn" data-act="review" ${due ? '' : 'disabled'}>復習 ${due}件</button></div>${nowW ? `<section><h2>今週の仕上げ</h2><ul class="tcs g">${nowW.items.map(t => tcard(t, P.done[t.id])).join('')}</ul></section>` : ''}`,
    road: () => `<section><h2>受験日までの道のり</h2><ol class="road">${s.ph.map(p => `<li class="${p.done === p.total ? 'fin' : ''}" style="--g:${.6 + 2.4 * p.min / total}"><i></i><div><b>${p.name}</b><span>${p.done === p.total ? '完了' : p.from ? `${yd(p.from)}〜${yd(p.to)}` : '未定'}　約${Math.round(p.min / 60)}時間</span><span class="mt"><i style="width:${p.done / p.total * 100}%"></i></span></div><em>${p.done}/${p.total}</em></li>`).join('')}<li style="--g:.8"><i></i><div><b>${PL.PHASE[5]}</b><span>${yd(s.fin)}〜受験日　模試と過去問を毎週1回ずつ</span></div><em>${wk.length}週</em></li></ol>
      <p class="lead">この計画でふれる量：例題${nx}、問題集${n}問${nh ? `、難関演習${nh}問` : ''}。段階は少しずつ重なりながら進みます。</p></section>`,
    cal: () => `<section><h2>日ごとの予定</h2><div class="chips mo">${M.slice(0, 48).map(m => `<button class="chip" data-pm="${m}" aria-pressed="${m === mo}">${+m.slice(5)}月${m.slice(5) === '01' || m === M[0] ? `<small>${m.slice(0, 4)}</small>` : ''}</button>`).join('')}</div>
      <ol class="cald shelf">${(months[mo] || []).map(d => { const q = d.items.map(i => s.by[i]); return `<li class="${d.final ? 'f' : ''}"><time>${+d.d.slice(8)}<small>${W[PL.parseDay(d.d).getDay()]}</small></time><div>${q.length ? q.map(t => `<span class="l-${UNIT[t.u].line}">${esc(UNIT[t.u].name)}<small>${TY[t.type]}</small></span>`).join('') : '<span class="rv">復習</span>'}</div></li>`; }).join('')}</ol></section><section><h2>仕上げ期間</h2><ul class="fw">${wk.map(w => `<li><b>${yd(w.from)}〜</b><span>${w.items.map(t => esc(t.name)).join('、')}</span></li>`).join('')}</ul></section>`,
    goal: () => goals(c),
    about: () => `<section><h2>この計画について</h2><ul class="ngl"><li>課題を終えると残りを自動で組み直します。休んだ日があっても、そのまま続けて大丈夫です。</li><li>毎日の時間の2割は、忘れたころに出てくる復習のために空けてあります。</li>${c.goal === 'univ' && !c.tg?.length ? '<li>数学IIIと、数学Cのうち複素数平面・平面上の曲線は、このアプリにありません。出題する学部を受ける場合は、その分の時間を別にとってください。</li>' : ''}<li>時間と難しさの分類は目安です。合格を約束するものではないので、過去問の出来で量を見直してください。</li></ul>
      <div class="row"><button class="btn" data-pact="edit">設定を変える</button><button class="btn" data-pact="del">計画を消す</button></div></section>`,
  };
  el.innerHTML = `<div class="hero slim ph2"><div class="wrap"><div class="brand"><button class="ib" data-go="home" aria-label="ホームへ">${icon('back')}</button><b>${esc(c.school || tier)}</b></div><div class="pdr"><p class="pdays"><b>${s.toExam}</b>日</p><p class="psub">${yd(c.exam)}まで${ctd && ctd > store.today() && ctd < c.exam ? `<br>共通テストまで ${Math.ceil((PL.parseDay(ctd) - PL.parseDay(store.today())) / 864e5)}日` : ''}<br>達成度 ${Math.round(s.pct * 100)}%</p></div><div class="pbar2"><i style="width:${s.pct * 100}%"></i></div></div></div>${tabs('p', [['today', 'きょう'], ['road', '道のり'], ['cal', '予定'], ...(c.goal === 'univ' ? [['goal', '志望校']] : []), ['about', '設定']], tb)}<div class="wrap pb">${shareNote()}<p class="pmsg ${s.late || s.slack < 0 ? 'ng' : ''}">${msg}</p>${body[tb]()}</div>`;
}
export function page(el) { if (!st().plan || edit) form(el); else board(el); }

/** この画面のボタン。処理したら true */
export async function click(t, el, go) {
  const d = t.dataset, P = st().plan; const re = y => { const top = y ? 0 : scrollY; page(el); scrollTo(0, top); };
  if (d.pf) { keep(); const v = d.v; if (d.pf === 'goal') { const s = F.school; F.goal = v; if (v === 'hs' && !F.stage.startsWith('中')) F.stage = '中3'; F.tier = v === 'hs' ? 'h2' : 'u2'; if (v === 'univ' && F.stage.startsWith('中') && st().settings.grade?.startsWith('数')) F.stage = '高2'; F.learned = PL.defaultLearned(F.stage); } else if (d.pf === 'stage') { F.stage = v; F.learned = PL.defaultLearned(v); } else if (d.pf === 'res') F.res = v === '1'; else if (d.pf === 'level') F.level = +v; else if (d.pf === 'day') { const n = +v; F.days = F.days.includes(n) ? F.days.filter(x => x !== n) : [...F.days, n]; } else { F[d.pf] = v; if (d.pf === 'tier') F.auto = false; } if (['goal', 'stage'].includes(d.pf)) F.exAuto = true; if (['goal', 'stage', 'tier'].includes(d.pf) && F.exAuto) F.exam = F.goal === 'univ' && F.tg?.length ? PL.examOf(DEPT[F.tg[0]], F.stage) : PL.defaultExam(F.goal, F.stage, F.tier); re(); return true; }
  if (d.puv) { keep(); uv = uv === d.puv ? null : d.puv; re(); $('#pdp')?.scrollIntoView({ block: 'nearest' }); return true; }
  if (d.ptg || d.ptop) { keep(); const i = d.ptg || d.ptop, L = F.tg || []; if (d.ptop) F.tg = [i, ...L.filter(x => x !== i)]; else if (L.includes(i)) F.tg = L.filter(x => x !== i); else if (L.length >= 6) { toast('志望校は6つまでです'); return true; } else F.tg = [...L, i]; applyTg(); re(); return true; }
  if (d.pstep) { keep(); step = +d.pstep; re(true); return true; }
  if (d.pl) { F.learned = F.learned.includes(d.pl) ? F.learned.filter(x => x !== d.pl) : [...F.learned, d.pl]; t.setAttribute('aria-pressed', F.learned.includes(d.pl)); return true; }
  if (d.pall) { const L = UNITS.filter(u => u.grade === d.pall).map(u => u.id), all = L.every(x => F.learned.includes(x)); F.learned = all ? F.learned.filter(x => !L.includes(x)) : [...new Set([...F.learned, ...L])]; $$('[data-pl]').forEach(b => b.setAttribute('aria-pressed', F.learned.includes(b.dataset.pl))); return true; }
  if (d.pm) { mo = d.pm; re(); { const b = $('.mo [aria-pressed=true]'); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 60; } return true; }
  if (d.pck) { store.planDone(d.pck, !P.done[d.pck]); return 'redraw'; }
  if (d.pgo?.startsWith('k:')) { startWeak(location.hash.slice(1) || 'home', d.pgo); return true; }
  if (d.pgo) { const s = PL.status(P), x = s.by[d.pgo] || PL.finals(P.cfg).flatMap(w => w.items).find(i => i.id === d.pgo); if (!x) return true; const back = location.hash.slice(1) || 'home', title = label(x)[0]; if (x.type === 'read') go('u-' + x.u); else if (x.type === 'ex') go('x-' + (x.keys.find(k => store.exMark(k) !== 3) || x.keys[0])); else if (x.type === 'waza') go('w-' + x.ids[0]); else if (x.type === 'niji') go('n-' + x.ids[0]); else if (x.type === 'mock') go(/^[nk]m-/.test(x.mock) ? x.mock : 'mock-' + x.mock); else player.start({ title, back, plan: x.id, items: x.type === 'book' ? x.items.map(item) : x.ids.map(i => ({ k: 'hard.' + i, seed: 0 })) }); if (['read', 'ex', 'waza', 'niji'].includes(x.type)) toast('終わったら、課題の丸を押してください'); return true; }
  if (d.pact === 'make') { keep(); if (!F.days.length || !F.days.some(x => x % 6 ? F.wd : F.hol)) { toast('勉強する曜日と時間を選んでください'); return true; } if (!(PL.parseDay(F.exam) > Date.now() + 864e5)) { toast('受験日は、あさってより後の日にしてください'); return true; } const { auto, exAuto, q, start, ...c } = F, N = PL.make(c); if (P) PL.carry(P, N); store.setPlan(N); F = null; edit = false; mo = null; step = 0; setTab('p', 'today'); const g = PL.STAGE.indexOf(c.stage); if (!st().settings.grade) store.setting('grade', GRADES[Math.min(g, 4)]); if (location.hash !== '#plan') go('plan'); else re(true); toast('計画ができました'); return true; }
  if (d.pact === 'shok' || d.pact === 'shun') { d.pact === 'shok' ? share.close() : share.undo(); return 'redraw'; }
  if (d.pact === 'edit') { edit = true; F = null; step = 0; re(true); return true; } if (d.pact === 'cancel') { edit = false; F = null; step = 0; re(true); return true; }
  if (d.pact === 'del') { if (await ask('計画を消しますか? 解いた記録は残ります。', '消す')) { store.setPlan(null); store.save(); F = null; re(true); } return true; }
  if (d.pact === 'more') { const s = PL.status(P), n = s.days.flatMap(x => x.items)[0]; if (n) { P.today.ids = [...P.today.ids, n]; store.setPlan(P); re(); } return true; }
  return false;
}
export function input(e) { const id = e.target.id; if (id === 'pschool' && F) { F.school = e.target.value; const g = F.auto && PL.guessTier(F.goal, F.school); if (g && g !== F.tier) { F.tier = g; if (F.exAuto) { F.exam = PL.defaultExam(F.goal, F.stage, g); $('#pexam').value = F.exam; } } $$('#ptier button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === F.tier)); if (F.auto) $('#pguess').textContent = g ? '学校名からの目安です。ちがっていたら選び直してください。' : '分類は目安です。過去問を見て、近いものを選んでください。'; } else if (id === 'pexam' && F) F.exAuto = false; }

/* ---------- 問題集 ---------- */
const prog = L => L.filter(p => store.bkMark(p.k, p.j) === 2).length;
export function books(el) {
  el.innerHTML = `<div class="phead"><div class="wrap"><h1>問題集</h1><p>番号つきの${TOTAL.toLocaleString()}問。1問ずつ、つぶしていく</p></div></div><div class="wrap"><div class="bks">${BOOKS.map(b => { const n = bookCount(b), d = UNITS.reduce((a, u) => a + prog(pages(b, u.id)), 0) + (b.hard ? HARD.filter(h => st().hard[h.id]?.best >= 1).length : 0); return `<a class="bk b${b.id}" href="#b-${b.id}"><i>${b.mark}</i><b>${b.name}</b><span>${b.note}</span><em>${n.toLocaleString()}問<small>${d ? `${d}問 解決` : ''}</small></em></a>`; }).join('')}</div><p class="lead">下の本ほど難しくなります。自分の学力より1つやさしい本から始めると、抜けが見つかります。どの問題も答えは1つに決まっていて、同じ番号ならいつでも同じ問題です。</p></div>`;
}
export function book(el, id, uid) {
  const b = BOOKS[id - 1]; if (!b) return books(el); const g0 = st().settings.grade || '中1';
  if (!uid || !UNIT[uid]) { el.innerHTML = `<div class="hero slim"><div class="wrap"><div class="brand"><button class="ib" data-go="b" aria-label="問題集一覧へ">${icon('back')}</button><b></b></div><p class="exh"><span>問題集</span>${b.name}<small>${b.note}</small></p></div></div><div class="wrap">${GRADES.map(g => `<details class="fg" ${g === g0 ? 'open' : ''}><summary>${g}</summary><ul class="bul">${UNITS.filter(u => u.grade === g).map(u => { const L = pages(b, u.id), H = b.hard ? hardOf(u.id) : [], n = L.length + H.length, d = prog(L) + H.filter(h => st().hard[h.id]?.best >= 1).length; return n ? `<li><a class="l-${u.line}" href="#b-${b.id}-${u.id}"><b>${esc(u.name)}</b><span class="mt"><i style="width:${d / n * 100}%"></i></span><em>${d}/${n}</em></a></li>` : ''; }).join('')}</ul></details>`).join('')}</div>`; return; }
  const u = UNIT[uid], L = pages(b, uid), H = b.hard ? hardOf(uid) : [], nx = L.findIndex(p => store.bkMark(p.k, p.j) === 0);
  el.innerHTML = `<div class="hero slim"><div class="wrap"><div class="brand"><button class="ib" data-go="b-${b.id}" aria-label="目次へ">${icon('back')}</button><b></b></div><p class="exh"><span>問題集「${b.name}」</span>${esc(u.name)}<small>${prog(L)} / ${L.length}問 解決</small></p></div></div><div class="wrap l-${u.line}">
    ${L.length ? `<div class="row"><button class="btn pri" data-bgo="${b.id}|${uid}|${nx < 0 ? 0 : nx}|10">${nx < 0 ? 'もう1周する' : nx ? `${nx + 1}番から10問` : 'はじめの10問'}</button>${L.some(p => store.bkMark(p.k, p.j) === 1) ? `<button class="btn" data-bng="${b.id}|${uid}">解けなかった問題だけ</button>` : ''}<a class="btn" href="#u-${uid}">解説を読む</a></div>
    <ol class="nums2">${L.map((p, i) => { const m = store.bkMark(p.k, p.j); return `<li><button class="m${m}" data-bgo="${b.id}|${uid}|${i}|1" aria-label="${i + 1}番${['', ' 解けていない', ' 解決'][m]}">${i + 1}</button></li>`; }).join('')}</ol><p class="lead">緑は解けた問題、赤は解けていない問題です。番号を押すと1問だけ解けます。</p>` : ''}
    ${H.length ? `<section><h2>難関校向け</h2><ul class="hard">${H.map(h => `<li><a href="#h-${h.id}" class="l-${u.line}"><span class="stars">${'★'.repeat(h.star)}</span><b>${esc(h.title)}</b><span class="hm">目安${h.min}分</span><em class="${st().hard[h.id]?.best >= 1 ? 'ok' : ''}">${st().hard[h.id]?.best >= 1 ? '○' : ''}</em></a></li>`).join('')}</ul></section>` : ''}</div>`;
}
export function bookClick(d) {
  const [b, u, i, n] = (d.bgo || d.bng).split('|'), L = pages(BOOKS[b - 1], u), S = d.bng ? L.filter(p => store.bkMark(p.k, p.j) === 1).slice(0, 20) : L.slice(+i, +i + +n);
  player.start({ title: `${BOOKS[b - 1].name}　${UNIT[u].name}`, back: `b-${b}-${u}`, items: S.map(item) });
}
