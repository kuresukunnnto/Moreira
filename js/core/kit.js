// 問題づくりの道具箱(乱数・分数・多項式・検算)
import { tx, val, compile, equivalent, close } from './expr.js';
export { tx, val, compile, equivalent };
export const T = String.raw;

/** 種(seed)つき乱数。同じ種なら必ず同じ問題になる */
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {
    next, int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    nz: (a, b) => { let v; do v = r.int(a, b); while (v === 0); return v; },
    pick: a => a[Math.floor(next() * a.length)],
    sign: () => next() < 0.5 ? -1 : 1,
    shuffle: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    /** 条件を満たすまで引き直す */
    until: (f, ok) => { for (let k = 0; k < 5000; k++) { const v = f(); if (ok(v)) return v; } throw new Error('条件に合う値がありません'); },
  };
  return r;
}
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
/** 分数(約分ずみ) */
export function fr(n, d = 1) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? `${n}` : `${n}/${d}`; }
/** 係数用(分数はかっこ付き) */
export function cf(n, d = 1) { const s = fr(n, d); return s.includes('/') ? (s[0] === '-' ? `-(${s.slice(1)})` : `(${s})`) : s; }
/** 負の数だけかっこ */
export const P = n => (typeof n === 'number' ? n < 0 : String(n)[0] === '-') ? `(${n})` : `${n}`;
/** 符号つき "+3" "-3"。0は空 */
export const pm = n => n === 0 ? '' : n > 0 ? `+${n}` : `${n}`;
/** 係数×文字列: co(1,'x')='x', co(-1,'x')='-x', co(3,'x')='3x' */
export const co = (c, s) => { const t = Array.isArray(c) ? cf(...c) : String(c); return t === '1' ? s : t === '-1' ? '-' + s : t + s; };
/** 項を足し並べる: add(['2x','-3y','5']) */
export function add(...ts) { let o = ''; for (const t of ts.flat()) { const s = String(t); if (s === '' || s === '0' || s === '-0' || /^-?0[a-zA-Z(]/.test(s)) continue; o += o && s[0] !== '-' ? '+' + s : s; } return o || '0'; }
/** 多項式。poly([1,-3,2]) = "x^2-3x+2"。係数に [n,d] で分数 */
export function poly(cs, v = 'x') {
  const n = cs.length - 1;
  return add(cs.map((c, i) => {
    const z = Array.isArray(c) ? c[0] === 0 : c === 0; if (z) return '';
    const e = n - i, m = e === 0 ? '' : e === 1 ? v : `${v}^${e}`;
    return e === 0 ? (Array.isArray(c) ? fr(...c) : String(c)) : co(c, m);
  }));
}
/** √の整理: [外, 中] */
export function root(n) { let o = 1; for (let k = Math.floor(Math.sqrt(n)); k > 1; k--) if (n % (k * k) === 0) { o = k; n /= k * k; break; } return [o, n]; }
/** k√n / d を整理した文字列 */
export function rt(n, k = 1, d = 1) {
  if (n === 0 || k === 0) return '0';
  const [o, m] = root(n); let a = k * o; if (d < 0) { a = -a; d = -d; }
  if (m === 1) return fr(a, d);
  const g = gcd(a, d); a /= g; d /= g;
  const top = a === 1 ? `sqrt(${m})` : a === -1 ? `-sqrt(${m})` : `${a}sqrt(${m})`;
  return d === 1 ? top : `${top}/${d}`;
}
/** (p + k√n)/d を整理 */
export function surd(p, k, n, d = 1) {
  const [o, m] = root(n); k *= o; if (d < 0) { p = -p; k = -k; d = -d; }
  if (m === 1) return fr(p + k, d);
  if (n === 0 || k === 0) return fr(p, d);
  const g = gcd(gcd(p, k), d); p /= g; k /= g; d /= g;
  if (p === 0) return rt(m, k, d);
  const top = add(p, co(k, `sqrt(${m})`));
  return d === 1 ? top : `(${top})/${d}`;
}
/** ax^2+bx+c=0 の解(実数) */
export function qroots(a, b, c) { const D = b * b - 4 * a * c; if (D < 0) return null; if (D === 0) return [fr(-b, 2 * a)]; const s = Math.sqrt(D); if (Number.isInteger(s)) return [fr(-b - s, 2 * a), fr(-b + s, 2 * a)]; return a > 0 ? [surd(-b, -1, D, 2 * a), surd(-b, 1, D, 2 * a)] : [surd(-b, 1, D, 2 * a), surd(-b, -1, D, 2 * a)]; }
/** πの倍数 n/d·π */
export const piS = (n, d = 1) => { const s = fr(n, d); if (s === '0') return '0'; if (s.includes('/')) { const [a, b] = s.split('/'); return (a === '1' ? 'pi' : a === '-1' ? '-pi' : a + 'pi') + '/' + b; } return s === '1' ? 'pi' : s === '-1' ? '-pi' : s + 'pi'; };
/** TeX埋め込み */
export const m = s => '$' + tx(s) + '$';
export const M = s => '$$' + tx(s) + '$$';
export const nCr = (n, r) => { let v = 1; for (let i = 0; i < r; i++) v = v * (n - i) / (i + 1); return Math.round(v); };
export const nPr = (n, r) => { let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v; };
export const fact = n => nPr(n, n);
export const sum = a => a.reduce((x, y) => x + y, 0);

// ---- 検算(テスト用。問題と一緒に返すと tests が独立に確かめる) ----
export const near = (a, b, tol = 1e-6) => { const f = x => typeof x === 'number' ? x : val(x); const p = f(a), q = f(b); return close(p, q, tol); };
/** F の導関数が f か */
export const isDeriv = (F, f, xs = [0.37, 0.81, 1.23]) => { const G = compile(F), g = compile(f), h = 1e-5; return xs.every(x => { const d = (G(x + h) - G(x - h)) / (2 * h), e = g(x); return Number.isNaN(d) || Number.isNaN(e) ? false : Math.abs(d - e) < 1e-4 * (1 + Math.abs(e)); }); };
/** 定積分(シンプソン) */
export function quad(f, a, b, n = 4000) { const g = typeof f === 'string' ? compile(f) : f; const h = (b - a) / n; let s = 0; for (let i = 0; i <= n; i++) { const x = a + i * h; let y = g(x); if (!isFinite(y)) y = g(x + (i ? -1 : 1) * 1e-9); s += y * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); } return s * h / 3; }

/** 単元・問題の定義 */
export const G = (id, name, lv, f) => ({ id, name, lv, f });
/** 選択肢問題: ch(r, 正解, [誤答...]) */
export function choice(r, right, wrongs) { const all = r.shuffle([right, ...wrongs.filter((w, i) => w !== right && wrongs.indexOf(w) === i)]); return { type: 'choice', choices: all, ans: String(all.indexOf(right)) }; }

/** 生成器の返り値を画面・採点用の形にそろえる */
export function build(gen, seed) {
  let p = null;
  for (let k = 0; !p && k < 600; k++) p = gen.f(rng(seed + k * 1000003)); // 条件が悪い数値は null が返るので引き直す
  let fields;
  if (Array.isArray(p.a)) fields = p.a.map(x => Array.isArray(x) ? { label: x[0], ans: String(x[1]), unit: x[2] || '', ...(x[3] || {}) } : { label: '', unit: '', ...x });
  else if (p.a && typeof p.a === 'object') fields = [{ label: '', unit: '', ...p.a }];
  else fields = [{ label: p.label || '', ans: String(p.a), unit: p.unit || '', type: p.type, form: p.form, tol: p.tol }];
  return { q: p.q, fig: p.fig || '', solid: p.solid || null, fields, sol: p.sol || [], hint: p.hint || '', chk: p.chk, note: p.note || '' };
}
