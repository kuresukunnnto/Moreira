import { T, G, m, M, tx, fr, cf, P, pm, co, add, poly, near, equivalent, choice, sum, gcd, lcm, piS, val } from '../core/kit.js';
import { fig, histFig } from '../core/fig.js';

export default [
{
  id: 'signed', name: '正負の数', grade: '中1', line: 'num', pre: [],
  pts: [
    ['符号のルールは2つだけ', T`足し算は「同符号なら絶対値の和に共通の符号、異符号なら絶対値の差に大きい方の符号」。かけ算・割り算は「**負の数が偶数個なら＋、奇数個なら−**」。`],
    ['引き算は足し算に直す', T`ひく数の符号を変えて足します。$$5-(-3)=5+(+3)=8$$`],
    ['計算の順序', T`**累乗 → かっこの中 → かけ算・割り算 → 足し算・引き算**。左から順ではありません。`],
    ['素因数分解', T`小さい素数から順に割っていきます。$60=2^2\times3\times5$ のように、同じ素数は指数でまとめます。`],
  ],
  fm: [['同符号の和', T`(-a)+(-b)=-(a+b)`], ['引き算の変形', T`a-(-b)=a+b`], ['累乗と符号', T`(-a)^2=a^2,\quad -a^2=-(a^2)`], ['分配法則', T`a(b+c)=ab+ac`]],
  ng: [T`$-3^2$ と $(-3)^2$ は別物です。$-3^2=-9$、$(-3)^2=9$。`, T`$12\div3\times2$ を $12\div6$ としない。左から順に $4\times2=8$。`],
  gens: [
    G('add', '加減', 1, r => { const n = r.int(3, 4), v = Array.from({ length: n }, () => r.nz(-15, 15)), ans = sum(v);
      const s = v.map((x, i) => i ? (r.next() < 0.5 ? '+' + (x < 0 ? `(${x})` : x) : '-' + (-x < 0 ? `(${-x})` : -x)) : x).join('');
      return { q: `次の計算をしなさい。\n$$${s}$$`, a: ans, chk: near(s, ans), hint: '引き算は、ひく数の符号を変えて足し算に直しましょう。', sol: [T`足し算だけの式に直すと、項は $${v.join(',\\ ')}$ です。`, T`正の項の和は $${sum(v.filter(x => x > 0))}$、負の項の和は $${sum(v.filter(x => x < 0))}$。`, T`合わせて $${ans}$`] }; }),
    G('mul', '乗除', 1, r => { const a = r.nz(-9, 9), b = r.nz(-9, 9), c = r.nz(-6, 6), d = a * b;
      const s = `${d}/${P(a)}*${P(c)}`, ans = d / a * c; return { q: T`次の計算をしなさい。
$$${d}\div${P(a)}\times${P(c)}$$`, a: ans, chk: near(s, ans), hint: '左から順に。負の数の個数で符号が決まります。', sol: [T`負の数は ${[d, a, c].filter(x => x < 0).length} 個なので、答えの符号は ${ans < 0 ? '−' : '＋'}。`, T`絶対値は $${Math.abs(d)}\div${Math.abs(a)}\times${Math.abs(c)}=${Math.abs(ans)}$`, T`よって $${ans}$`] }; }),
    G('mix', '四則の混じった計算', 2, r => { const a = r.nz(-9, 9), b = r.int(2, 5), c = r.nz(-6, 6), d = r.pick([2, 3, 4]), e = d * r.nz(-5, 5);
      const ans = a - b * b * c + e / d; return { q: T`次の計算をしなさい。
$$${a}-(-${b})^2\times${P(c)}+${P(e)}\div${d}$$`, a: ans, chk: near(`${a}-(-${b})^2*(${c})+(${e})/${d}`, ans), hint: '累乗 → 乗除 → 加減 の順です。', sol: [T`累乗：$(-${b})^2=${b * b}$`, T`乗除：$${b * b}\times${P(c)}=${b * b * c}$、$${P(e)}\div${d}=${e / d}$`, T`加減：$${a}-${P(b * b * c)}+${P(e / d)}=${ans}$`] }; }),
    G('frac', '分数の四則', 2, r => { const b = r.pick([2, 3, 4, 6]), d = r.pick([3, 4, 6, 9].filter(x => x !== b)), a = r.nz(-5, 5), c = r.nz(-7, 7), e = r.pick([-12, -18, -24, -36, 12, 18, 36]);
      const N = (a * d + c * b) * e, ans = fr(N, b * d); return { q: T`次の計算をしなさい。
$$\left(${tx(fr(a, b))}${c < 0 ? '-' : '+'}${tx(fr(Math.abs(c), d))}\right)\times${P(e)}$$`, a: ans, chk: near(`(${a}/${b}+(${c})/${d})*(${e})`, ans), hint: '分配法則を使うと、通分しないで計算できます。', sol: [T`分配法則で $${tx(fr(a, b))}\times${P(e)}=${tx(fr(a * e, b))}$、$${tx(fr(c, d))}\times${P(e)}=${tx(fr(c * e, d))}$`, T`足して $${tx(ans)}$`] }; }),
    G('prime', '素因数分解の利用', 2, r => { const ps = r.shuffle([2, 3, 5, 7]).slice(0, 2), k = r.pick([2, 3, 4, 5, 6]), n = ps[0] * ps[1] * k * k; let t = n, need = 1; const f = []; for (let p = 2; p <= t; p++) { let c = 0; while (t % p === 0) { t /= p; c++; } if (c) { f.push([p, c]); if (c % 2) need *= p; } }
      return { q: T`$${n}$ にできるだけ小さい自然数をかけて、ある自然数の2乗にしたい。どんな数をかければよいですか。`, a: need, chk: Number.isInteger(Math.sqrt(n * need)) && ![...Array(need - 1)].some((_, i) => Number.isInteger(Math.sqrt(n * (i + 1)))), hint: '素因数分解して、指数がすべて偶数になるようにします。', sol: [T`$${n}=${f.map(([p, c]) => c > 1 ? `${p}^${c}` : p).join('\\times ')}$`, T`2乗の数は、素因数分解の指数がすべて偶数です。指数が奇数なのは $${f.filter(x => x[1] % 2).map(x => x[0]).join(',\\ ')}$。`, T`よって $${need}$ をかけて $${n * need}=${Math.sqrt(n * need)}^2$`] }; }),
    G('avg', '仮平均', 2, r => { const base = r.pick([50, 60, 70, 150]), d = Array.from({ length: 4 }, () => r.nz(-12, 12)); let s = sum(d), last = -s % 5; d.push(last + 5 * r.int(-1, 1)); const ans = base + sum(d) / 5; const v = d.map(x => x > 0 ? '+' + x : x);
      return { q: T`5人の${base === 150 ? '身長' : 'テストの得点'}について、${base}${base === 150 ? 'cm' : '点'}との差が次のようになりました。5人の平均を求めなさい。
$$${v.join(',\\quad ')}$$`, a: ans, unit: base === 150 ? 'cm' : '点', chk: near(sum(d.map(x => base + x)) / 5, ans), hint: '差の平均を求めて、基準に足します。', sol: [T`差の合計は $${sum(d)}$、差の平均は $${sum(d)}\div5=${sum(d) / 5}$`, T`平均は $${base}${sum(d) < 0 ? '-' : '+'}${Math.abs(sum(d) / 5)}=${ans}$`] }; }),
  ],
},
{
  id: 'letters', name: '文字式', grade: '中1', line: 'num', pre: ['signed'],
  pts: [
    ['表し方の約束', T`×は省く、数は文字の前、同じ文字は指数、÷は分数。$a\times(-3)\times a=-3a^2$、$x\div4=\dfrac{x}{4}$。`],
    ['同類項をまとめる', T`文字の部分が同じ項は、係数どうしを計算します。$5x-3+2x+7=7x+4$`],
    ['かっこを外す', T`かっこの前が−なら、**中の符号を全部変える**。$-(2x-5)=-2x+5$`],
    ['数量を表す', T`割合：$a$ 円の $p\%$ は $\dfrac{p}{100}a$ 円。速さ：道のり＝速さ×時間。単位をそろえてから式にします。`],
  ],
  fm: [['分配法則', T`m(a+b)=ma+mb`], ['マイナスのかっこ', T`-(a-b)=-a+b`], ['p% 引き', T`a\left(1-\frac{p}{100}\right)`], ['2けたの自然数', T`10a+b`]],
  ng: [T`$3(x-2)=3x-2$ は誤り。後ろの項にもかけて $3x-6$。`, T`$\dfrac{2x+4}{2}=x+4$ は誤り。両方の項を割って $x+2$。`],
  gens: [
    G('sub', '式の値', 1, r => { const a = r.nz(-5, 5), b = r.nz(-9, 9), c = r.nz(-6, 6), sq = r.next() < 0.5; const e = sq ? poly([a, b, 0]) : poly([a, b]); const ans = sq ? a * c * c + b * c : a * c + b;
      return { q: T`$x=${c}$ のとき、${m(e)} の値を求めなさい。`, a: ans, chk: near(val(e, { x: c }), ans), hint: '負の数は、かっこをつけて代入します。', sol: [T`代入すると $${sq ? `${a}\\times${P(c)}^2${b < 0 ? '-' : '+'}${Math.abs(b)}\\times${P(c)}` : `${a}\\times${P(c)}${pm(b)}`}$`, sq ? T`$=${a}\times${c * c}${b < 0 ? '-' : '+'}${P(Math.abs(b) * c)}=${a * c * c}${pm(b * c)}$` : T`$=${a * c}${pm(b)}$`, T`$=${ans}$`] }; }),
    G('lin', '一次式の計算', 1, r => { const a = r.nz(-5, 5), b = r.int(1, 6), c = r.nz(-7, 7), d = r.int(2, 5), e = r.int(1, 6), f = r.nz(-7, 7), s = r.sign(); const A = a * b + s * d * e, B = a * c + s * d * f; const ans = poly([A, B]);
      const q = `${a === 1 ? '' : a === -1 ? '-' : a}(${poly([b, c])})${s > 0 ? '+' : '-'}${d}(${poly([e, f])})`; return { q: `次の計算をしなさい。\n${M(q)}`, a: { ans, form: 'simp' }, chk: equivalent(q, ans), hint: '分配法則でかっこを外してから、同類項をまとめます。', sol: [T`かっこを外して $${tx(add(co(a * b, 'x'), a * c, co(s * d * e, 'x'), s * d * f))}$`, T`同類項をまとめて $${tx(ans)}$`] }; }),
    G('frac', '分数の形の一次式', 2, r => { const [p, q] = r.pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 2]]), a = r.int(1, 4), b = r.nz(-5, 5), c = r.int(1, 4), d = r.nz(-5, 5), L = lcm(p, q), u = L / p, v = L / q; const A = a * u - c * v, B = b * u - d * v; const g = gcd(gcd(A, B), L) || 1; const ans = A === 0 && B === 0 ? '0' : L / g === 1 ? poly([A / g, B / g]) : `(${poly([A / g, B / g])})/${L / g}`; const s = `(${poly([a, b])})/${p}-(${poly([c, d])})/${q}`;
      return { q: `次の計算をしなさい。\n${M(s)}`, a: { ans, form: 'any' }, chk: equivalent(s, ans), hint: '通分して1つの分数にまとめます。方程式ではないので、分母を払ってはいけません。', sol: [T`通分して $\dfrac{${u === 1 ? '' : u}(${poly([a, b])})-${v === 1 ? '' : v}(${poly([c, d])})}{${L}}$`, T`分子は $${poly([A, B])}$`, T`答えは $${tx(ans)}$`] }; }),
    G('expr', '数量を式に表す', 1, r => { const k = r.int(0, 3); if (k === 0) { const p = r.pick([10, 15, 20, 30, 40]); return { q: T`定価 $a$ 円の品物を $${p}\%$ 引きで買ったときの代金を、$a$ を使った式で表しなさい。`, a: fr(100 - p, 100) .replace(/^(.*)$/, '($1)a'), unit: '円', chk: near(val(`(${fr(100 - p, 100)})a`, { a: 100 }), 100 - p), sol: [T`$${p}\%$ 引きは、定価の $${100 - p}\%$ を払うこと。`, T`$a\times\dfrac{${100 - p}}{100}=${tx(`(${fr(100 - p, 100)})a`)}$ (円)`] }; }
      if (k === 1) { const v = r.pick([60, 70, 80]), t = r.int(5, 15), d = r.pick([2, 3, 4]); return { q: T`$${d}\,\mathrm{km}$ はなれた駅まで、分速 $${v}\,\mathrm{m}$ で $x$ 分歩きました。残りの道のりは何 $\mathrm{m}$ ですか。$x$ を使って表しなさい。`, a: `${d * 1000}-${v}x`, unit: 'm', chk: near(val(`${d * 1000}-${v}x`, { x: t }), d * 1000 - v * t), hint: '単位をmにそろえましょう。', sol: [T`$${d}\,\mathrm{km}=${d * 1000}\,\mathrm{m}$`, T`歩いた道のりは $${v}x\,\mathrm{m}$ なので、残りは $${d * 1000}-${v}x$ (m)`] }; }
      if (k === 2) { const b = r.int(2, 9); return { q: T`十の位の数が $a$、一の位の数が $${b}$ の2けたの自然数を、$a$ を使って表しなさい。`, a: `10a+${b}`, chk: true, sol: [T`十の位の $a$ は $10a$ を表すので、$10a+${b}$`] }; }
      const n = r.int(2, 5), w = r.int(2, 6); return { q: T`$1$ 本 $x$ 円の鉛筆 $${n}$ 本と、$1$ 冊 $y$ 円のノート $${w}$ 冊を買い、$2000$ 円を出したときのおつりを式で表しなさい。`, a: `2000-${n}x-${w}y`, unit: '円', chk: near(val(`2000-${n}x-${w}y`, { x: 100, y: 200 }), 2000 - 100 * n - 200 * w), sol: [T`代金は $${n}x+${w}y$ 円`, T`おつりは $2000-(${n}x+${w}y)=2000-${n}x-${w}y$ (円)`] }; }),
    G('match', '規則性と文字式', 3, r => { const s = r.pick([['正三角形', 3], ['正方形', 4], ['正五角形', 5], ['正六角形', 6]]), d = s[1] - 1; return { q: T`同じ長さの棒を使い、${s[0]}を横に1列に並べて、となりどうしが1辺を共有するようにつなげます。${s[0]}を $n$ 個つくるのに必要な棒の本数を、$n$ を使った式で表しなさい。`, a: { ans: `${d}n+1`, form: 'simp' }, chk: true, hint: '1個増えるごとに、棒は何本増えますか?', sol: [T`1個目に $${s[1]}$ 本、2個目からは $${d}$ 本ずつ増えます。`, T`$${s[1]}+${d}(n-1)=${d}n+1$ (本)`] }; }),
  ],
},
{
  id: 'lineq', name: '一次方程式', grade: '中1', line: 'num', pre: ['letters'],
  pts: [
    ['移項', T`項を反対側へ移すと**符号が変わる**。文字の項は左辺へ、数の項は右辺へ集めます。`],
    ['分数・小数は先に消す', T`分母の最小公倍数や10、100を**両辺の全部の項に**かけて、整数の式に直します。`],
    ['比例式', T`$a:b=c:d$ ならば $ad=bc$(外側どうしの積＝内側どうしの積)。`],
    ['文章題の手順', T`①何を $x$ とするか決める ②等しい2つの量を見つけて式にする ③解く ④**答えが問題に合うか確かめる**。`],
  ],
  fm: [['比例式の性質', T`a:b=c:d\ \Rightarrow\ ad=bc`], ['速さ', T`\text{時間}=\frac{\text{道のり}}{\text{速さ}}`], ['食塩の量', T`\text{食塩水}\times\frac{\text{濃度}(\%)}{100}`]],
  ng: [T`$\dfrac{x}{2}+1=\dfrac{x}{3}$ に6をかけるとき、$+1$ にも忘れずに6をかけます。`, '求めた x がそのまま答えとは限りません。何を聞かれているかを読み直しましょう。'],
  gens: [
    G('basic', '基本の方程式', 1, r => { const x = r.nz(-9, 9), a = r.nz(-7, 9), c = r.until(() => r.nz(-7, 9), v => v !== a), b = r.nz(-12, 12), d = (a - c) * x + b; return { q: `次の方程式を解きなさい。\n$$${poly([a, b])}=${poly([c, d])}$$`, label: 'x =', a: x, chk: a * x + b === c * x + d, hint: 'x の項を左辺、数を右辺に移項します。', sol: [T`移項して $${tx(add(co(a, 'x'), co(-c, 'x')))}=${tx(add(d, -b))}$`, T`$${tx(co(a - c, 'x'))}=${d - b}$`, T`$x=${x}$`] }; }),
    G('par', 'かっこのある方程式', 1, r => { const x = r.nz(-8, 8), a = r.int(2, 6), b = r.nz(-6, 6), c = r.until(() => r.nz(-5, 5), v => v !== a), d = a * (x + b) - c * x; return { q: `次の方程式を解きなさい。\n$$${a}(${poly([1, b])})=${poly([c, d])}$$`, label: 'x =', a: x, chk: a * (x + b) === c * x + d, hint: 'まずかっこを外します。', sol: [T`かっこを外して $${poly([a, a * b])}=${poly([c, d])}$`, T`移項して $${tx(co(a - c, 'x'))}=${d - a * b}$`, T`$x=${x}$`] }; }),
    G('frac', '分数の方程式', 2, r => { const [p, q] = r.pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 5]]), L = lcm(p, q), x = r.nz(-9, 9), a = r.int(1, 4), b = r.nz(-6, 6), c = r.int(1, 3); const R = r.until(() => [r.int(1, 4), r.int(-8, 8)], ([, e]) => true); const u = L / p, v = L / q; const rhs = u * (a * x + b) - v * c * x; /* (ax+b)/p - cx/q = rhs/L */ if (a * u === c * v) return G0(r); const rr = fr(rhs, L);
      return { q: T`次の方程式を解きなさい。
$$\frac{${poly([a, b])}}{${p}}-\frac{${co(c, 'x')}}{${q}}=${tx(rr)}$$`, label: 'x =', a: x, chk: near((a * x + b) / p - c * x / q, rr), hint: T`両辺に $${L}$ をかけて分母を払います。`, sol: [T`両辺に $${L}$ をかけて $${u === 1 ? '' : u}(${poly([a, b])})-${co(v * c, 'x')}=${rhs}$`, T`整理して $${tx(co(a * u - c * v, 'x'))}=${rhs - u * b}$`, T`$x=${x}$`] }; }),
    G('ratio', '比例式', 1, r => { const k = r.int(2, 7), a = r.int(2, 7), b = r.until(() => r.int(2, 9), v => v !== a && gcd(v, a) === 1), s = r.nz(-4, 5), x = a * k - s; return { q: T`次の比例式で、$x$ の値を求めなさい。
$$(${poly([1, s])}):${b * k}=${a}:${b}$$`, label: 'x =', a: x, chk: near((x + s) * b, b * k * a), hint: '外側の積 = 内側の積。', sol: [T`$${b}(${poly([1, s])})=${b * k}\times${a}$`, T`両辺を $${b}$ で割って $${poly([1, s])}=${a * k}$`, T`$x=${x}$`] }; }),
    G('word', '過不足・代金の問題', 2, r => { if (r.next() < 0.5) { const n = r.int(8, 35), a = r.int(3, 5), b = a + r.int(1, 2), e = r.int(3, 20), t = a * n + e, l = b * n - t; if (l <= 0) return wordCost(r); return { q: T`何人かの子どもにあめを配ります。1人に $${a}$ 個ずつ配ると $${e}$ 個余り、$${b}$ 個ずつ配ると $${l}$ 個足りません。子どもの人数を求めなさい。`, a: n, unit: '人', chk: a * n + e === b * n - l, hint: 'あめの総数を2通りの式で表します。', sol: [T`子どもを $x$ 人とすると、あめの数は $${a}x+${e}$ とも $${b}x-${l}$ とも表せます。`, T`$${a}x+${e}=${b}x-${l}$`, T`$x=${n}$`] }; } return wordCost(r); }),
    G('speed', '速さの問題', 3, r => { const [v, w] = r.pick([[60, 180], [50, 200], [80, 240], [60, 240], [70, 210], [60, 150], [75, 225]]), t = r.pick([6, 8, 10, 12, 15, 18]), x = v * t / (w - v); if (!Number.isInteger(x)) return wordCost(r); return { q: T`弟が家を出発し、分速 $${v}\,\mathrm{m}$ で駅へ向かいました。その $${t}$ 分後に兄が家を出発し、分速 $${w}\,\mathrm{m}$ で同じ道を追いかけました。兄は出発して何分後に弟に追いつきますか。`, a: x, unit: '分後', chk: w * x === v * (t + x), hint: '追いつくとき、2人の進んだ道のりは同じです。', sol: [T`兄が出発して $x$ 分後に追いつくとすると、弟は $(${t}+x)$ 分歩いています。`, T`$${w}x=${v}(${t}+x)$`, T`$${w - v}x=${v * t}$ より $x=${x}$`] }; }),
    G('salt', '食塩水の問題', 3, r => { const [p, q, s] = r.until(() => [r.int(3, 9), r.int(10, 18), r.int(5, 15)], ([p, q, s]) => s > p + 0 && s < q); const tot = (q - p) * r.pick([50, 100]); const x = tot * (q - s) / (q - p); return { q: T`$${p}\%$ の食塩水と $${q}\%$ の食塩水を混ぜて、$${s}\%$ の食塩水を $${tot}\,\mathrm{g}$ つくります。$${p}\%$ の食塩水は何 $\mathrm{g}$ 必要ですか。`, a: x, unit: 'g', chk: near(p * x + q * (tot - x), s * tot), hint: '混ぜる前後で、食塩の量は変わりません。', sol: [T`$${p}\%$ を $x\,\mathrm{g}$ とすると、$${q}\%$ は $(${tot}-x)\,\mathrm{g}$。`, T`食塩の量で $\dfrac{${p}}{100}x+\dfrac{${q}}{100}(${tot}-x)=\dfrac{${s}}{100}\times${tot}$`, T`両辺を100倍して $${p}x+${q * tot}-${q}x=${s * tot}$、$x=${x}$`] }; }),
  ],
},
{
  id: 'prop', name: '比例と反比例', grade: '中1', line: 'fun', pre: ['lineq'],
  pts: [
    ['比例', T`$y=ax$。$x$ が2倍、3倍になると $y$ も2倍、3倍。グラフは**原点を通る直線**。`],
    ['反比例', T`$y=\dfrac{a}{x}$。$x$ が2倍になると $y$ は $\dfrac12$ 倍。$xy=a$ が一定。グラフは**双曲線**で、軸とは交わりません。`],
    ['式の求め方', T`比例なら $a=\dfrac{y}{x}$、反比例なら $a=xy$。通る点の座標を代入すれば決まります。`],
  ],
  fm: [['比例', T`y=ax`], ['反比例', T`y=\frac{a}{x}\quad(xy=a)`], ['座標平面の三角形', T`\frac12\times\text{底辺}\times\text{高さ}`]],
  ng: ['「x が増えると y も増える」だけでは比例とは言えません。', '比例定数が負のとき、比例のグラフは右下がりになります。'],
  gens: [
    G('find', '式を求める', 1, r => { const inv = r.next() < 0.5, x = r.nz(-6, 6), a = inv ? x * r.nz(-6, 6) : r.nz(-6, 6), y = inv ? a / x : a * x; const ans = inv ? `${a}/x` : co(a, 'x'); return { q: T`$y$ は $x$ に${inv ? '反比例' : '比例'}し、$x=${x}$ のとき $y=${y}$ です。$y$ を $x$ の式で表しなさい。`, label: 'y =', a: { label: 'y =', ans, form: 'any' }, chk: near(val(ans, { x }), y), hint: inv ? T`$a=xy$ で比例定数が求められます。` : T`$y=ax$ に代入します。`, sol: inv ? [T`$y=\dfrac{a}{x}$ とおくと $a=xy=${x}\times${P(y)}=${a}$`, T`$y=${tx(ans)}$`] : [T`$y=ax$ とおくと $${y}=a\times${P(x)}$ より $a=${a}$`, T`$y=${tx(ans)}$`] }; }),
    G('val', '値を求める', 1, r => { const inv = r.next() < 0.5, x1 = r.nz(-6, 6), k = r.nz(-5, 5), a = inv ? x1 * k * 2 : k, y1 = inv ? a / x1 : a * x1, x2 = r.until(() => r.nz(-8, 8), v => v !== x1), y2 = inv ? fr(a, x2) : String(a * x2); return { q: T`$y$ は $x$ に${inv ? '反比例' : '比例'}し、$x=${x1}$ のとき $y=${y1}$ です。$x=${x2}$ のときの $y$ の値を求めなさい。`, label: 'y =', a: y2, chk: inv ? near(x1 * y1, `(${y2})*(${x2})`) : near(`(${y2})/(${x2})`, y1 / x1), hint: 'まず比例定数を求めます。', sol: [inv ? T`$a=${x1}\times${P(y1)}=${a}$ より $y=${tx(`${a}/x`)}$` : T`$a=${y1}\div${P(x1)}=${a}$ より $y=${co(a, 'x')}$`, T`$x=${x2}$ を代入して $y=${tx(y2)}$`] }; }),
    G('range', '変域', 2, r => { const inv = r.next() < 0.5; let a, p, q; if (inv) { p = r.int(1, 3); q = p * r.int(2, 4); a = q * r.int(1, 3) * r.sign(); } else { a = r.nz(-4, 4); p = r.int(-5, 0); q = r.int(1, 6); } const f = x => inv ? a / x : a * x, lo = Math.min(f(p), f(q)), hi = Math.max(f(p), f(q)); return { q: T`関数 $y=${tx(inv ? `${a}/x` : co(a, 'x'))}$ で、$x$ の変域が $${p}\leqq x\leqq ${q}$ のとき、$y$ の変域を求めなさい。`, a: { ans: `${lo}<=y<=${hi}`, type: 'ineq' }, chk: near(lo, Math.min(f(p), f(q), f((p + q) / 2 || 1))), hint: '両端の値を代入し、グラフの増減を思い浮かべます。', sol: [T`$x=${p}$ のとき $y=${f(p)}$、$x=${q}$ のとき $y=${f(q)}$`, T`この範囲で $y$ は${f(p) < f(q) ? '増加' : '減少'}するので $${lo}\leqq y\leqq ${hi}$`] }; }),
    G('gear', '反比例の利用', 2, r => { const z = r.pick([24, 30, 36, 40, 48]), n = r.pick([5, 6, 10, 15]), ds = [12, 15, 16, 18, 20, 32, 45, 60].filter(d => z * n % d === 0 && d !== z), w = r.pick(ds); return { q: T`歯の数が $${z}$ で毎分 $${n}$ 回転する歯車Aに、歯の数が $${w}$ の歯車Bがかみ合っています。歯車Bは毎分何回転しますか。`, a: z * n / w, unit: '回転', chk: near(w * (z * n / w), z * n), hint: 'かみ合う歯の数(歯数×回転数)は等しくなります。', sol: [T`Aは1分で $${z}\times${n}=${z * n}$ 個の歯が進みます。`, T`Bは $${z * n}\div${w}=${z * n / w}$ (回転)`] }; }),
    G('tri', 'グラフと三角形', 3, r => { const p = r.int(1, 4), k = r.int(1, 4), a = k * p * p, Q = r.pick([2, 3]); const px = p, py = k * p, qx = p * Q, qy = a / qx; const S2 = Math.abs(px * qy - qx * py); if (S2 === 0) return null; const ans = fr(k * p * p * (Q * Q - 1), 2 * Q);
      return { q: T`直線 $y=${co(k, 'x')}$ と双曲線 $y=\dfrac{${a}}{x}\ (x>0)$ の交点をAとします。双曲線上に $x$ 座標が $${qx}$ の点Bをとるとき、三角形OABの面積を求めなさい(Oは原点、座標の1目もりは1cm)。`, a: ans, unit: 'cm²', chk: near(S2 / 2, ans), fig: fig({ ax: [-0.6, qx + 1.2, -0.6, py + 1.2], stretch: 1, pts: { O: [0, 0], A: [px, py, [0.3, -1]], B: [qx, qy, [0.6, -1]] }, hide: 'O', dots: 'AB', poly: ['OAB'], fn: [[x => a / x, a / (py + 1.2), qx + 1.2]] }), hint: 'A、Bから x 軸に垂線を下ろし、台形を使います。', sol: [T`$${co(k, 'x')}=\dfrac{${a}}{x}$ となる正の $x$ は $${px}$ なので A$(${px},${py})$、B$(${qx},${tx(fr(a, qx))})$。`, T`A、Bから $x$ 軸に垂線AH、BKを下ろすと、△OAH と △OBK の面積はどちらも $\dfrac{${a}}{2}$ で等しい。`, T`だから △OAB＝台形AHKB＝$\dfrac12\left(${py}+${tx(fr(a, qx))}\right)\times(${qx}-${px})=${tx(ans)}$`] }; }),
  ],
},
{
  id: 'plane', name: '平面図形', grade: '中1', line: 'geo', pre: ['letters'],
  pts: [
    ['作図の3本柱', T`**垂直二等分線**は「2点から等しい距離」、**角の二等分線**は「2辺から等しい距離」、**垂線**は最短距離。文章の「等しい距離」をどれに読みかえるかが勝負です。`],
    ['図形の移動', '平行移動・回転移動・対称移動。どれも形と大きさは変わりません。'],
    ['おうぎ形', T`円の $\dfrac{a}{360}$ 倍、と考えれば公式は1つ。円周にも面積にも同じ割合をかけます。`],
    ['接線', '円の接線は、接点を通る半径に垂直です。'],
  ],
  fm: [['円', T`\ell=2\pi r,\quad S=\pi r^2`], ['おうぎ形の弧', T`\ell=2\pi r\times\frac{a}{360}`], ['おうぎ形の面積', T`S=\pi r^2\times\frac{a}{360}=\frac12\ell r`]],
  ng: ['おうぎ形の「周の長さ」は、弧に半径2本を足した長さです。', '半径と直径の読みまちがいに注意。'],
  gens: [
    G('arc', '弧の長さと面積', 1, r => { const R = r.pick([3, 4, 6, 8, 9, 10, 12]), a = r.pick([30, 45, 60, 90, 120, 135, 150, 240]), L = piS(2 * R * a, 360), S = piS(R * R * a, 360); return { q: T`半径 $${R}\,\mathrm{cm}$、中心角 $${a}^\circ$ のおうぎ形の弧の長さと面積を求めなさい。`, a: [['弧の長さ', L, 'cm'], ['面積', S, 'cm²']], chk: near(L, 2 * Math.PI * R * a / 360) && near(S, val(L) * R / 2), hint: T`円の $\dfrac{${a}}{360}$ 倍です。`, sol: [T`弧の長さ $=2\pi\times${R}\times\dfrac{${a}}{360}=${tx(L)}$`, T`面積 $=\pi\times${R}^2\times\dfrac{${a}}{360}=${tx(S)}$`] }; }),
    G('angle', '中心角を求める', 2, r => { const R = r.pick([4, 5, 6, 8, 9, 10, 12]), a = r.pick([30, 40, 45, 60, 72, 80, 90, 120, 135, 144, 160, 216]), k = r.next() < 0.5, g = k ? piS(2 * R * a, 360) : piS(R * R * a, 360); return { q: T`半径 $${R}\,\mathrm{cm}$、${k ? '弧の長さ' : '面積'} $${tx(g)}\,\mathrm{${k ? 'cm' : 'cm^2'}}$ のおうぎ形の中心角は何度ですか。`, a: a, unit: '度', chk: near(g, k ? Math.PI * R * a / 180 : Math.PI * R * R * a / 360), hint: '円全体に対する割合を考えます。', sol: [k ? T`円周は $${2 * R}\pi$。割合は $${tx(g)}\div${2 * R}\pi=${tx(fr(a, 360))}$` : T`円の面積は $${R * R}\pi$。割合は $${tx(g)}\div${R * R}\pi=${tx(fr(a, 360))}$`, T`中心角は $360\times${tx(fr(a, 360))}=${a}$ (度)`] }; }),
    G('shade', '複合図形の面積', 3, r => { const a = r.pick([4, 6, 8, 10, 12]), k = r.int(0, 2);
      const sq = { A: [0, 0], B: [a, 0], C: [a, a], D: [0, a] };
      if (k === 0) return { q: T`1辺 $${a}\,\mathrm{cm}$ の正方形ABCDの中に、AとCをそれぞれ中心とする半径 $${a}\,\mathrm{cm}$ の四分円をかきました。2つの四分円が重なった部分(葉の形)の面積を求めなさい。`, a: `${piS(a * a, 2)}-${a * a}`, unit: 'cm²', chk: near(2 * (Math.PI * a * a / 4) - a * a, `${piS(a * a, 2)}-${a * a}`), fig: fig({ pts: sq, poly: ['ABCD:none'], area: [[x => Math.sqrt(Math.max(0, a * a - x * x)), x => a - Math.sqrt(Math.max(0, a * a - (x - a) ** 2)), 0, a]], fn: [[x => Math.sqrt(Math.max(0, a * a - x * x)), 0, a], [x => a - Math.sqrt(Math.max(0, a * a - (x - a) ** 2)), 0, a]] }), hint: '四分円2つを足すと、正方形より重なりの分だけ大きくなります。', sol: [T`四分円2つの和 $2\times\dfrac14\pi\times${a}^2=${tx(piS(a * a, 2))}$`, T`これは「正方形＋重なり」なので、重なりは $${tx(piS(a * a, 2))}-${a * a}$`] };
      if (k === 1) return { q: T`1辺 $${a}\,\mathrm{cm}$ の正方形ABCDから、Aを中心とする半径 $${a}\,\mathrm{cm}$ の四分円を取り除いた部分の面積を求めなさい。`, a: `${a * a}-${piS(a * a, 4)}`, unit: 'cm²', chk: near(a * a - Math.PI * a * a / 4, `${a * a}-${piS(a * a, 4)}`), fig: fig({ pts: sq, poly: ['ABCD:none'], area: [[() => a, x => Math.sqrt(Math.max(0, a * a - x * x)), 0, a]], fn: [[x => Math.sqrt(Math.max(0, a * a - x * x)), 0, a]] }), sol: [T`正方形 $${a * a}$ から四分円 $\dfrac14\pi\times${a}^2=${tx(piS(a * a, 4))}$ をひいて $${a * a}-${tx(piS(a * a, 4))}$`] };
      const p = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]); return { q: T`$\angle C=90^\circ$、$AC=${p[0]}$、$BC=${p[1]}$、$AB=${p[2]}$ (cm) の直角三角形があります。各辺を直径とする半円を次のようにかきます。AC、BCの半円は三角形の外側に、ABの半円はCを通る側に。AC、BCの半円のうち、ABの半円からはみ出た2つの三日月形の面積の和を求めなさい。`, a: p[0] * p[1] / 2, unit: 'cm²', chk: near(Math.PI / 8 * (p[0] ** 2 + p[1] ** 2 - p[2] ** 2) + p[0] * p[1] / 2, p[0] * p[1] / 2), hint: '「小さい半円2つ＋三角形−大きい半円」です。', sol: [T`小さい半円2つの和は $\dfrac{\pi}{8}(${p[0]}^2+${p[1]}^2)=\dfrac{${p[0] ** 2 + p[1] ** 2}}{8}\pi$、大きい半円は $\dfrac{\pi}{8}\times${p[2]}^2=\dfrac{${p[2] ** 2}}{8}\pi$ で等しい。`, T`求める面積＝小半円2つ＋三角形−大半円＝三角形の面積 $=\dfrac12\times${p[0]}\times${p[1]}=${p[0] * p[1] / 2}$。これを「ヒポクラテスの月」といいます。`] }; }),
    G('cons', '作図の考え方', 1, r => { const q = r.pick([['2点A、Bから等しい距離にある点の集まり', '線分ABの垂直二等分線'], ['∠AOBの2辺OA、OBから等しい距離にある点の集まり(角の内部)', '∠AOBの二等分線'], ['円Oの周上の点Aにおける接線', 'Aを通りOAに垂直な直線'], ['3点A、B、Cを通る円の中心', '線分ABと線分BCの垂直二等分線の交点'], ['三角形の3辺すべてに接する円の中心', '2つの内角の二等分線の交点']]); return { q: `${q[0]}を作図するには、何をかけばよいですか。`, a: choice(r, q[1], ['線分ABの垂直二等分線', '∠AOBの二等分線', 'Aを通りOAに垂直な直線', '線分ABと線分BCの垂直二等分線の交点', '2つの内角の二等分線の交点'].filter(x => x !== q[1]).slice(0, 3)), sol: [`${q[0]}は、${q[1]}です。`, '「2点から等距離」は垂直二等分線、「2辺から等距離」は角の二等分線、と覚えましょう。'] }; }),
    G('roll', '転がる図形', 3, r => { const a = r.pick([3, 6, 9, 12]), n = 2; const L = piS(2 * n * a, 3); return { q: T`1辺 $${a}\,\mathrm{cm}$ の正三角形ABCを、直線 $\ell$ 上をすべらないように1回転(3回の回転移動)させます。はじめ辺BCが $\ell$ 上にあるとき、頂点Aが動いた道のりを求めなさい。`, a: L, unit: 'cm', chk: near(2 * 2 * Math.PI * a / 3, L), hint: '1回の移動で120°回転します。Aが中心になる回は動きません。', sol: [T`正三角形は1回に $180^\circ-60^\circ=120^\circ$ ずつ回転します。`, 'Aは、Cを中心、Aを中心、Bを中心とする3回の回転のうち、Aが中心の回は動きません。', T`よって $2\pi\times${a}\times\dfrac{120}{360}\times2=${tx(L)}$`] }; }),
  ],
},
{
  id: 'solid', name: '空間図形', grade: '中1', line: 'geo', pre: ['plane'],
  pts: [
    ['ねじれの位置', '平行でなく、交わりもしない2直線。直方体では「平行な辺」と「交わる辺」を先に消すと残ります。'],
    ['体積', T`柱は 底面積×高さ、錐はその $\dfrac13$。`],
    ['円錐の展開図', T`側面のおうぎ形の弧の長さ＝底面の円周。ここから **側面積 $=\pi r\ell$**($\ell$ は母線)、中心角 $=360^\circ\times\dfrac{r}{\ell}$。`],
    ['球', T`「身の上に心配ある参上」→ $\dfrac43\pi r^3$、「心配あるある」→ $4\pi r^2$。`],
  ],
  fm: [['円柱の体積', T`V=\pi r^2h`], ['円錐の体積', T`V=\frac13\pi r^2h`], ['円錐の側面積', T`S=\pi r\ell`], ['円錐の中心角', T`360^\circ\times\frac{r}{\ell}`], ['球の体積', T`V=\frac43\pi r^3`], ['球の表面積', T`S=4\pi r^2`]],
  ng: ['円錐の「高さ」と「母線」は別の長さです。体積は高さ、側面積は母線。', '表面積では底面を忘れないこと(円柱は2枚、円錐は1枚)。'],
  gens: [
    G('vol', '体積', 1, r => { const k = r.int(0, 3), R = r.int(2, 6), h = r.int(3, 12); if (k === 3) { const [a, b, c] = [r.int(3, 8), r.int(3, 8), r.int(3, 9)], v = fr(a * b * c, 3); return { q: T`底面が縦 $${a}\,\mathrm{cm}$、横 $${b}\,\mathrm{cm}$ の長方形で、高さが $${c}\,\mathrm{cm}$ の四角錐の体積を求めなさい。`, a: v, unit: 'cm³', chk: near(v, a * b * c / 3), sol: [T`$\dfrac13\times${a}\times${b}\times${c}=${tx(v)}$`] }; } const nm = ['円柱', '円錐', '球'][k], v = [piS(R * R * h), piS(R * R * h, 3), piS(4 * R ** 3, 3)][k]; return { q: k === 2 ? T`半径 $${R}\,\mathrm{cm}$ の球の体積を求めなさい。` : T`底面の半径が $${R}\,\mathrm{cm}$、高さが $${h}\,\mathrm{cm}$ の${nm}の体積を求めなさい。`, a: v, unit: 'cm³', chk: near(v, [Math.PI * R * R * h, Math.PI * R * R * h / 3, Math.PI * R ** 3 * 4 / 3][k]), sol: [[T`$\pi\times${R}^2\times${h}=${tx(v)}$`, T`$\dfrac13\pi\times${R}^2\times${h}=${tx(v)}$`, T`$\dfrac43\pi\times${R}^3=${tx(v)}$`][k]] }; }),
    G('surf', '円錐の表面積', 2, r => { const [R, L] = r.pick([[3, 5], [4, 5], [3, 9], [4, 12], [2, 6], [5, 10], [6, 10], [5, 13], [3, 12]]), s = piS(R * L + R * R), a = 360 * R / L; return { q: T`底面の半径が $${R}\,\mathrm{cm}$、母線の長さが $${L}\,\mathrm{cm}$ の円錐の表面積と、側面の展開図のおうぎ形の中心角を求めなさい。`, a: [['表面積', s, 'cm²'], ['中心角', fr(360 * R, L), '度']], chk: near(s, Math.PI * L * L * a / 360 + Math.PI * R * R), hint: T`側面積は $\pi r\ell$。`, sol: [T`側面積 $\pi\times${R}\times${L}=${R * L}\pi$、底面積 $${R * R}\pi$`, T`表面積 $${tx(s)}$`, T`中心角 $360\times\dfrac{${R}}{${L}}=${tx(fr(360 * R, L))}$ (度)`] }; }),
    G('skew', 'ねじれの位置', 1, r => { const V = 'ABCDEFGH', E = ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE', 'AE', 'BF', 'CG', 'DH'], pos = { A: [0, 0, 1], B: [1, 0, 1], C: [1, 1, 1], D: [0, 1, 1], E: [0, 0, 0], F: [1, 0, 0], G: [1, 1, 0], H: [0, 1, 0] }; const e = r.pick(E); const d = s => pos[s[1]].map((x, i) => x - pos[s[0]][i]); const par = (a, b) => { const p = d(a), q = d(b); return p.every((x, i) => Math.abs(x) === Math.abs(q[i])); }; const sk = E.filter(x => x !== e && !par(x, e) && ![...x].some(c => e.includes(c))); const others = E.filter(x => x !== e && !sk.includes(x)); const ask = r.pick(sk);
      return { q: T`図の直方体ABCD-EFGHで、辺${e}とねじれの位置にある辺を選びなさい。`, fig: cuboid(e), solid: { make: ['box', 5, 4, 4], segs: [[...e]] }, a: choice(r, '辺' + ask, r.shuffle(others).slice(0, 3).map(x => '辺' + x)), chk: sk.length === 4, hint: '平行な辺と、交わる辺を先に除きます。', sol: [`辺${e}と平行な辺は ${E.filter(x => x !== e && par(x, e)).join('、')}。`, `辺${e}と交わる辺は ${E.filter(x => x !== e && !par(x, e) && [...x].some(c => e.includes(c))).join('、')}。`, `残りの ${sk.join('、')} がねじれの位置です。`] }; }),
    G('rev', '回転体', 2, r => { const a = r.int(3, 6), b = r.int(2, 5), h = r.int(1, 4) * 3; if (r.next() < 0.5) { const v = piS(a * a * b * 3 + a * a * h, 3); return { q: T`半径 $${a}\,\mathrm{cm}$、高さ $${b}\,\mathrm{cm}$ の円柱の上に、底面の半径 $${a}\,\mathrm{cm}$、高さ $${h}\,\mathrm{cm}$ の円錐をぴったり重ねた立体の体積を求めなさい。`, a: v, unit: 'cm³', chk: near(v, Math.PI * a * a * (b + h / 3)), sol: [T`円柱 $\pi\times${a}^2\times${b}=${a * a * b}\pi$`, T`円錐 $\dfrac13\pi\times${a}^2\times${h}=${a * a * h / 3}\pi$`, T`合計 $${tx(v)}$`] }; } const p = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]), v = piS(p[0] * p[0] * p[1], 3); return { q: T`直角をはさむ2辺が $${p[0]}\,\mathrm{cm}$ と $${p[1]}\,\mathrm{cm}$、斜辺が $${p[2]}\,\mathrm{cm}$ の直角三角形を、$${p[1]}\,\mathrm{cm}$ の辺を軸として1回転させてできる立体の体積と表面積を求めなさい。`, a: [['体積', v, 'cm³'], ['表面積', piS(p[0] * p[0] + p[0] * p[2]), 'cm²']], chk: near(v, Math.PI * p[0] ** 2 * p[1] / 3), hint: '円錐になります。母線はどの辺?', sol: [T`底面の半径 $${p[0]}$、高さ $${p[1]}$、母線 $${p[2]}$ の円錐です。`, T`体積 $\dfrac13\pi\times${p[0]}^2\times${p[1]}=${tx(v)}$`, T`表面積 $\pi\times${p[0]}\times${p[2]}+\pi\times${p[0]}^2=${tx(piS(p[0] * p[0] + p[0] * p[2]))}$`] }; }),
    G('cube', '立方体の切断', 3, r => { const a = r.pick([4, 6, 8, 12]); const k = r.int(0, 1); if (k === 0) { const v = fr(a ** 3, 6); return { q: T`1辺 $${a}\,\mathrm{cm}$ の立方体ABCD-EFGHを、3点B、D、Eを通る平面で切ります。頂点Aを含む方の立体の体積を求めなさい。`, a: v, unit: 'cm³', fig: cuboid('', ['BD', 'DE', 'BE']), solid: { make: ['box', 4, 4, 4], cut: ['B', 'D', 'E', 'A'] }, chk: near(v, a ** 3 / 6), hint: 'A を頂点と見るより、三角形ABDを底面と見ましょう。', sol: ['Aを含むのは三角錐A-BDE。底面を△ABD、高さをAEと見ます。', T`$\dfrac13\times\left(\dfrac12\times${a}\times${a}\right)\times${a}=${tx(v)}$`] }; } const v = fr(a ** 3, 3); return { q: T`1辺 $${a}\,\mathrm{cm}$ の立方体ABCD-EFGHで、4点B、D、E、Gを頂点とする正四面体の体積を求めなさい。`, a: v, unit: 'cm³', fig: cuboid('', ['BD', 'DE', 'BE', 'BG', 'DG', 'EG']), solid: { make: ['box', 4, 4, 4], segs: ['BD', 'DE', 'BE', 'BG', 'DG', 'EG'].map(x => [...x]) }, chk: near(v, (a * Math.SQRT2) ** 3 / (6 * Math.SQRT2)), hint: '立方体から、四すみの三角錐を切り落とします。', sol: [T`切り落とす三角錐は4つで、1つの体積は立方体の $\dfrac16$。`, T`$${a ** 3}\times\left(1-\dfrac46\right)=${tx(v)}$`] }; }),
  ],
},
{
  id: 'data1', name: 'データの活用', grade: '中1', line: 'dat', pre: ['signed'],
  pts: [
    ['代表値は3つ', '平均値＝合計÷個数、中央値＝小さい順に並べたまん中、最頻値＝もっとも多い値(度数分布表では階級値)。'],
    ['相対度数', T`その階級の度数 ÷ 度数の合計。**合計が違うデータどうしを比べる**ときに使います。`],
    ['累積', '小さい階級から順に足し上げたものが累積度数・累積相対度数。「〇〇未満は全体の何割か」がすぐ読めます。'],
  ],
  fm: [['相対度数', T`\frac{\text{その階級の度数}}{\text{度数の合計}}`], ['平均値(度数分布表)', T`\frac{(\text{階級値}\times\text{度数})\text{の合計}}{\text{度数の合計}}`], ['範囲', T`\text{最大値}-\text{最小値}`]],
  ng: ['中央値は、必ず小さい順に並べかえてから。個数が偶数なら中央2つの平均です。'],
  gens: [
    G('rep', '代表値', 1, r => { const n = r.pick([7, 8, 9, 10]); let v; v = r.until(() => { const base = Array.from({ length: n - 2 }, () => r.int(1, 12)); const md = r.pick(base); return [...base, md, md]; }, a => { const c = {}; a.forEach(x => c[x] = (c[x] || 0) + 1); const mx = Math.max(...Object.values(c)); return Object.values(c).filter(x => x === mx).length === 1; }); const s = [...v].sort((a, b) => a - b), med = n % 2 ? String(s[(n - 1) / 2]) : fr(s[n / 2 - 1] + s[n / 2], 2), c = {}; v.forEach(x => c[x] = (c[x] || 0) + 1); const mode = +Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return { q: T`${n}人が10点以上も取れるゲームをした得点です。中央値、最頻値、範囲を求めなさい。
$$${r.shuffle(v).join(',\\ ')}$$`.replace('10点以上も取れる', ''), a: [['中央値', med, '点'], ['最頻値', mode, '点'], ['範囲', s[n - 1] - s[0], '点']], chk: v.length === n, hint: 'まず小さい順に並べます。', sol: [T`小さい順に $${s.join(',\\ ')}$`, n % 2 ? T`中央値は ${(n + 1) / 2} 番目の $${med}$` : T`中央値は ${n / 2} 番目と ${n / 2 + 1} 番目の平均で $${tx(med)}$`, T`もっとも多いのは $${mode}$、範囲は $${s[n - 1]}-${s[0]}=${s[n - 1] - s[0]}$`] }; }),
    G('rel', '相対度数', 1, r => { const N = r.pick([20, 25, 40, 50]), k = N / 5, f = r.int(1, 9) * (N === 25 ? 1 : N === 50 ? 1 : N / 20), ans = f / N; if (r.next() < 0.5) return { q: T`$${N}$ 人の記録のうち、ある階級の度数は $${f}$ 人でした。この階級の相対度数を小数で求めなさい。`, a: { ans: String(ans) }, chk: near(ans * N, f), sol: [T`$${f}\div${N}=${ans}$`] }; return { q: T`ある階級の相対度数は $${ans}$、度数は $${f}$ 人です。全体の人数を求めなさい。`, a: N, unit: '人', chk: near(ans * N, f), sol: [T`$${f}\div${ans}=${N}$ (人)`] }; }),
    G('hist', 'ヒストグラムを読む', 2, r => { const f = r.until(() => Array.from({ length: 5 }, () => r.int(1, 8)), a => { const mx = Math.max(...a); return a.filter(x => x === mx).length === 1 && sum(a) % 2 === 1 && sum(a) >= 15; }), N = sum(f), step = 5, lo = 10; let c = 0, i = 0; while (c + f[i] < (N + 1) / 2) c += f[i++]; const mi = f.indexOf(Math.max(...f)); return { q: T`あるクラス $${N}$ 人の通学時間(分)のヒストグラムです(例えば左端の階級は10分以上15分未満)。①最頻値と、②中央値が入る階級の階級値を求めなさい。`, fig: histFig(lo, step, f), a: [['①', fr(2 * (lo + mi * step) + step, 2), '分'], ['②', fr(2 * (lo + i * step) + step, 2), '分']], chk: true, hint: T`中央値は小さい方から $${(N + 1) / 2}$ 番目の人です。`, sol: [T`度数が最大の階級は $${lo + mi * step}$ 分以上 $${lo + mi * step + step}$ 分未満なので、最頻値(階級値)は $${lo + mi * step + step / 2}$ 分。`, T`$${(N + 1) / 2}$ 番目の人は、累積度数から $${lo + i * step}$ 分以上 $${lo + i * step + step}$ 分未満の階級に入ります。階級値は $${lo + i * step + step / 2}$ 分。`] }; }),
    G('mean', '平均から求める', 2, r => { const n = r.int(4, 6), v = Array.from({ length: n - 1 }, () => r.int(50, 95)), x = r.until(() => r.int(45, 98), x => (sum(v) + x) % n === 0), av = (sum(v) + x) / n; return { q: T`$${n}$ 回のテストのうち $${n - 1}$ 回の得点は $${v.join(',\\ ')}$ 点でした。$${n}$ 回の平均が $${av}$ 点のとき、残り1回の得点を求めなさい。`, a: x, unit: '点', chk: near((sum(v) + x) / n, av), hint: '合計 = 平均 × 回数。', sol: [T`合計は $${av}\times${n}=${av * n}$`, T`$${av * n}-${sum(v)}=${x}$ (点)`] }; }),
    G('table', '度数分布表の平均', 3, r => { const lo = 0, st = r.pick([4, 10]), f = r.until(() => Array.from({ length: 4 }, () => r.int(1, 8)), a => sum(a) === 20), mid = f.map((_, i) => lo + st * i + st / 2), T1 = sum(f.map((x, i) => x * mid[i])), av = T1 / 20; return { q: T`20人の1週間の読書時間(時間)の度数分布表です。平均値を求めなさい。
$$\begin{array}{c|c}\text{階級}&\text{度数}\\\hline ${f.map((x, i) => T`${st * i}\text{以上}${st * i + st}\text{未満}&${x}`).join('\\\\')}\\\hline\text{計}&20\end{array}$$`, a: String(av), unit: '時間', chk: near(av * 20, T1), hint: '階級値×度数の合計を20で割ります。', sol: [T`階級値は $${mid.join(',\\ ')}$`, T`$${mid.map((x, i) => `${x}\\times${f[i]}`).join('+')}=${T1}$`, T`$${T1}\div20=${av}$ (時間)`] }; }),
  ],
},
];

function wordCost(r) { const n = r.int(8, 15), a = r.pick([80, 100, 120]), b = a + r.pick([30, 40, 50]), x = r.int(2, n - 2), t = a * x + b * (n - x); return { q: T`1個 $${a}$ 円のりんごと1個 $${b}$ 円のなしを合わせて $${n}$ 個買い、代金は $${t}$ 円でした。りんごを何個買いましたか。`, a: x, unit: '個', chk: a * x + b * (n - x) === t, hint: 'りんごを x 個とすると、なしは何個?', sol: [T`りんごを $x$ 個とすると、なしは $(${n}-x)$ 個。`, T`$${a}x+${b}(${n}-x)=${t}$`, T`$-${b - a}x=${t - b * n}$ より $x=${x}$`] }; }
function G0(r) { const x = r.nz(-9, 9), a = r.int(2, 6), b = r.int(1, 9), c = fr(x, 1); const s = a * x + b; return { q: T`次の方程式を解きなさい。
$$\frac{${a}x+${b}}{3}=${tx(fr(s, 3))}$$`, label: 'x =', a: c, chk: near((a * x + b) / 3, fr(s, 3)), hint: '両辺に3をかけます。', sol: [T`$${a}x+${b}=${s}$`, T`$x=${x}$`] }; }
/** 直方体の見取図 */
export function cuboid(hot = '', extra = [], label = true) {
  const p = { A: [0, 3], B: [3.4, 3], C: [4.9, 4.3], D: [1.5, 4.3], E: [0, 0], F: [3.4, 0], G: [4.9, 1.3], H: [1.5, 1.3] }; const E = ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH:dash', 'HE:dash', 'AE', 'BF', 'CG', 'DH:dash'];
  return fig({ h: 210, w: 260, pts: p, seg: [...E.map(e => hot && e.startsWith(hot) ? hot + ':hot' : e), ...extra.map(e => e + ':hot')] });
}
