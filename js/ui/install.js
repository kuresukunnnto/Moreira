// ホーム画面への追加
import { toast } from './dom.js';
let ev = null; const subs = [];
const tell = () => subs.forEach(f => f());
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; tell(); });
addEventListener('appinstalled', () => { ev = null; toast('ホーム画面に追加しました'); tell(); });
export const onInstallChange = f => subs.push(f);
/** すでにアプリとして開いているか */
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const canPrompt = () => !!ev;
export async function promptInstall() { if (!ev) return false; const e = ev; ev = null; e.prompt(); const r = await e.userChoice; tell(); return r.outcome === 'accepted'; }
export const platform = () => { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(u) ? 'android' : 'pc'; };
export const PAGES = 'https://kuresukunnnto.github.io/Moreira/';
const STEP = {
  android: ['Android', ['Chromeでこのページを開きます。', '右上の︙(メニュー)を押します。', '「ホーム画面に追加」または「アプリをインストール」を選び、「インストール」を押します。']],
  ios: ['iPhone・iPad', ['Safariでこのページを開きます。', '共有ボタン(四角から上向きの矢印)を押します。', '「ホーム画面に追加」を選び、右上の「追加」を押します。']],
  pc: ['パソコン', ['ChromeかEdgeでこのページを開きます。', 'アドレス欄の右端にあるインストールのボタンを押します。']],
};
export function installHTML() {
  const p = platform(), inArt = !!window.claude, order = [p, ...Object.keys(STEP).filter(k => k !== p)];
  if (standalone()) return '<section><h2>追加ずみです</h2><p>いまアプリとして開いています。一度開いたページは、電波がなくても使えます。</p></section>';
  return `${inArt ? `<section><h2>まず、サイト版を開く</h2><p>claude.aiの中で開いているこの画面は、ホーム画面に追加できません。サイト版(${PAGES})をブラウザで開いてから、下の手順で追加してください。記録は「記録」のバックアップで移せます。</p><p><a class="btn pri" href="${PAGES}" target="_blank" rel="noopener">サイト版を開く</a></p></section>` : canPrompt() ? '<section><h2>この端末に追加</h2><p>ボタン1つで追加できます。</p><p><button class="btn pri" data-act="install">ホーム画面に追加する</button></p></section>' : ''}
    ${order.map((k, i) => `<section class="inst${i ? ' sub' : ''}"><h2>${STEP[k][0]}</h2><ol class="steps">${STEP[k][1].map(s => `<li>${s}</li>`).join('')}</ol></section>`).join('')}
    <section><h2>追加すると</h2><ul class="ngl ok"><li>アイコンから、ブラウザの枠なしで開きます。</li><li>電波のない所でも、演習と採点ができます。</li><li>記録はその端末に残ります。機種変更のときは「記録」からバックアップしてください。</li></ul></section>`;
}
