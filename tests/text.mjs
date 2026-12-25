// 文章と数式の検査(各テストで共用)
import { readFileSync } from 'fs';
const m = { exports: {} }; new Function('module', 'exports', readFileSync(new URL('../vendor/katex/katex.min.js', import.meta.url), 'utf8'))(m, m.exports); const katex = m.exports;
export function checkText(s) {
  if (/undefined|NaN|Infinity|\[object|null/.test(s)) return '不正な文字列: ' + s;
  if ((s.match(/\$/g) || []).length % 2) return '$ の数が奇数: ' + s;
  const parts = s.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/);
  for (let i = 1; i < parts.length; i += 2) {
    const t = parts[i].replace(/^\$\$?|\$\$?$/g, '');
    try { katex.renderToString(t, { throwOnError: true, strict: false }); } catch (e) { return 'TeX: ' + t + ' → ' + e.message; }
    if (/\+-|--|\+\+|(?<![\d.^_{a-zA-Z])1[a-zπ](?![a-z])|(?<![\d.])0[a-z]/.test(t.replace(/\\d?frac\s*\d/g, ' ').replace(/\\[a-zA-Z]+/g, ' '))) return '表記: ' + t;
  }
  for (let i = 0; i < parts.length; i += 2) if (/\\[a-z]+/.test(parts[i])) return '数式外のTeX: ' + parts[i];
  return null;
}
