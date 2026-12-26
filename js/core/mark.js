// マーク式の採点(画面には依存しない)
/** r は {空欄の1文字: マーク}。1つの組は、全部合っていて得点になる */
export function grade(k, r = {}) {
  const parts = k.parts.map(p => p.ans.map(([n, v, pt]) => ({ n, v, pt, ok: [...n].every((c, i) => r[c] === v[i]) })));
  return { parts, pt: parts.flat().reduce((a, x) => a + (x.ok ? x.pt : 0), 0) };
}
/** 空欄の1文字ずつ、解答欄の順に */
export const blanks = k => k.parts.flatMap(p => p.ans.flatMap(a => [...a[0]]));
