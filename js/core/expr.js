// 数式エンジン: 入力文字列 → 構文木 → 値の評価 / TeX変換 / 採点
// 例) "2sqrt(3)", "2√3", "(x+1)(x-2)", "-3/2", "e^(2x)", "log(2,8)", "x<=-1, 3<x"

const FUNCS = ['sqrt', 'cbrt', 'sin', 'cos', 'tan', 'log', 'ln', 'abs', 'vec'];
const C = (re, im = 0) => ({ re, im });
const cadd = (a, b) => C(a.re + b.re, a.im + b.im);
const csub = (a, b) => C(a.re - b.re, a.im - b.im);
const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cabs = a => Math.hypot(a.re, a.im);
const cexp = a => { const r = Math.exp(a.re); return C(r * Math.cos(a.im), r * Math.sin(a.im)); };
const clog = a => C(Math.log(cabs(a)), Math.atan2(a.im, a.re));
const isReal = a => Math.abs(a.im) < 1e-12 * (1 + Math.abs(a.re));
function cpow(a, b) {
  if (isReal(a) && isReal(b)) {
    if (Number.isInteger(b.re) || a.re >= 0) return C(Math.pow(a.re, b.re));
  }
  if (isReal(b) && Number.isInteger(b.re) && Math.abs(b.re) < 200) {
    let r = C(1), n = Math.abs(b.re), x = a;
    while (n) { if (n & 1) r = cmul(r, x); x = cmul(x, x); n >>= 1; }
    return b.re < 0 ? cdiv(C(1), r) : r;
  }
  if (cabs(a) === 0) return C(0);
  return cexp(cmul(b, clog(a)));
}
const csin = a => C(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
const ccos = a => C(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));

// ---------- 字句解析 ----------
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
export function normalize(s) {
  return String(s)
    .replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/　/g, ' ').replace(/[×・∙⋅]/g, '*').replace(/÷/g, '/').replace(/[−–—ー]/g, '-')
    .replace(/√/g, 'sqrt').replace(/π/g, ' pi ').replace(/θ/g, ' theta ')
    .replace(/[≦≤]/g, '<=').replace(/[≧≥]/g, '>=').replace(/=</g, '<=').replace(/=>/g, '>=')
    .replace(/[、，]/g, ',').replace(/。/g, '.')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));
}
function lex(src) {
  const s = normalize(src), out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]), s: num[0] }); i += num[0].length; continue; }
    if (/[a-zA-Z]/.test(c)) {
      const rest = s.slice(i);
      const f = FUNCS.find(f => rest.startsWith(f));
      if (f) { out.push({ t: 'fn', v: f }); i += f.length; continue; }
      if (rest.startsWith('pi')) { out.push({ t: 'const', v: 'pi' }); i += 2; continue; }
      const gk = ['theta', 'alpha', 'beta'].find(g => rest.startsWith(g));
      if (gk) { out.push({ t: 'var', v: gk }); i += gk.length; continue; }
      if (c === 'e' || c === 'i') out.push({ t: 'const', v: c });
      else out.push({ t: 'var', v: c });
      i++; continue;
    }
    if ('+-*/^(),|!_'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error('使えない文字があります: ' + c);
  }
  return out;
}

// ---------- 構文解析 ----------
export function parse(src) {
  const tk = lex(src); let p = 0, inAbs = 0;
  const peek = () => tk[p], is = t => tk[p] && tk[p].t === t;
  const eat = t => { if (!is(t)) throw new Error(t === ')' ? 'かっこが閉じていません' : '式の形が正しくありません'); return tk[p++]; };
  function expr() {
    let l = term();
    while (is('+') || is('-')) { const o = tk[p++].t; l = { k: o, a: l, b: term() }; }
    return l;
  }
  function starts() {
    const t = peek(); if (!t) return false;
    return ['num', 'fn', 'const', 'var', '('].includes(t.t) || (t.t === '|' && !inAbs);
  }
  function term() {
    let l = unary();
    for (;;) {
      if (is('*')) { p++; l = { k: '*', a: l, b: unary() }; }
      else if (is('/')) { p++; l = { k: '/', a: l, b: unary() }; }
      else if (starts()) l = { k: '*', a: l, b: power(), im: true };
      else return l;
    }
  }
  function unary() {
    if (is('-')) { p++; return { k: 'neg', a: unary() }; }
    if (is('+')) { p++; return unary(); }
    // 暗黙の積 "2x" は割り算より強く結びつかない(1/2x = x/2)
    return power();
  }
  function power() {
    let b = atom();
    while (is('!')) { p++; b = { k: 'fact', a: b }; }
    if (is('^')) { p++; const e = is('-') || is('+') ? unary() : power(); return { k: '^', a: b, b: e }; }
    return b;
  }
  function atom() {
    const t = peek();
    if (!t) throw new Error('式が途中で終わっています');
    if (t.t === 'num') { p++; return { k: 'num', v: t.v, s: t.s }; }
    if (t.t === 'const') { p++; return { k: 'const', v: t.v }; }
    if (t.t === 'var') { p++; return { k: 'var', v: t.v }; }
    if (t.t === '(') { p++; const sv = inAbs; inAbs = 0; const e = expr(); inAbs = sv; eat(')'); return { k: 'par', a: e }; }
    if (t.t === '|') { p++; inAbs++; const e = expr(); inAbs--; eat('|'); return { k: 'fn', f: 'abs', a: e }; }
    if (t.t === 'fn') {
      p++; const f = t.v;
      let pw = null;
      if (is('^')) { p++; pw = atom(); }
      if (f === 'log' && is('_')) { p++; const base = atom(); const x = is('(') ? atom().a : power(); return wrap({ k: 'fn', f: 'log', base: base.k === 'par' ? base.a : base, a: x }, pw); }
      if (is('(')) {
        p++; const sv = inAbs; inAbs = 0; let e = expr(), node;
        if (f === 'log' && is(',')) { p++; const x = expr(); node = { k: 'fn', f, base: e, a: x }; } else node = { k: 'fn', f, a: e };
        inAbs = sv; eat(')'); return wrap(node, pw);
      }
      if (f === 'sqrt' || f === 'cbrt') { const a = is('-') ? unary() : atom(); return wrap({ k: 'fn', f, a }, pw); }
      // sin2x, sin x, log 3x など: 続く積をまとめて引数にする
      let a = is('-') ? unary() : power();
      while (is('num') || is('var') || is('const')) a = { k: '*', a, b: power(), im: true };
      if (is('/') && tk[p + 1] && tk[p + 1].t === 'num' && f !== 'log' && f !== 'ln') { p++; a = { k: '/', a, b: atom() }; }
      return wrap({ k: 'fn', f, a }, pw);
    }
    throw new Error('式の形が正しくありません');
  }
  const wrap = (n, pw) => pw ? { k: '^', a: n, b: pw } : n;
  if (!tk.length) throw new Error('まだ入力されていません');
  const r = expr();
  if (p < tk.length) throw new Error(tk[p].t === ')' ? 'かっこの数が合っていません' : '式の形が正しくありません');
  return r;
}

// ---------- 評価 ----------
const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
export function evalC(n, env = {}) {
  switch (n.k) {
    case 'num': return C(n.v);
    case 'const': return n.v === 'pi' ? C(Math.PI) : n.v === 'e' ? C(Math.E) : C(0, 1);
    case 'var': { if (!(n.v in env)) throw new Error('文字 ' + n.v + ' は使えません'); const v = env[n.v]; return typeof v === 'number' ? C(v) : v; }
    case 'par': return evalC(n.a, env);
    case 'neg': { const a = evalC(n.a, env); return C(-a.re, -a.im); }
    case '+': return cadd(evalC(n.a, env), evalC(n.b, env));
    case '-': return csub(evalC(n.a, env), evalC(n.b, env));
    case '*': return cmul(evalC(n.a, env), evalC(n.b, env));
    case '/': return cdiv(evalC(n.a, env), evalC(n.b, env));
    case '^': return cpow(evalC(n.a, env), evalC(n.b, env));
    case 'fact': return C(fact(evalC(n.a, env).re));
    case 'fn': {
      const a = evalC(n.a, env);
      switch (n.f) {
        case 'sqrt': return isReal(a) ? (a.re >= 0 ? C(Math.sqrt(a.re)) : C(0, Math.sqrt(-a.re))) : cpow(a, C(0.5));
        case 'cbrt': return C(Math.cbrt(a.re));
        case 'sin': return csin(a);
        case 'cos': return ccos(a);
        case 'tan': return cdiv(csin(a), ccos(a));
        case 'log': return n.base ? cdiv(clog(a), clog(evalC(n.base, env))) : clog(a);
        case 'ln': return clog(a);
        case 'abs': return C(cabs(a));
        case 'vec': return a;
      }
    }
  }
  throw new Error('評価できない式です');
}
export const val = (s, env) => { const v = evalC(typeof s === 'string' ? parse(s) : s, env); return isReal(v) ? v.re : NaN; };
export function vars(n, set = new Set()) {
  if (!n || typeof n !== 'object') return set;
  if (n.k === 'var') set.add(n.v);
  for (const c of ['a', 'b', 'base']) if (n[c]) vars(n[c], set);
  return set;
}
/** 高速評価用(グラフ描画)。実数にならない点は NaN */
export function compile(src) { const n = parse(src); return x => { try { const v = evalC(n, { x }); return isReal(v) && isFinite(v.re) ? v.re : NaN; } catch { return NaN; } }; }

// ---------- TeX ----------
const PREC = { '+': 1, '-': 1, neg: 2, '*': 3, '/': 9, '^': 5 };
const VT = { theta: '\\theta ', alpha: '\\alpha ', beta: '\\beta ' };
export function toTeX(n) {
  const strip = x => x.k === 'par' ? strip(x.a) : x;
  const w = (x, min) => {
    const y = strip(x), s = toTeX(y);
    return (PREC[y.k] ?? 9) < min ? `\\left(${s}\\right)` : s;
  };
  switch (n.k) {
    case 'num': return n.s ?? String(n.v);
    case 'const': return n.v === 'pi' ? '\\pi ' : n.v;
    case 'var': return VT[n.v] ?? n.v;
    case 'par': return `\\left(${toTeX(n.a)}\\right)`;
    case 'neg': return '-' + w(n.a, 2.5);
    case '+': return toTeX(n.a) + '+' + w(n.b, 2.5);
    case '-': return toTeX(n.a) + '-' + w(n.b, 2.5);
    case '*': {
      if (n.a.k === 'neg') return '-' + toTeX({ ...n, a: n.a.a });
      const l = w(n.a, 3), r = w(n.b, 3), rb = strip(n.b);
      let q = rb; while (q.k === '*' || q.k === '^') q = strip(q.a);
      const needDot = q.k === 'num' || (q.k === '/' && strip(n.a).k !== 'num') && !n.im || (q.k === '/' && /\d$/.test(l));
      const la = strip(n.a); const fnl = la.k === 'fn' && ['sin', 'cos', 'tan', 'log', 'ln'].includes(la.f) || (la.k === '*' && strip(la.b).k === 'fn' && ['sin', 'cos', 'tan', 'log', 'ln'].includes(strip(la.b).f));
      return l + (needDot ? '\\cdot ' : fnl ? '\\,' : '') + r;
    }
    case '/': if (n.a.k === 'neg') return '-' + toTeX({ ...n, a: n.a.a }); return `\\frac{${toTeX(strip(n.a))}}{${toTeX(strip(n.b))}}`;
    case '^': {
      const b = strip(n.a), e = toTeX(strip(n.b));
      if (b.k === 'fn' && ['sin', 'cos', 'tan'].includes(b.f)) return `\\${b.f}^{${e}}${fnArg(b.a)}`;
      const s = toTeX(b);
      const plain = b.k === 'num' || b.k === 'var' || b.k === 'const' || (b.k === 'fn' && b.f === 'abs');
      return (plain ? s : `\\left(${s}\\right)`) + `^{${e}}`;
    }
    case 'fact': return w(n.a, 9) + '!';
    case 'fn':
      if (n.f === 'sqrt') return `\\sqrt{${toTeX(strip(n.a))}}`;
      if (n.f === 'cbrt') return `\\sqrt[3]{${toTeX(strip(n.a))}}`;
      if (n.f === 'abs') return `\\left|${toTeX(strip(n.a))}\\right|`;
      if (n.f === 'vec') return `\\vec{${toTeX(strip(n.a))}}`;
      if (n.f === 'ln') return `\\log ${fnArg(n.a)}`;
      return `\\${n.f}${n.base ? `_{${toTeX(strip(n.base))}}` : ''} ${fnArg(n.a)}`;
  }
  return '?';
  function fnArg(a) {
    a = strip(a);
    const simple = x => ['num', 'var', 'const', '/'].includes(x.k) || (x.k === 'fn' && ['sqrt', 'abs'].includes(x.f)) || (x.k === '^' && strip(x.a).k !== 'par') || (x.k === '*' && x.im && simple(strip(x.a)) && simple(strip(x.b)));
    return simple(a) ? ' ' + toTeX(a) : `\\left(${toTeX(a)}\\right)`;
  }
}
/** ASCII式 → TeX。カンマ区切りや不等式もOK */
export function tx(s) {
  s = String(s);
  if (/[<>≦≧≤≥]/.test(s)) return normalize(s).split(',').map(p => p.split(/(<=|>=|<|>)/).map(q => ({ '<=': '\\leqq ', '>=': '\\geqq ', '<': '<', '>': '>' }[q] ?? toTeX(parse(q)))).join('')).join(',\\ ');
  return splitTop(normalize(s)).map(q => toTeX(parse(q))).join(',\\ ');
}

// ---------- 採点 ----------
export function splitTop(s) {
  const out = []; let d = 0, cur = '';
  for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur); return out.map(x => x.trim()).filter(x => x !== '');
}
const POS = [0.731, 1.317, 1.873, 2.411, 0.419, 2.903, 1.109], NEG = [-0.613, -1.427, -2.171];
function envs(vs) {
  const out = []; let h = 7;
  for (let k = 0; k < 7; k++) { const e = {}; vs.forEach((v, i) => e[v] = POS[(k * 3 + i * 2 + k * i) % 7] + i * 0.0137 + k * 0.0071); out.push(e); }
  for (let k = 0; k < 3; k++) { const e = {}; vs.forEach((v, i) => { h = (h * 31 + 11) % 97; e[v] = (h & 1 ? NEG[(k + i) % 3] : POS[(k + i) % 7]) + i * 0.0137; }); if (vs.length === 1) e[vs[0]] = NEG[k]; out.push(e); }
  return out;
}
export function close(a, b, tol = 1e-9) { return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)); }
function sameC(a, b, tol) { return isFinite(a.re) && isFinite(b.re) && close(a.re, b.re, tol) && close(a.im, b.im, tol); }
export function equivalent(A, B, tol = 1e-8) {
  const a = typeof A === 'string' ? parse(A) : A, b = typeof B === 'string' ? parse(B) : B;
  const vs = [...new Set([...vars(a), ...vars(b)])].sort();
  if (!vs.length) return sameC(evalC(a), evalC(b), tol);
  let ok = 0;
  for (const e of envs(vs)) {
    const x = evalC(a, e), y = evalC(b, e);
    if (!isFinite(x.re) || !isFinite(y.re) || !isFinite(x.im) || !isFinite(y.im)) continue;
    const neg = Object.values(e).some(v => v < 0);
    if (neg && (!isReal(x) || !isReal(y))) continue; // 定義域の外
    if (!sameC(x, y, tol)) return false;
    ok++;
  }
  return ok >= 3;
}
const strip = x => x.k === 'par' ? strip(x.a) : x;
export function terms(n) { n = strip(n); return n.k === '+' || n.k === '-' ? [...terms(n.a), ...terms(n.b)] : n.k === 'neg' ? terms(n.a) : [n]; }
function factors(n) {
  n = strip(n);
  if (n.k === 'neg') return factors(n.a);
  if (n.k === '*') return [...factors(n.a), ...factors(n.b)];
  if (n.k === '/' && !vars(n.b).size) return factors(n.a);
  if (n.k === '^' && strip(n.b).k === 'num' && Number.isInteger(strip(n.b).v)) { const f = factors(n.a); return Array.from({ length: Math.min(12, strip(n.b).v) }, () => f).flat(); }
  return vars(n).size ? [n] : [];
}
function hasProductOfSums(n) {
  if (!n || typeof n !== 'object') return false;
  if (n.k === '*' || n.k === '^') { const s = x => { const y = strip(x); return (y.k === '+' || y.k === '-') && vars(y).size > 0; }; if (s(n.a) || (n.k === '*' && s(n.b))) return true; }
  return ['a', 'b'].some(c => n[c] && hasProductOfSums(n[c]));
}
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
/** 約分・根号の整理など「答えの形」の指摘。問題なければ null */
export function tidyNote(n) {
  let note = null;
  const isInt = x => { x = strip(x); if (x.k === 'neg') x = strip(x.a); return x.k === 'num' && Number.isInteger(x.v) ? x.v : null; };
  const coef = x => { x = strip(x); if (x.k === 'neg') return coef(x.a); const i = isInt(x); if (i !== null) return i; if (x.k === '*') { const l = coef(x.a), r = coef(x.b); return l * r; } if (x.k === '+' || x.k === '-') return gcd(coef(x.a), coef(x.b)); return 1; };
  const hasRoot = x => { x = strip(x); return x.k === 'fn' && x.f === 'sqrt' || ['a', 'b'].some(c => x[c] && hasRoot(x[c])); };
  (function go(x) {
    if (!x || typeof x !== 'object' || note) return;
    if (x.k === '/') {
      const a = coef(x.a), b = coef(x.b);
      if (b && gcd(a, b) > 1) note = '約分できます';
      else if (isInt(x.b) === 1) note = '分母の1は不要です';
      else if (hasRoot(x.b)) note = '分母を有理化しましょう';
    }
    if (x.k === 'fn' && x.f === 'sqrt') { const v = isInt(x.a); if (v !== null && v >= 0) { if (Number.isInteger(Math.sqrt(v))) note = '√ が外せます'; else for (let k = 2; k * k <= v; k++) if (v % (k * k) === 0) note = '√ の中をもっと簡単にできます'; } }
    if ((x.k === '+' || x.k === '-') && !vars(x).size) { const c = terms(x).filter(t => isInt(t) !== null); if (c.length > 1) note = '計算の途中です。最後までまとめましょう'; }
    if (x.k === '*' && isInt(x.a) !== null && isInt(x.b) !== null) note = '計算の途中です。最後までまとめましょう';
    for (const c of ['a', 'b', 'base']) go(x[c]);
  })(n);
  return note;
}
// 不等式の解 → 区間の和
function intervals(src) {
  const parts = normalize(src).replace(/または|or/g, ',').split(',').filter(s => s.trim());
  return parts.map(p => {
    const q = p.split(/(<=|>=|<|>)/);
    if (q.length !== 3 && q.length !== 5) throw new Error('「x<2」「-1<x<3」の形で入力してください');
    const seg = []; for (let i = 0; i + 2 < q.length; i += 2) seg.push([q[i], q[i + 1], q[i + 2]]);
    let lo = -Infinity, hi = Infinity, lc = false, hc = false, v = null;
    for (let [a, o, b] of seg) {
      const A = parse(a), B = parse(b); let x, y;
      if (vars(A).size === 1 && !vars(B).size) { x = A; y = B; } else if (vars(B).size === 1 && !vars(A).size) { x = B; y = A; o = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[o]; } else throw new Error('不等式の形が正しくありません');
      if (strip(x).k !== 'var') throw new Error('左辺を文字1つにして解いてください');
      v = strip(x).v; const c = val(y);
      if (o[0] === '<') { hi = c; hc = o.length > 1; } else { lo = c; lc = o.length > 1; }
    }
    return { lo, hi, lc, hc, v };
  }).sort((a, b) => a.lo - b.lo);
}
const sameIv = (a, b) => a.length === b.length && a.every((x, i) => { const y = b[i]; const e = (p, q) => p === q || close(p, q, 1e-8); return e(x.lo, y.lo) && e(x.hi, y.hi) && x.v === y.v && (x.lo === -Infinity || x.lc === y.lc) && (x.hi === Infinity || x.hc === y.hc); });

/**
 * 採点。field = {ans, type?, form?, tol?}
 * type: 省略(式・数) / 'set'(順不同の複数) / 'ineq'(不等式) / 'choice'
 * form: 'factor'(因数分解) / 'expand'(展開) / 'simp'(同類項整理) / 'any'(形を問わない)
 * 戻り値 {r:'ok'|'near'|'ng'|'err', msg?}  near = 値は正しいが形を直せる
 */
export function grade(input, field) {
  const type = field.type || 'expr';
  if (type === 'choice') return { r: String(input) === String(field.ans) ? 'ok' : 'ng' };
  input = String(input ?? '').trim();
  if (!input) return { r: 'err', msg: 'まだ入力されていません' };
  try {
    if (type === 'ineq') {
      if (!/[<>≦≧≤≥]/.test(normalize(input))) return { r: 'err', msg: '不等号を使って答えてください(例: x<2)' };
      return { r: sameIv(intervals(input), intervals(field.ans)) ? 'ok' : 'ng' };
    }
    input = normalize(input).replace(/^\s*[a-zA-Z]+\s*(\([a-z]\))?\s*=\s*/, '').replace(/±/g, '+-');
    if (type === 'set') {
      const exp = []; for (const s of splitTop(input.replace(/[xyn]\s*=/g, ''))) if (s.includes('+-')) { exp.push(s.replace('+-', '+'), s.replace('+-', '-')); } else exp.push(s);
      const want = splitTop(normalize(field.ans)), A = exp.map(parse), W = want.map(parse);
      const used = new Set(); let hit = 0;
      for (const a of A) { const j = W.findIndex((w, k) => !used.has(k) && equivalent(a, w)); if (j >= 0) { used.add(j); hit++; } }
      if (hit === W.length && A.length === W.length) { const nt = A.map(tidyNote).find(Boolean); return nt && field.form !== 'any' ? { r: 'near', msg: nt } : { r: 'ok' }; }
      if (hit === A.length && A.length < W.length) return { r: 'near', msg: `合っていますが、答えはほかにもあります(${A.length}個 → 全部で${W.length}個)` };
      return { r: 'ng' };
    }
    const a = parse(input), b = parse(field.ans);
    if (splitTop(input).length > 1) return { r: 'err', msg: '答えは1つだけ入力してください' };
    if (field.tol) { const x = evalC(a); return { r: Math.abs(x.re - evalC(b).re) <= field.tol ? 'ok' : 'ng' }; }
    const extra = [...vars(a)].filter(v => !vars(b).has(v));
    if (!equivalent(a, b)) {
      if (vars(b).has('C') && !vars(a).has('C') && equivalent({ k: '+', a, b: { k: 'var', v: 'C' } }, b)) return { r: 'near', msg: '積分定数 C を忘れていませんか?' };
      return { r: 'ng', msg: extra.length ? `文字 ${extra.join(', ')} は答えに出てこないはずです` : undefined };
    }
    const f = field.form;
    if (f === 'any') return { r: 'ok' };
    if (f === 'factor') {
      const need = factors(b).length, got = factors(a).length, tp = terms(a).length;
      if (tp > 1 || got < need) return { r: 'near', msg: 'まだ因数分解できます' };
      if (Math.abs(factorsConst(a)) !== Math.abs(factorsConst(b))) return { r: 'near', msg: '共通因数をかっこの外に出しきりましょう' };
      return { r: 'ok' };
    }
    if (f === 'expand' && hasProductOfSums(a)) return { r: 'near', msg: 'まだ展開できます' };
    if ((f === 'expand' || f === 'simp') && terms(a).length > terms(b).length) return { r: 'near', msg: '同類項をまとめましょう' };
    const nt = tidyNote(a);
    if (nt && !tidyNote(b)) return { r: 'near', msg: nt };
    return { r: 'ok' };
  } catch (e) { return { r: 'err', msg: e.message }; }
}
function factorsConst(n) {
  n = strip(n);
  if (!vars(n).size) return 1; // かっこの外の定数は数えない
  if (n.k === 'neg') return factorsConst(n.a);
  if (n.k === '*') return factorsConst(n.a) * factorsConst(n.b);
  if (n.k === '/') return factorsConst(n.a) / factorsConst(n.b);
  if (n.k === '^') { const e = strip(n.b); return e.k === 'num' ? Math.pow(factorsConst(n.a), e.v) : 1; }
  // 一次式などの係数の最大公約数(整数係数のときだけ)
  const cs = terms(n).map(t => factorsConst1(t));
  return cs.every(Number.isInteger) ? cs.reduce(gcd, 0) : 1;
}
function factorsConst1(t) { t = strip(t); if (!vars(t).size) return evalC(t).re; if (t.k === 'neg') return factorsConst1(t.a); if (t.k === '*') return factorsConst1(t.a) * factorsConst1(t.b); if (t.k === '/') return factorsConst1(t.a) / factorsConst1(t.b); return 1; }
