// 「はじめから学ぶ」の本文を読み取る。1行が1つの部品で、行の先頭の記号で種類が決まる
//  # 題名 @型,型      1回分の始まり。@ は、その回のあとに解く問題の型
//  > ねらい           ! 用語 :: 説明     * 大事な一文     ~ まちがい :: 正しい     ? 問い :: 答え(折りたたみ)
//  % 図の名前 :: 説明  T: 表の1行 :: 2列目 :: …(つづく行は同じ表)
//  E: 例題の問い、そのあと「- 」が解き方の1行ずつ
//  Q: 選ぶ問題(o 正解、x 誤答)、N: 入力する問題(a 答え、u 単位)、どちらも「. 」が解説
//  それ以外は、ふつうの段落
const cut = s => s.split(' :: ').map(x => x.trim());
export function parseLessons(src, uid) {
  const out = []; let L = null, last = null;
  for (const raw of src.split('\n')) {
    const s = raw.trim(); if (!s) continue; const c = s[0], r = s.slice(2).trim(), sp = s[1] === ' ';
    const put = b => { L.b.push(b); last = b; };
    if (c === '#' && sp) { const [t, g] = r.split(' @'); L = { id: uid + '.' + (out.length + 1), u: uid, no: out.length + 1, t: t.trim(), aim: '', gens: g ? g.trim().split(',').map(x => uid + '.' + x) : [], b: [] }; out.push(L); last = null; }
    else if (!L) throw new Error('題名の前に本文: ' + s);
    else if (c === '>' && sp) L.aim = r;
    else if (c === '!' && sp) { const [a, b] = cut(r); put({ k: 'def', a, b }); }
    else if (c === '*' && sp) put({ k: 'pt', a: r });
    else if (c === '~' && sp) { const [a, b] = cut(r); put({ k: 'ng', a, b }); }
    else if (c === '?' && sp) { const [a, b] = cut(r); put({ k: 'why', a, b }); }
    else if (c === '%' && sp) { const [a, b = ''] = cut(r); put({ k: 'fig', a, b }); }
    else if (s.startsWith('T: ')) { if (last?.k === 'tb') last.r.push(cut(s.slice(3))); else put({ k: 'tb', r: [cut(s.slice(3))] }); }
    else if (s.startsWith('E: ')) put({ k: 'ex', q: s.slice(3), s: [] });
    else if (s.startsWith('Q: ')) put({ k: 'q', q: s.slice(3), o: [], e: '' });
    else if (s.startsWith('N: ')) put({ k: 'n', q: s.slice(3), a: '', u: '', e: '' });
    else if (c === '-' && sp && last?.k === 'ex') last.s.push(r);
    else if ((c === 'o' || c === 'x') && sp && last?.k === 'q') c === 'o' ? last.o.unshift(r) : last.o.push(r);
    else if (c === 'a' && sp && last?.k === 'n') last.a = r;
    else if (c === 'u' && sp && last?.k === 'n') last.u = r;
    else if (c === '.' && sp && (last?.k === 'q' || last?.k === 'n')) last.e = r;
    else put({ k: 'p', a: s });
  }
  return out;
}
/** 選択肢の並び。正解がいつも先頭にならないように、問いの文から決まった順に並べる。[もとの番号…] で、0 が正解 */
export function order(q) {
  let h = 7; for (const c of q.q) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = q.o.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a;
}
