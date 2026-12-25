// 表示の共通部品
import { tx } from '../core/expr.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function tex(t, display = false) { try { return window.katex.renderToString((display ? '' : '\\displaystyle ') + t, { displayMode: display, throwOnError: false, strict: false }); } catch { return `<code>${esc(t)}</code>`; } }
/** $…$ $$…$$ **太字** 改行 をHTMLへ */
export function rich(s) {
  return String(s).split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/).map((p, i) => i % 2 ? (p.startsWith('$$') ? `<div class="disp">${tex(p.slice(2, -2), true)}</div>` : tex(p.slice(1, -1))) : esc(p).replace(/\n+(?=$)/, '').replace(/\n/g, '<br>')).join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(<\/div>)<br>/g, '$1').replace(/<br>(<div class="disp">)/g, '$1');
}
export const ansHTML = f => f.type === 'choice' ? rich(f.choices[+f.ans]) : (f.tol ? esc(f.ans) : tex(tx(f.ans))) + (f.unit ? `<span class="unit">${esc(f.unit)}</span>` : '');
let tt = 0; export function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); }
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const P = { back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', pen: 'M4 20l1-4L16 5l3 3L8 19z', star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z', map: 'M6 4v16M18 4v16M6 8h0M6 8c6 0 6 8 12 8', drill: 'M4 6h16M4 12h10M4 18h7M17 14v6M14 17h6', hard: 'M3 19l6-11 4 6 2-3 6 8z', note: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5', tool: 'M4 20h16M6 20V10M12 20V4M18 20v-7', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13' };
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
/** 画面内の確認ダイアログ */
export function ask(msg, yes = 'はい', no = 'やめる') { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'ask'; d.innerHTML = `<p>${esc(msg)}</p><div class="row"><button class="btn" value="0">${esc(no)}</button><button class="btn pri" value="1">${esc(yes)}</button></div>`; document.body.append(d); d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => { d.remove(); res(d.returnValue === '1'); }; d.showModal(); }); }
export async function copy(t) { try { await navigator.clipboard.writeText(t); toast('コピーしました'); return true; } catch { toast('コピーできませんでした'); return false; } }
export async function saveFile(name, data, type = 'application/json') {
  try { if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data }); return; } } } catch { /* 下の方法へ */ }
  if (window.claude) return copy(data);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}
