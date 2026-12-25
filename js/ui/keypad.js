// 数式キーパッド: スマホの文字キーボードを出さずに数式を入力する
import { vars, parse, splitTop, normalize } from '../core/expr.js';
import { esc } from './dom.js';
const BASE = [['7'], ['8'], ['9'], ['√', '√'], ['^', 'xⁿ'], ['⌫', '⌫', 'del'], ['4'], ['5'], ['6'], ['+'], ['-', '−'], ['←', '←', 'left'], ['1'], ['2'], ['3'], ['('], [')'], ['→', '→', 'right'], ['0'], ['.', '.'], [',', '，'], ['/', '分数'], ['*', '×'], ['AC', '全消', 'ac']];
/** 答えに必要そうな記号キーだけを上の段に出す */
export function extras(f, q = '') {
  const ks = []; const add = (...k) => k.forEach(x => ks.some(y => y[0] === x[0]) || ks.push(x));
  let vs = new Set(); try { for (const p of splitTop(normalize(f.ans)).flatMap(s => s.split(/<=|>=|<|>/))) vars(parse(p), vs); } catch { /* 変数なし */ }
  if (/(^|[^a-z\\])x([^a-z]|$)/.test(q) && !vs.size && /y|f\(/.test(f.label || '')) vs.add('x');
  [...vs].filter(v => v.length === 1 && v !== 'C').forEach(v => add([v]));
  if (vs.has('C')) add(['C']);
  if (f.type === 'ineq') { if (!vs.size) add(['x']); add(['<'], ['≦'], ['>'], ['≧']); }
  if (f.type === 'set') add(['±']);
  const s = String(f.ans); if (/pi/.test(s) || /pi/.test(q)) add(['π']); if (/\bi\b|\di/.test(s.replace(/pi/g, ''))) add(['i']);
  if (/log/.test(s)) add(['log']); if (/sin|cos/.test(s)) add(['sin'], ['cos']); if (/cbrt/.test(s)) add(['^(1/3)', '³√'.replace('³√', '^⅓')]);
  if (!vs.size && f.type !== 'ineq') add(['π']); add(['²', '□²']);
  return ks;
}
export const keypadHTML = ex => `<div class="kx">${ex.map(([k, l]) => `<button type="button" data-key="${esc(k)}">${esc(l || k)}</button>`).join('')}</div><div class="kb">${BASE.map(([k, l, a]) => `<button type="button" data-key="${esc(k)}"${a ? ` data-act="${a}"` : ''} class="${/^\d$/.test(k) ? 'd' : a ? 'a' : ''}" aria-label="${{ del: '1文字消す', left: '左へ', right: '右へ', ac: '全部消す' }[a] || esc(l || k)}">${esc(l || k)}</button>`).join('')}</div>`;
export function press(inp, btn) {
  if (!inp) return; const v = inp.value; let s = inp.selectionStart ?? v.length, e = inp.selectionEnd ?? s; const act = btn.dataset.act; let nv = v, p = s;
  if (act === 'del') { if (s === e) { if (!s) return; const m = /(sin|cos|log)\($/.exec(v.slice(0, s)); const n = m ? m[0].length : 1; nv = v.slice(0, s - n) + v.slice(e); p = s - n; } else nv = v.slice(0, s) + v.slice(e); }
  else if (act === 'left') p = Math.max(0, s - 1); else if (act === 'right') p = Math.min(v.length, e + 1); else if (act === 'ac') { nv = ''; p = 0; }
  else { let t = btn.dataset.key; if (['sin', 'cos', 'log'].includes(t)) t += '('; nv = v.slice(0, s) + t + v.slice(e); p = s + t.length; }
  inp.value = nv; inp.focus({ preventScroll: true }); try { inp.setSelectionRange(p, p); } catch { /* 非対応 */ } inp.dispatchEvent(new Event('input', { bubbles: true }));
}
