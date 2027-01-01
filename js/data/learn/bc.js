// 数C: 平面ベクトル・空間ベクトル
import { vecs, fig } from '../../core/lfig.js';
const T = String.raw;
export default {
'h-vec': [T`
# ベクトルは「向きと長さ」をもつ矢印 @comp
> 場所は関係ない。動き方だけを表す
「東へ $3$ km」と「$3$ km」はちがいます。前のほうには**向き**があります。このように、向きと大きさをもつ量を**ベクトル**といい、矢印で表します。
! ベクトル :: 始点 A から終点 B への矢印を $\overrightarrow{\mathrm{AB}}$ と書く。長さを大きさといい、$|\overrightarrow{\mathrm{AB}}|$ と書く。
* 向きと大きさが同じなら、**どこにあっても同じベクトル**
足し算は、矢印を**つなぐ**ことです。A から B へ、B から C へ進めば、結局 A から C へ進んだことになります。
% add :: $\overrightarrow{\mathrm{AB}}+\overrightarrow{\mathrm{BC}}=\overrightarrow{\mathrm{AC}}$
! 実数倍・逆ベクトル・零ベクトル :: $2\vec a$ は同じ向きで長さ $2$ 倍。$-\vec a$ は逆向きで同じ長さ。長さ $0$ のベクトルは $\vec0$。
引き算は、次の形で覚えると便利です。
* $\overrightarrow{\mathrm{AB}}=\overrightarrow{\mathrm{OB}}-\overrightarrow{\mathrm{OA}}$　(終点)−(始点)
E: 正六角形 ABCDEF の中心を O とし、$\overrightarrow{\mathrm{AB}}=\vec a,\ \overrightarrow{\mathrm{AF}}=\vec b$ とします。$\overrightarrow{\mathrm{AO}}$ と $\overrightarrow{\mathrm{AC}}$ を $\vec a,\ \vec b$ で表しなさい。
- 四角形 ABOF はひし形なので $\overrightarrow{\mathrm{AO}}=\vec a+\vec b$
- $\overrightarrow{\mathrm{BC}}$ は $\overrightarrow{\mathrm{AO}}$ と同じ向き、同じ長さなので $\vec a+\vec b$
- $\overrightarrow{\mathrm{AC}}=\overrightarrow{\mathrm{AB}}+\overrightarrow{\mathrm{BC}}=2\vec a+\vec b$
% hex :: 正六角形は、6つの正三角形に分かれる
Q: $\overrightarrow{\mathrm{PQ}}+\overrightarrow{\mathrm{QR}}-\overrightarrow{\mathrm{PR}}$ はどれですか。
o $\vec0$
x $\overrightarrow{\mathrm{PR}}$
x $2\overrightarrow{\mathrm{PR}}$
x $\overrightarrow{\mathrm{RP}}$
. 前の2つをつなぐと $\overrightarrow{\mathrm{PR}}$。同じものを引くので $\vec0$ です。

# 成分で計算する @comp,pp
> 矢印を、横と縦の数で表す
矢印の始点を原点に置くと、終点の座標 $(a_1,\ a_2)$ で矢印が決まります。これを**成分**といい、$\vec a=(a_1,\ a_2)$ と書きます。「右へ $a_1$、上へ $a_2$」という意味です。
* 足し算・実数倍は成分ごとに。　$|\vec a|=\sqrt{a_1{}^2+a_2{}^2}$、　A$(x_1,\ y_1)$、B$(x_2,\ y_2)$ なら $\overrightarrow{\mathrm{AB}}=(x_2-x_1,\ y_2-y_1)$
E: $\vec a=(3,\ 1),\ \vec b=(-1,\ 2)$ のとき、$2\vec a-\vec b$ の成分と大きさを求めなさい。
- $(6,\ 2)-(-1,\ 2)=(7,\ 0)$
- 大きさは $7$
2つのベクトルが**平行**とは、一方が他方の実数倍になっていることです。
* $\vec a\neq\vec0,\ \vec b\neq\vec0$ のとき　$\vec a\parallel\vec b\iff\vec b=k\vec a$ となる実数 $k$ がある
また、平行でない2つのベクトル $\vec a,\ \vec b$ があれば、平面上のどのベクトルも $s\vec a+t\vec b$ の形に**ただ1通り**に表せます。
E: $\vec c=(1,\ 5)$ を、上の $\vec a,\ \vec b$ で $s\vec a+t\vec b$ の形に表しなさい。
- $3s-t=1,\ s+2t=5$
- 解いて $s=1,\ t=2$。$\vec c=\vec a+2\vec b$
N: $\vec a=(2,\ -3)$ と $\vec b=(x,\ 9)$ が平行のとき、$x$ の値は?
a -6
. $9=-3\times(-3)$ なので、$k=-3$。$x=2\times(-3)=-6$ です。

# 内積 @ang,pp
> 2つのベクトルの「なす角」を取り出す道具
! 内積 :: $\vec a$ と $\vec b$ のなす角を $\theta$ とするとき、$\vec a\cdot\vec b=|\vec a||\vec b|\cos\theta$。答えはベクトルではなく**数**。
% dot :: $\vec b$ の影の長さ $|\vec b|\cos\theta$ に、$|\vec a|$ をかけたもの
成分で表すと、角を知らなくても計算できます。これが内積の強みです。
* $\vec a=(a_1,\ a_2),\ \vec b=(b_1,\ b_2)$ のとき　$\vec a\cdot\vec b=a_1b_1+a_2b_2$
2つの式を組み合わせると、角が求まります。
E: $\vec a=(1,\ 2),\ \vec b=(3,\ 1)$ のなす角 $\theta$ を求めなさい。
- $\vec a\cdot\vec b=3+2=5$
- $|\vec a|=\sqrt5,\ |\vec b|=\sqrt{10}$
- $\cos\theta=\dfrac{5}{\sqrt5\sqrt{10}}=\dfrac{5}{5\sqrt2}=\dfrac{1}{\sqrt2}$
- $\theta=45^\circ$
* $\vec0$ でないベクトルで　$\vec a\perp\vec b\iff\vec a\cdot\vec b=0$
~ $\vec a\cdot\vec b$ の答えを $(3,\ 2)$ と書く :: 内積は足して1つの数にする。$3+2=5$
N: $\vec a=(4,\ 3)$ と $\vec b=(x,\ -8)$ が垂直のとき、$x$ の値は?
a 6
. $4x-24=0$ より $x=6$ です。

# 大きさは、2乗して計算する @norm,back,min
> |a+b| を、そのまま分けてはいけない
$\vec a\cdot\vec a=|\vec a||\vec a|\cos0^\circ=|\vec a|^2$ です。だから、大きさの計算は**2乗すれば内積の計算**になります。
* $|\vec a|^2=\vec a\cdot\vec a$、　$|\vec a+\vec b|^2=|\vec a|^2+2\vec a\cdot\vec b+|\vec b|^2$
文字式の $(a+b)^2$ と同じ形です。$ab$ のところが内積 $\vec a\cdot\vec b$ になります。
E: $|\vec a|=2,\ |\vec b|=3,\ \vec a\cdot\vec b=-1$ のとき、$|\vec a+2\vec b|$ を求めなさい。
- $|\vec a+2\vec b|^2=|\vec a|^2+4\vec a\cdot\vec b+4|\vec b|^2$
- $4-4+36=36$
- 大きさは正なので $6$
~ $|\vec a+\vec b|=|\vec a|+|\vec b|$ :: 同じ向きのときしか成り立たない。2乗して展開する
N: $|\vec a|=3,\ |\vec b|=2,\ |\vec a-\vec b|=\sqrt7$ のとき、$\vec a\cdot\vec b$ の値は?
a 3
. $9-2\vec a\cdot\vec b+4=7$ より $\vec a\cdot\vec b=3$ です。

# 位置ベクトル @div
> 点の場所を、原点からの矢印で表す
基準の点 O を1つ決めると、点 A の場所は $\overrightarrow{\mathrm{OA}}=\vec a$ で表せます。これを A の**位置ベクトル**といい、A$(\vec a)$ と書きます。
内分の公式は、座標のときとまったく同じ形です。
* 線分 AB を $m:n$ に内分する点　$\dfrac{n\vec a+m\vec b}{m+n}$、　中点 $\dfrac{\vec a+\vec b}{2}$、　△ABC の重心 $\dfrac{\vec a+\vec b+\vec c}{3}$
E: △OAB で、辺 AB を $2:3$ に内分する点を P とします。$\overrightarrow{\mathrm{OP}}$ を $\vec a=\overrightarrow{\mathrm{OA}},\ \vec b=\overrightarrow{\mathrm{OB}}$ で表しなさい。
- $\dfrac{3\vec a+2\vec b}{2+3}=\dfrac35\vec a+\dfrac25\vec b$
- 係数の和は $\dfrac35+\dfrac25=1$
* 点 P が**直線 AB 上**にある $\iff\overrightarrow{\mathrm{OP}}=s\vec a+t\vec b$ で $s+t=1$
3点 A, B, P が一直線上にあることは、$\overrightarrow{\mathrm{AP}}=k\overrightarrow{\mathrm{AB}}$ と表せることでも示せます。
Q: 線分 AB を $1:2$ に内分する点の位置ベクトルはどれですか。
o $\dfrac{2\vec a+\vec b}{3}$
x $\dfrac{\vec a+2\vec b}{3}$
x $\dfrac{\vec a+\vec b}{3}$
x $2\vec a+\vec b$
. A に近い点なので、$\vec a$ の重みが大きくなります。

# 図形の問題を、ベクトルで解く @cross,foot
> 交点を2通りに表して、係数をくらべる
E: △OAB で、OA の中点を M、OB を $2:1$ に内分する点を N とします。AN と BM の交点を P とするとき、$\overrightarrow{\mathrm{OP}}$ を $\vec a,\ \vec b$ で表しなさい。
- P は AN 上：AP：PN $=s:(1-s)$ とすると $\overrightarrow{\mathrm{OP}}=(1-s)\vec a+\dfrac23s\vec b$
- P は BM 上：BP：PM $=t:(1-t)$ とすると $\overrightarrow{\mathrm{OP}}=\dfrac12t\vec a+(1-t)\vec b$
- $\vec a,\ \vec b$ は平行でないので、係数が等しい：$1-s=\dfrac12t,\ \dfrac23s=1-t$
- 解いて $s=\dfrac34,\ t=\dfrac12$
- $\overrightarrow{\mathrm{OP}}=\dfrac14\vec a+\dfrac12\vec b$
% crs :: P を、2本の線の上の点として2通りに表す
? どうして係数をくらべていいの :: 平行でない2つのベクトルでの表し方は、ただ1通りだからです。答案には「$\vec a\neq\vec0,\ \vec b\neq\vec0$ で、$\vec a$ と $\vec b$ は平行でないから」と一言書きます。
垂線の足や垂直は、**内積 $=0$** の式にします。図形の条件を、ベクトルの式に翻訳するのが解き方の中心です。
T: 図形の言葉 :: ベクトルの式
T: P が直線 AB 上 :: $\overrightarrow{\mathrm{AP}}=k\overrightarrow{\mathrm{AB}}$
T: AB と CD が平行 :: $\overrightarrow{\mathrm{AB}}=k\overrightarrow{\mathrm{CD}}$
T: AB と CD が垂直 :: $\overrightarrow{\mathrm{AB}}\cdot\overrightarrow{\mathrm{CD}}=0$
Q: O から直線 AB に下ろした垂線の足を H とするとき、使う条件の組はどれですか。
o H が AB 上にある、$\overrightarrow{\mathrm{OH}}\cdot\overrightarrow{\mathrm{AB}}=0$
x H が AB の中点、$\overrightarrow{\mathrm{OH}}\cdot\overrightarrow{\mathrm{AB}}=0$
x H が AB 上にある、$\overrightarrow{\mathrm{OH}}=\overrightarrow{\mathrm{AB}}$
x $|\overrightarrow{\mathrm{OH}}|=|\overrightarrow{\mathrm{AB}}|$
. 「直線上にある」と「垂直」の2つの条件で、点が1つに決まります。
`, {
  add: () => vecs({ pts: { A: [0, 0], B: [3, 2, [0, -1]], C: [5, .5] }, ar: [['A', 'B', '', ''], ['B', 'C', '', ''], ['A', 'C', '', 'hot']], h: 160 }),
  hex: () => { const c = d => [2 * Math.cos(d * Math.PI / 180), 2 * Math.sin(d * Math.PI / 180)]; return vecs({ pts: { A: c(120), B: c(180), C: c(240), D: c(300), E: c(0), F: c(60), O: [0, 0, [.4, -1]] }, seg: ['BC', 'CD', 'DE', 'EF', 'AO', 'BO', 'CO', 'DO', 'EO', 'FO'], ar: [['A', 'B', 'a', 'hot'], ['A', 'F', 'b', 'hot', -1]].map(x => [...x]), h: 210 }); },
  dot: () => vecs({ pts: { O: [0, 0], A: [5, 0, [0, 1]], B: [3, 2.6], H: [3, 0] }, seg: ['BH:dash'], right: ['BHO'], ang: [['AOB', 'θ', 24]], ar: [['O', 'A', '', ''], ['O', 'B', '', '']], txt: [[1.6, -.45, '影']], hide: 'H', h: 180 }),
  crs: () => fig({ pts: { O: [0, 0], A: [4.4, 0], B: [1.2, 3.6], M: [2.2, 0, [0, 1]], N: [.8, 2.4, [-1, 0]], P: [1.7, 1.8, [1, .4]] }, poly: ['OAB'], seg: ['AN:hot', 'BM:hot'], dots: 'MNP', h: 200 }),
}],
'h-vecs': [T`
# 空間の座標 @len
> 高さの軸を1本増やす
平面では $x$ と $y$ で場所が決まりました。空間では、高さの **$z$ 軸**を加えて、$(x,\ y,\ z)$ の3つの数で場所を表します。
% ax :: 点 P$(3,\ 4,\ 2)$。床の上の $(3,\ 4)$ から、上へ $2$
! 座標平面 :: $xy$ 平面は床にあたり、そこでは $z=0$。$z=3$ は、高さ $3$ のところにある、床に平行な平面を表す。
2点間の距離は、直方体の対角線と同じです。
* A$(x_1,\ y_1,\ z_1)$、B$(x_2,\ y_2,\ z_2)$ の距離　$\sqrt{(x_2-x_1)^2+(y_2-y_1)^2+(z_2-z_1)^2}$
E: 点 $(3,\ 4,\ 2)$ と、$xy$ 平面について対称な点を求めなさい。
- 床を鏡と見ると、変わるのは高さの符号だけ。
- $(3,\ 4,\ -2)$
N: 原点と点 $(2,\ 3,\ 6)$ の距離は?
a 7
. $4+9+36=49$ なので $7$ です。

# 空間のベクトルの計算 @len,tetdot
> 成分が3つになるだけで、計算は平面と同じ
* $\vec a=(a_1,\ a_2,\ a_3),\ \vec b=(b_1,\ b_2,\ b_3)$ のとき　$|\vec a|=\sqrt{a_1{}^2+a_2{}^2+a_3{}^2}$、　$\vec a\cdot\vec b=a_1b_1+a_2b_2+a_3b_3$
内積の意味($|\vec a||\vec b|\cos\theta$)も、平行・垂直の条件も、平面のときと変わりません。
E: $\vec a=(1,\ 0,\ 1),\ \vec b=(2,\ 2,\ 1)$ のなす角を $\theta$ とします。$\theta$ を求めなさい。
- $\vec a\cdot\vec b=2+0+1=3$
- $|\vec a|=\sqrt2,\ |\vec b|=\sqrt{4+4+1}=3$
- $\cos\theta=\dfrac{3}{3\sqrt2}=\dfrac{1}{\sqrt2}$ なので $\theta=45^\circ$
空間では、**同じ平面上にない3つ**のベクトル $\vec a,\ \vec b,\ \vec c$ があれば、どのベクトルも $s\vec a+t\vec b+u\vec c$ の形に、ただ1通りに表せます。平面のときより、1つ増えるわけです。
N: $\vec a=(2,\ -1,\ 3)$ と $\vec b=(1,\ x,\ -1)$ が垂直のとき、$x$ の値は?
a -1
. $2-x-3=0$ より $x=-1$ です。

# 2つのベクトルに垂直なベクトル @perp,area
> 内積=0 の連立方程式を立てる
床に立てた柱は、床の上のどんな直線にも垂直です。柱の向きを求めるには、床の上の**平行でない2つの向き**に垂直、という条件で十分です。
E: $\vec a=(1,\ 2,\ 0),\ \vec b=(0,\ 1,\ 1)$ の両方に垂直なベクトルを1つ求めなさい。
- $\vec n=(x,\ y,\ z)$ とおく。
- $\vec a\cdot\vec n=x+2y=0$、$\vec b\cdot\vec n=y+z=0$
- $y=1$ とすると $x=-2,\ z=-1$
- $\vec n=(-2,\ 1,\ -1)$(この実数倍なら、どれでもよい)
空間の三角形の面積も、内積で出せます。**高さを求める必要がありません**。
* △ABC の面積　$S=\dfrac12\sqrt{|\overrightarrow{\mathrm{AB}}|^2|\overrightarrow{\mathrm{AC}}|^2-(\overrightarrow{\mathrm{AB}}\cdot\overrightarrow{\mathrm{AC}})^2}$
? この式はどこから :: $S=\dfrac12|\vec a||\vec b|\sin\theta$ で、$\sin\theta=\sqrt{1-\cos^2\theta}$ とすると、$\dfrac12\sqrt{|\vec a|^2|\vec b|^2-|\vec a|^2|\vec b|^2\cos^2\theta}$。最後の部分が内積の2乗です。
N: $|\overrightarrow{\mathrm{AB}}|=3,\ |\overrightarrow{\mathrm{AC}}|=5,\ \overrightarrow{\mathrm{AB}}\cdot\overrightarrow{\mathrm{AC}}=9$ のとき、△ABC の面積は?
a 6
. $\dfrac12\sqrt{9\times25-81}=\dfrac12\sqrt{144}=6$ です。

# 平面の上にある条件 @copl,plane
> 直線では和が1。平面でも和が1
平面 ABC の上の点 P は、A から出発して、$\overrightarrow{\mathrm{AB}}$ の方向と $\overrightarrow{\mathrm{AC}}$ の方向に進めばたどり着けます。
* P が平面 ABC 上 $\iff\overrightarrow{\mathrm{AP}}=s\overrightarrow{\mathrm{AB}}+t\overrightarrow{\mathrm{AC}}$
* 言いかえると　$\overrightarrow{\mathrm{OP}}=p\overrightarrow{\mathrm{OA}}+q\overrightarrow{\mathrm{OB}}+r\overrightarrow{\mathrm{OC}}$ で **$p+q+r=1$**　(O は平面 ABC 上にない点)
E: 四面体 OABC で、△ABC の重心を G、OG の中点を M とします。直線 AM と平面 OBC の交点を P とするとき、$\overrightarrow{\mathrm{OP}}$ を $\vec b,\ \vec c$ で表しなさい。
- $\overrightarrow{\mathrm{OM}}=\dfrac12\cdot\dfrac{\vec a+\vec b+\vec c}{3}=\dfrac16(\vec a+\vec b+\vec c)$
- P は直線 AM 上：$\overrightarrow{\mathrm{OP}}=(1-k)\vec a+\dfrac k6(\vec a+\vec b+\vec c)=\left(1-\dfrac{5k}{6}\right)\vec a+\dfrac k6\vec b+\dfrac k6\vec c$
- 平面 OBC 上の点は、$\vec b,\ \vec c$ だけで表せる。$\vec a$ の係数は $0$：$k=\dfrac65$
- $\overrightarrow{\mathrm{OP}}=\dfrac15\vec b+\dfrac15\vec c$
~ 平面 OBC でも「係数の和が $1$」を使う :: 平面が O を通るときは、和が $1$ ではなく「$\vec a$ の係数が $0$」
N: 点 P が平面 ABC 上にあり、$\overrightarrow{\mathrm{OP}}=\dfrac12\overrightarrow{\mathrm{OA}}+\dfrac13\overrightarrow{\mathrm{OB}}+r\overrightarrow{\mathrm{OC}}$ のとき、$r$ の値は?(1/2 のように入力)
a 1/6
. $\dfrac12+\dfrac13+r=1$ より $r=\dfrac16$ です。

# 球面の方程式 @sphere
> 円の方程式に、z を足す
球面は、中心からの距離が等しい点の集まりです。距離の式を2乗すれば、円と同じ形になります。
* 中心 $(a,\ b,\ c)$、半径 $r$ の球面　$(x-a)^2+(y-b)^2+(z-c)^2=r^2$
E: $x^2+y^2+z^2-2x+4y-6z+5=0$ の中心と半径を求めなさい。
- それぞれ平方完成：$(x-1)^2-1+(y+2)^2-4+(z-3)^2-9+5=0$
- $(x-1)^2+(y+2)^2+(z-3)^2=9$
- 中心 $(1,\ -2,\ 3)$、半径 $3$
球面を平面で切ると、切り口は円になります。$xy$ 平面との交わりなら、**$z=0$ を代入**するだけです。
E: 上の球面が平面 $z=1$ と交わってできる円の半径を求めなさい。
- $z=1$ を代入：$(x-1)^2+(y+2)^2+4=9$
- $(x-1)^2+(y+2)^2=5$ で、半径は $\sqrt5$
N: 中心 $(0,\ 0,\ 4)$、半径 $5$ の球面が、$xy$ 平面と交わってできる円の半径は?
a 3
. $z=0$ を代入して $x^2+y^2+16=25$、$x^2+y^2=9$ です。
`, {
  ax: () => { const p = (x, y, z) => [y - x * .5, z - x * .38]; return vecs({ pts: { O: [...p(0, 0, 0), [-1, .6]], x: [...p(5, 0, 0), [-1, 0]], y: [...p(0, 5.4, 0), [1, 0]], z: [...p(0, 0, 3.4), [-1, 0]], P: [...p(3, 4, 2), [1, .6]], H: p(3, 4, 0), A: p(3, 0, 0), B: p(0, 4, 0) }, hide: 'HAB', ar: [['O', 'x'], ['O', 'y'], ['O', 'z'], ['O', 'P', '', 'hot']], seg: ['AH:dash', 'BH:dash', 'HP:dash'], txt: [[...p(3.3, -.5, .25), '3', 'f-tk'], [...p(0, 4, .35), '4', 'f-tk'], [p(3, 4, 1)[0] + .35, p(3, 4, 1)[1], '2', 'f-tk']], h: 220 }); },
}],
};
