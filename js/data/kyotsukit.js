// 共通テスト型の大問を書くための道具
/**
 * 大問。slot は本番での場所(A1〜A6=数学I・A、B1〜B6=数学II・B・C)、set は模試の回
 * parts: P の配列 / key: この問題で身につけること
 */
export const K = (id, set, slot, unit, title, parts, key) => ({ id, set, slot, unit, title, parts, key });
/**
 * 設問。q は文章(\K{アイ} が空欄)と部品の並び、ans は [空欄の名前, 正しいマーク, 配点] の並び(1つの組は全部合って得点)
 * sol は解説の段落
 */
export const P = (q, ans, sol) => ({ q: Array.isArray(q) ? q : [q], ans, sol });
/** 解答群。番号は0から */
export const O = (...o) => ({ o });
/** 図(SVG) */
export const F = f => ({ f });
/** 表。1行目と1列目が見出し */
export const TB = (...t) => ({ t });
/** 正規分布表の抜き書き */
export const ZT = { t: [['$z$', '$P(0\\leqq Z\\leqq z)$'], ['$1.00$', '$0.3413$'], ['$1.50$', '$0.4332$'], ['$1.64$', '$0.4495$'], ['$1.96$', '$0.4750$'], ['$2.00$', '$0.4772$'], ['$2.58$', '$0.4951$'], ['$3.00$', '$0.4987$']] };
