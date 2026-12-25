// 演習画面(練習・復習・模試・計算ダッシュ共通)
import { $, $$, esc, rich, tex, ansHTML, icon, toast, fmtTime, ask } from './dom.js';
import { extras, keypadHTML, press } from './keypad.js';
import { grade, tx } from '../core/expr.js';
import { problem, choose, newSeed, LV, valid, GEN, GUIDE, wazaOf } from '../core/bank.js';
import { record, miss, planDone, saveSession, loadSession, toggleFav, isFav, addMock, state } from '../core/store.js';
import { mountSolid } from './solid.js';
import { CAUSE, guess } from '../core/weak.js';

let S = null, P = null, inputs = [], active = 0, phase = 'answer', tick = 0, root = null, go = null, solidCtl = null;
let onFocus = null; document.addEventListener('focusin', e => { if (root && onFocus) onFocus(e); });
const cur = () => S.items[S.i], R = () => S.res[S.i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null };
const isMock = () => S.mode === 'mock', isSprint = () => S.mode === 'sprint';
export const hasSession = () => { const s = loadSession(); return s && s.items && s.items.length && s.items.every(x => valid(x.k)) && !s.done ? s : null; };

export function start(spec) { S = { i: 0, res: [], t0: Date.now(), used: 0, mode: 'practice', title: '演習', back: 'home', limit: 0, ...spec }; saveSession(S); location.hash = '#play'; if (root) render(root, go); }
const persist = () => { saveSession(S); };

export function render(el, nav) {
  root = el; go = nav; if (!S) S = hasSession() || loadSession(); if (!S || !S.items || !S.items.every(x => valid(x.k))) { S = null; nav('home'); return; }
  if (S.done) return results(); clearInterval(tick); tick = setInterval(onTick, 1000); show();
}
export function leave() { clearInterval(tick); if (S) persist(); root = null; }

function onTick() {
  if (!S || S.done || document.hidden) return; S.used++; if (phase === 'answer' || isMock()) R().sec++;
  const t = $('#clock', root); if (t) { const left = S.limit ? Math.max(0, S.limit - S.used) : R().sec; t.textContent = fmtTime(left); t.classList.toggle('low', !!S.limit && left <= Math.min(60, S.limit / 6)); }
  if (S.limit && S.used >= S.limit) { toast('時間になりました'); finish(); } else if (S.used % 10 === 0) persist();
}

function show() {
  P = problem(cur()); const r = R(); phase = r.score !== null && !isMock() ? 'done' : 'answer'; inputs = P.fields.map((_, i) => r.inputs[i] ?? ''); active = Math.max(0, P.fields.findIndex(f => f.type !== 'choice'));
  const n = S.items.length, fk = cur().k + '#' + cur().seed, typed = P.fields.some(f => f.type !== 'choice'), line = P.u.line;
  root.innerHTML = `<div class="play l-${line}${isMock() ? ' mock' : ''}">
    <header class="ptop"><button class="ib" data-a="quit" aria-label="演習をやめる">${icon('close')}</button>
      <div class="ptitle"><b>${esc(S.title)}</b><span>${S.more ? `${S.i + 1}問目` : `${S.i + 1} / ${n}`}</span></div>
      <span id="clock" class="clock" aria-label="${S.limit ? '残り時間' : '経過時間'}">${fmtTime(S.limit ? Math.max(0, S.limit - S.used) : r.sec)}</span>
      <button class="ib" data-a="memo" aria-label="計算メモ" aria-pressed="false">${icon('pen')}</button>
      ${isSprint() ? '' : `<button class="ib" data-a="fav" aria-label="お気に入り" aria-pressed="${isFav(fk)}">${icon('star')}</button>`}</header>
    ${S.more ? '' : `<div class="pbar"><i style="width:${(S.i / n) * 100}%"></i></div>`}
    ${isMock() ? `<div class="pal">${S.items.map((x, i) => `<button data-jump="${i}" aria-current="${i === S.i}" class="${(S.res[i]?.inputs || []).some(v => v !== '' && v != null) || S.res[i]?.seen ? 'on' : ''}">${i + 1}</button>`).join('')}</div>` : ''}
    <div class="pmain"><section class="qa" id="qa"><p class="qmeta"><span class="dot"></span>${esc(P.u.name)}　${esc(P.kind === 'hard' ? P.name : isMock() ? '' : P.name)}<span class="lv">${P.kind === 'hard' ? '★'.repeat(P.star) : LV[P.lv]}</span></p>
      <div class="q">${rich(P.q)}</div>${P.solid ? `<div class="solid" id="solid"></div><p class="cap">ドラッグで回せます</p>${P.solid.cut ? '<label class="sep">切り離す<input id="sep" type="range" min="0" max="100" value="0"></label>' : ''}` : P.fig}
      <div id="hints"></div><div id="after"></div><canvas id="memo" hidden></canvas></section>
      <section class="dock" id="dock">${P.fields.length ? `<div class="fields n${Math.min(P.fields.length, 5)}">${P.fields.map(fieldHTML).join('')}</div><p class="msg" id="msg" role="status"></p>` : ''}
        ${typed ? `<div class="keypad" id="kp">${keypadHTML(allExtras())}</div>` : ''}<div class="acts" id="acts"></div></section></div></div>`;
  if (P.solid) { solidCtl = mountSolid($('#solid', root), P.solid); const s = $('#sep', root); if (s) s.oninput = () => solidCtl.setSep(s.value / 100); }
  bind(); focusField(active); acts(); hintsUI(); if (phase === 'done') after(true);
}
const allExtras = () => { const o = []; P.fields.filter(f => f.type !== 'choice').forEach(f => extras(f, P.q).forEach(k => o.some(x => x[0] === k[0]) || o.push(k))); return o; };
function fieldHTML(f, i) {
  if (f.type === 'choice') return `<div class="field ch" data-f="${i}">${f.label ? `<span class="fl">${esc(f.label)}</span>` : ''}<div class="choices">${f.choices.map((c, j) => `<button type="button" class="choice" data-c="${j}" aria-pressed="${inputs[i] === String(j)}">${rich(c)}</button>`).join('')}</div></div>`;
  return `<label class="field" data-f="${i}">${f.label ? `<span class="fl">${esc(f.label)}</span>` : ''}<span class="fi"><input id="in${i}" ${coarse() ? 'inputmode="none"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(inputs[i])}" aria-label="${esc(f.label || '答え')}" enterkeyhint="done"><span class="pv" aria-hidden="true"></span></span>${f.unit ? `<span class="unit">${esc(f.unit)}</span>` : ''}</label>`;
}
const coarse = () => matchMedia('(pointer:coarse)').matches && !state().settings.oskey;
function preview(i) {
  const el = $(`[data-f="${i}"] .pv`, root); if (!el) return; const v = inputs[i]; let h = '';
  if (v && !/^[\d.\-]+$/.test(v)) try { h = tex(tx(v.replace(/±/g, '+-')).replace(/\+-/g, '\\pm ')); } catch { h = '<i>…</i>'; }
  el.innerHTML = h;
}
function focusField(i) { active = i; $$('.field', root).forEach(e => e.classList.toggle('act', +e.dataset.f === i)); const inp = $('#in' + i, root); if (inp && phase === 'answer') inp.focus({ preventScroll: true }); }

function acts() {
  const a = $('#acts', root), r = R(); if (!a) return; const last = !S.more && S.i === S.items.length - 1;
  if (isMock()) { a.innerHTML = `<button class="btn" data-a="prev" ${S.i ? '' : 'disabled'}>前へ</button><button class="btn" data-a="finish">終了して採点</button><button class="btn pri" data-a="next">${last ? '最初に戻る' : '次へ'}</button>`; return; }
  if (phase === 'done') { a.innerHTML = `${cur().k.startsWith('hard.') ? '' : '<button class="btn" data-a="again">類題を解く</button>'}<button class="btn pri" data-a="next">${last ? '結果を見る' : '次の問題'}</button>`; return; }
  if (!P.fields.length) { a.innerHTML = `${hintBtn(r)}<button class="btn pri" data-a="reveal">模範解答と採点基準を見る</button>`; return; }
  a.innerHTML = isSprint() ? '<button class="btn" data-a="skip">とばす</button><button class="btn pri" data-a="check">答える</button>' : `${hintBtn(r)}<button class="btn" data-a="reveal">解説を見る</button><button class="btn pri" data-a="check">答え合わせ</button>`;
}
const hintBtn = r => P.hints.length ? `<button class="btn" data-a="hint" ${r.hints >= P.hints.length ? 'disabled' : ''}>ヒント${P.hints.length > 1 ? ` ${r.hints}/${P.hints.length}` : ''}</button>` : '';
function hintsUI() { const r = R(); $('#hints', root).innerHTML = r.hints ? P.hints.slice(0, r.hints).map((t, i) => `<div class="hint"><b>ヒント${P.hints.length > 1 ? i + 1 : ''}</b><div>${rich(t)}</div></div>`).join('') : ''; }

function check() {
  const r = R(), gs = P.fields.map((f, i) => grade(inputs[i], f)), msg = $('#msg', root), bad = gs.findIndex(g => g.r === 'err');
  $$('.field', root).forEach((e, i) => { e.classList.remove('ok', 'ng', 'near'); if (gs[i].r !== 'err') e.classList.add(gs[i].r); });
  if (bad >= 0) { msg.textContent = (P.fields[bad].label ? P.fields[bad].label.replace(/=$/, '') + '：' : '') + gs[bad].msg; focusField(bad); return; }
  const near = gs.findIndex(g => g.r === 'near'); if (near >= 0 && gs.every(g => g.r !== 'ng')) { msg.innerHTML = '<b>あと一歩。</b> ' + esc(gs[near].msg); focusField(near); return; }
  r.inputs = [...inputs];
  if (gs.every(g => g.r === 'ok')) { end(r.tries ? .6 : r.hints >= 2 ? .8 : 1, true); return; }
  r.tries++; const ng = gs.findIndex(g => g.r === 'ng'); msg.innerHTML = `<b>不正解。</b> ${esc(gs[ng].msg || (P.fields.length > 1 && gs.some(g => g.r === 'ok') ? '赤い枠の答えを見直してください。' : '方針を見直すか、ヒントを参照してください。'))}`;
  stamp(false); if (isSprint()) { end(0, false); return; } focusField(ng); persist();
}
function end(score, right) {
  const r = R(); r.score = score; r.right = right; phase = 'done'; const it = cur();
  record(it.k.startsWith('hard.') ? it.k.slice(5) : it.k, score, { seed: it.seed, sec: r.sec, kind: it.k.startsWith('hard.') ? 'hard' : 'gen' }); persist();
  if (P.kind === 'gen' && score < 1 && !isSprint()) { r.mid = Date.now() + '-' + S.i; r.c = guess(r); miss(it.k, r.c, r.mid); }
  if (isSprint()) { stamp(right); setTimeout(() => { if (S && !S.done) next(); }, right ? 350 : 900); return; }
  if (right) stamp(true); after(false); acts();
}
/** 赤ペンの○ / ✓ */
function stamp(ok) { const q = $('#qa', root); $('.stamp', q)?.remove(); const d = document.createElement('div'); d.className = 'stamp ' + (ok ? 'o' : 'x'); d.setAttribute('aria-hidden', 'true'); d.innerHTML = ok ? '<svg viewBox="0 0 100 100"><path d="M55 9C25 7 8 28 9 53s20 40 45 38 39-22 37-45S70 11 42 12"/></svg>' : '<svg viewBox="0 0 100 100"><path d="M20 52l22 28L84 16"/></svg>'; q.append(d); if (!ok) setTimeout(() => d.remove(), 1100); }
function after(restored) {
  const r = R(), el = $('#after', root); $('#kp', root)?.remove(); $$('.dock input', root).forEach(i => { i.readOnly = true; }); const m = $('#msg', root); if (m) m.textContent = '';
  if (inputs.every(v => !v)) $('.fields', root)?.remove();
  if (restored && r.right) stamp(true);
  el.innerHTML = `<div class="sol"><p class="verdict ${r.right ? 'ok' : ''}">${r.right ? (r.score >= 1 ? '正解' : '正解。やり直して解けました') : P.rubric ? `自己採点 ${Math.round((r.score || 0) * 100)}点` : '解説'}</p>
    ${r.mid ? `<div class="why"><p>つまずいたのは?</p><div class="chips">${Object.entries(CAUSE).map(([k, [n]]) => `<button class="chip" data-why="${k}" aria-pressed="${r.c === k}">${n}</button>`).join('')}</div></div>` : ''}
    ${P.fields.length ? `<div class="ans"><b>答え</b>${P.fields.map(f => `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${ansHTML(f)}</span>`).join('')}</div>` : ''}
    <ol class="steps">${P.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol>${P.key ? `<div class="keyp"><b>この問題の核心</b><p>${rich(P.key)}</p></div>` : ''}
    ${P.kind === 'gen' ? refs(cur().k) : ''}<p class="more"><a href="#u-${P.u.id}">「${esc(P.u.name)}」の解説を開く</a></p></div>`;
  requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
}
/** 指針・注意・奥の手への案内 */
function refs(k) { const [u, id] = k.split('.'), g = GUIDE[u]?.[id], w = wazaOf(k); return (g ? `<div class="gd"><p><b>指針</b>${rich(g[0])}</p><p><b>注意</b>${rich(g[1])}</p></div>` : '') + w.map(x => `<p class="more wl"><a href="#w-${x.id}">奥の手　${esc(x.name)}</a></p>`).join('') + (g ? `<p class="more"><a href="#x-${k}">この型の例題を読む</a></p>` : ''); }
function reveal() {
  if (P.rubric && !P.fields.length) { const el = $('#after', root); el.innerHTML = `<div class="sol"><p class="verdict">模範解答</p><ol class="steps">${P.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol><div class="keyp"><b>この問題の核心</b><p>${rich(P.key)}</p></div><fieldset class="rub"><legend>自分の答案で、書けていたものにチェック</legend>${P.rubric.map((t, i) => `<label><input type="checkbox" data-r="${i}"><span>${rich(t)}</span></label>`).join('')}</fieldset></div>`; $('#acts', root).innerHTML = '<button class="btn pri" data-a="self">この採点で記録する</button>'; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  end(0, false);
}
function next() {
  if (isMock()) { S.i = S.i === S.items.length - 1 ? 0 : S.i + 1; persist(); show(); return; }
  if (S.more && S.i === S.items.length - 1) { const k = choose(S.more.keys, S.more.lvs, cur().k); S.items.push({ k, seed: newSeed() }); }
  if (S.i === S.items.length - 1) { finish(); return; } S.i++; persist(); show(); root.querySelector('.pmain').scrollTop = 0; scrollTo(0, 0);
}
async function quit() {
  if (isMock() && !await ask('模試を中断しますか? 続きはホームから再開できます。', '中断する', '続ける')) return;
  const any = S.res.some(r => r && r.score !== null), bk = S.back;
  if ((S.more || isSprint()) && any) { finish(); return; }
  if (S.more || isSprint() || (!isMock() && !any)) { S = null; saveSession(null); } else persist();
  go(bk);
}
const keep = () => { R().inputs = [...inputs]; R().seen = 1; persist(); };

function bind() {
  root.onclick = async e => {
    const key = e.target.closest('[data-key]'); if (key) { press($('#in' + active, root), key); return; }
    const c = e.target.closest('[data-c]'); if (c && phase === 'answer') { const i = +c.closest('.field').dataset.f; inputs[i] = c.dataset.c; $$('.choice', c.parentElement).forEach(b => b.setAttribute('aria-pressed', b === c)); keep(); return; }
    const y = e.target.closest('[data-why]'); if (y) { const r = R(); r.c = y.dataset.why; miss(cur().k, r.c, r.mid); $$('[data-why]', root).forEach(b => b.setAttribute('aria-pressed', b === y)); persist(); return; }
    const j = e.target.closest('[data-jump]'); if (j) { keep(); S.i = +j.dataset.jump; show(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'check') check(); else if (a === 'next') { if (isMock()) keep(); next(); } else if (a === 'prev') { keep(); S.i--; show(); }
    else if (a === 'hint') { R().hints++; hintsUI(); acts(); persist(); $('#hints', root).lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (a === 'reveal') reveal(); else if (a === 'skip') end(0, false);
    else if (a === 'self') { const n = $$('[data-r]', root), s = n.filter(x => x.checked).length / n.length; R().rub = n.map(x => x.checked); end(s, s === 1); }
    else if (a === 'again') { S.items.splice(S.i + 1, 0, { k: cur().k, seed: newSeed() }); S.res.splice(S.i + 1, 0, undefined); S.i++; persist(); show(); }
    else if (a === 'fav') { const on = toggleFav(cur().k + '#' + cur().seed); b.setAttribute('aria-pressed', on); toast(on ? 'お気に入りに入れました' : 'お気に入りから外しました'); }
    else if (a === 'memo') memo(b);
    else if (a === 'finish') { keep(); const left = S.items.filter((_, i) => !(S.res[i]?.inputs || []).some(v => v !== '' && v != null) && problem(S.items[i]).fields.length).length; if (await ask(left ? `まだ${left}問が空欄です。終了して採点しますか?` : '終了して採点しますか?', '採点する', '続ける')) finish(); }
    else if (a === 'quit') quit();
  };
  root.oninput = e => { const f = e.target.closest?.('.field'); if (!f || e.target.id === 'sep') return; const i = +f.dataset.f; inputs[i] = e.target.value; f.classList.remove('ok', 'ng', 'near'); preview(i); if (isMock()) keep(); };
  onFocus = e => { const f = e.target.closest?.('.field'); if (f && e.target.tagName === 'INPUT') { active = +f.dataset.f; $$('.field', root).forEach(x => x.classList.toggle('act', x === f)); } };
  root.onkeydown = e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') { if (e.key === 'Enter' && phase === 'done' && !['BUTTON', 'A'].includes(e.target.tagName)) next(); return; } e.preventDefault(); const nx = P.fields.findIndex((f, i) => i > active && f.type !== 'choice' && !inputs[i]); if (nx > 0) focusField(nx); else if (phase === 'done' || isMock()) { if (isMock()) keep(); next(); } else check(); };
  root.onmousedown = keepFocus; inputs.forEach((_, i) => preview(i));
}
const keepFocus = e => { if (e.target.closest?.('[data-key]')) e.preventDefault(); };

/** 計算メモ(問題の上に直接書ける) */
function memo(btn) {
  const c = $('#memo', root), on = c.hidden; c.hidden = !on; btn.setAttribute('aria-pressed', on); $('.mtools', root)?.remove(); if (!on) return;
  const q = $('#qa', root); q.classList.add('memoing'); const h = Math.max(q.scrollHeight, q.clientHeight), w = q.clientWidth, d = Math.min(2, devicePixelRatio || 1);
  if (!c.dataset.on) { c.width = w * d; c.height = h * d; c.style.height = h + 'px'; c.style.width = w + 'px'; const x = c.getContext('2d'); x.scale(d, d); x.lineCap = x.lineJoin = 'round'; let p = null, er = false; const hist = []; c.dataset.on = 1;
    const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = e => { p = pos(e); hist.push(x.getImageData(0, 0, c.width, c.height)); if (hist.length > 12) hist.shift(); c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!p) return; const n = pos(e); x.globalCompositeOperation = c.er ? 'destination-out' : 'source-over'; x.lineWidth = c.er ? 26 : e.pointerType === 'pen' ? 1.4 + e.pressure * 2 : 2.2; x.strokeStyle = getComputedStyle(c).color; x.beginPath(); x.moveTo(...p); x.lineTo(...n); x.stroke(); p = n; };
    c.onpointerup = c.onpointercancel = () => { p = null; }; c.undo = () => { const i = hist.pop(); if (i) x.putImageData(i, 0, 0); }; c.clr = () => { hist.push(x.getImageData(0, 0, c.width, c.height)); x.clearRect(0, 0, w, h); }; }
  const t = document.createElement('div'); t.className = 'mtools'; t.innerHTML = `<button data-m="p" aria-pressed="true">ペン</button><button data-m="e" aria-pressed="false">消しゴム</button><button data-m="u" aria-label="1つ戻す">${icon('undo')}</button><button data-m="c" aria-label="全部消す">${icon('trash')}</button>`; q.before(t); c.er = false;
  t.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const m = b.dataset.m; if (m === 'u') c.undo(); else if (m === 'c') c.clr(); else { c.er = m === 'e'; $$('[aria-pressed]', t).forEach(z => z.setAttribute('aria-pressed', z === b)); } };
}

/* ---------- 結果 ---------- */
function finish() {
  clearInterval(tick);
  if (isMock()) S.items.forEach((it, i) => { const p = problem(it), r = S.res[i] ||= { inputs: [], tries: 0, hints: 0, sec: 0, score: null }; if (!p.fields.length) return; const g = p.fields.map((f, j) => ['ok', 'near'].includes(grade(r.inputs[j] ?? '', f).r)); r.marks = g; r.score = g.filter(Boolean).length / g.length; r.right = r.score === 1; if (p.kind === 'gen' && r.score < 1) miss(it.k, guess(r), S.t0 + '-' + i); record(it.k.startsWith('hard.') ? it.k.slice(5) : it.k, r.score, { seed: it.seed, sec: r.sec, kind: it.k.startsWith('hard.') ? 'hard' : 'gen' }); });
  else if (R().score === null) { S.items.pop(); S.res.length = S.items.length; S.i = Math.max(0, S.items.length - 1); }
  if (S.plan && S.res.length === S.items.length && S.res.every(r => r && r.score !== null)) planDone(S.plan);
  S.done = 1; if (isSprint()) { const ok = S.res.filter(r => r && r.right).length, k = 'sprint-' + S.sid; S.best = state().settings[k] || 0; if (ok > S.best) { state().settings[k] = ok; state().settings.t = Date.now(); } }
  if (isMock()) S.mid = logMock(); persist(); results();
}
const score100 = () => Math.round(S.res.reduce((a, r) => a + (r?.score || 0), 0) / S.items.length * 100);
function logMock() { const by = {}; S.items.forEach((it, i) => { const n = problem(it).u.id, b = by[n] ||= [0, 0]; b[0] += S.res[i]?.score || 0; b[1]++; }); addMock({ name: S.title, score: score100(), max: 100, sec: S.used, by }); return state().mocks[0].t; }
function results() {
  clearInterval(tick); const n = S.items.length; if (!n) { const b = S.back; S = null; saveSession(null); go(b); return; } const full = S.res.filter(r => r && r.score >= 1).length, ps = S.items.map(problem), sc = score100();
  const wrong = S.items.filter((_, i) => (S.res[i]?.score ?? 0) < 1), by = {}; ps.forEach((p, i) => { const b = by[p.u.id] ||= { u: p.u, s: 0, n: 0 }; b.s += S.res[i]?.score || 0; b.n++; });
  const weak = Object.values(by).sort((a, b) => a.s / a.n - b.s / b.n)[0];
  root.innerHTML = `<div class="res"><header class="ptop"><button class="ib" data-a="home" aria-label="閉じる">${icon('close')}</button><div class="ptitle"><b>${esc(S.title)}</b><span>結果</span></div></header>
    <div class="rhead"><p class="big">${isMock() ? `${sc}<small>/ 100点</small>` : `${full}<small>${isSprint() ? '問正解' : `/ ${n}問`}</small>`}</p><p>${isSprint() ? (full > S.best ? `自己ベスト更新(前回 ${S.best}問)` : `自己ベストは ${S.best}問`) : `かかった時間 ${fmtTime(S.used)}　`}${!isSprint() && weak && weak.s < weak.n ? `次に伸ばすなら <a href="#u-${weak.u.id}">${esc(weak.u.name)}</a>` : !isSprint() ? '全問正解です。' : ''}</p>
      <div class="row">${wrong.length ? `<button class="btn pri" data-a="retry">間違えた${wrong.length}問を解き直す</button>` : ''}${isSprint() ? '<button class="btn" data-a="re">もう一度</button>' : S.more || !isMock() ? '<button class="btn" data-a="cont">もっと解く</button>' : ''}<button class="btn" data-a="home">終わる</button></div></div>
    ${Object.keys(by).length > 1 ? `<div class="bars">${Object.values(by).map(b => `<div class="bar l-${b.u.line}"><span>${esc(b.u.name)}</span><i><b style="width:${b.s / b.n * 100}%"></b></i><em>${+(b.s).toFixed(1)}/${b.n}</em></div>`).join('')}</div>` : ''}
    <ol class="rlist">${ps.map((p, i) => { const r = S.res[i] || {}; const ok = r.score >= 1; return `<li class="${ok ? 'ok' : r.score > 0 ? 'mid' : 'ng'}"><details ${isMock() && !p.fields.length && r.score === null ? 'open' : ''}><summary><span class="mk">${ok ? '○' : r.score > 0 ? '△' : r.score === null && !p.fields.length ? '自' : '✓'}</span><span class="rt">${esc(p.u.name)}　${esc(p.name)}</span><time>${fmtTime(r.sec || 0)}</time></summary><div class="rb"><div class="q">${rich(p.q)}</div>${p.solid ? '' : p.fig}${p.fields.length ? `<div class="ans"><b>あなたの答え</b>${p.fields.map((f, j) => { const v = r.inputs?.[j]; let h = '<span class="none">空欄</span>'; if (v) { if (f.type === 'choice') h = rich(f.choices[+v]); else try { h = tex(tx(v.replace(/±/g, '+-')).replace(/\+-/g, '\\pm ')); } catch { h = esc(v); } } return `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${h}</span>`; }).join('')}</div><div class="ans"><b>答え</b>${p.fields.map(f => `<span>${f.label ? `<i>${esc(f.label)}</i>` : ''}${ansHTML(f)}</span>`).join('')}</div>` : ''}<ol class="steps">${p.sol.map(s => `<li>${rich(s)}</li>`).join('')}</ol>${p.key ? `<div class="keyp"><b>この問題の核心</b><p>${rich(p.key)}</p></div>` : ''}${p.rubric && !p.fields.length ? `<fieldset class="rub" data-i="${i}"><legend>自己採点</legend>${p.rubric.map((t, j) => `<label><input type="checkbox" data-r="${j}" ${r.rub?.[j] ? 'checked' : ''}><span>${rich(t)}</span></label>`).join('')}</fieldset>` : ''}</div></details></li>`; }).join('')}</ol></div>`;
  scrollTo(0, 0);
  root.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = S; if (a === 'home') { S = null; saveSession(null); go(o.back); } else if (a === 'retry') start({ title: '解き直し', items: wrong, back: o.back }); else if (a === 're') { S = null; go('sprint-' + o.sid); } else if (a === 'cont') { const keys = o.more ? o.more.keys : [...new Set(o.items.map(x => x.k))].filter(k => GEN[k]); if (!keys.length) { go(o.back); return; } start({ title: o.title.replace(/ 続き$/, '') + ' 続き', back: o.back, more: { keys, lvs: o.more?.lvs }, items: [{ k: choose(keys, o.more?.lvs), seed: newSeed() }] }); } };
  root.onchange = e => { const f = e.target.closest('.rub'); if (!f) return; const i = +f.dataset.i, c = $$('[data-r]', f), r = S.res[i], first = r.score === null; r.rub = c.map(x => x.checked); r.score = c.filter(x => x.checked).length / c.length; const h = S.items[i]; if (first) record(h.k.slice(5), r.score, { kind: 'hard', sec: r.sec, seed: 0 }); else { const q = state().hard[h.k.slice(5)]; if (q) { q.last = r.score; q.best = Math.max(q.best, r.score); } } const m = state().mocks.find(x => x.t === S.mid); if (m) m.score = score100(); persist(); $('.rhead .big', root).innerHTML = `${score100()}<small>/ 100点</small>`; };
  root.oninput = root.onkeydown = null; onFocus = null;
}
