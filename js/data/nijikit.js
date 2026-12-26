// 二次型の大問を書くための道具
/**
 * 大問。parts は設問の配列、配点は採点基準(rub)の合計で決まり、1題20点。
 * hints: 方針を1つずつ / trap: 減点されやすい所 / alt: 別解 / key: この問題の核心
 */
export const N = (id, th, unit, star, min, title, q, parts, { hints, trap, alt = '', key }) => ({ id, th, unit, star, min, title, q, parts, hints, trap, alt, key });
/**
 * 設問。ans: [[見出し, TeX, 検算用の値]](証明は空)。検算用の値を省くと、TeX をそのまま読んで検算する
 * steps: 模範答案 / rub: [[配点, 書けているべきこと]]
 */
export const Q = (q, ans, steps, rub) => ({ q, ans, steps, rub });
