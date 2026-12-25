import { grade, tx, val, equivalent, parse, toTeX } from '../js/core/expr.js';
let bad = 0; const t = (inp, f, r) => { const g = grade(inp, typeof f === 'string' ? { ans: f } : f); if (g.r !== r) { bad++; console.log('NG', inp, JSON.stringify(f), g, 'want', r); } };
t('1/2', '1/2', 'ok'); t('0.5', '1/2', 'ok'); t('2/4', '1/2', 'near'); t('√12', '2sqrt(3)', 'near'); t('2√3', '2sqrt(3)', 'ok'); t('√3×2', '2sqrt(3)', 'ok');
t('6/√3', '2sqrt(3)', 'near'); t('-3/2', '-3/2', 'ok'); t('3/-2', '-3/2', 'ok'); t('2+3', '5', 'near'); t('', '5', 'err'); t('(1+√5)/2', '(1+sqrt(5))/2', 'ok'); t('(2+2√5)/4', '(1+sqrt(5))/2', 'near');
t('(x+1)(x+2)', { ans: '(x+2)(x+1)', form: 'factor' }, 'ok'); t('x^2+3x+2', { ans: '(x+2)(x+1)', form: 'factor' }, 'near'); t('(2x+2)(x+2)', { ans: '2(x+2)(x+1)', form: 'factor' }, 'near'); t('2(x+1)(x+2)', { ans: '2(x+2)(x+1)', form: 'factor' }, 'ok');
t('(x+3)^2', { ans: '(x+3)^2', form: 'factor' }, 'ok'); t('x(x+6)+9', { ans: '(x+3)^2', form: 'factor' }, 'near'); t('-(x-1)(x+2)', { ans: '-(x+2)(x-1)', form: 'factor' }, 'ok'); t('(1-x)(x+2)', { ans: '-(x+2)(x-1)', form: 'factor' }, 'ok');
t('(x+1)(x+2)', { ans: 'x^2+3x+2', form: 'expand' }, 'near'); t('x²+3x+2', { ans: 'x^2+3x+2', form: 'expand' }, 'ok'); t('x^2+x+2x+2', { ans: 'x^2+3x+2', form: 'expand' }, 'near');
t('3,1', { ans: '1,3', type: 'set' }, 'ok'); t('1', { ans: '1,3', type: 'set' }, 'near'); t('1,4', { ans: '1,3', type: 'set' }, 'ng'); t('x=1, x=3', { ans: '1,3', type: 'set' }, 'ok'); t('1±√2', { ans: '1+sqrt(2),1-sqrt(2)', type: 'set' }, 'ok');
t('x<2', { ans: 'x<2', type: 'ineq' }, 'ok'); t('2>x', { ans: 'x<2', type: 'ineq' }, 'ok'); t('x≦2', { ans: 'x<2', type: 'ineq' }, 'ng'); t('-1<x<3', { ans: '-1<x<3', type: 'ineq' }, 'ok'); t('3<x,x<-1', { ans: 'x<-1,3<x', type: 'ineq' }, 'ok');
t('x^3/3+C', 'x^3/3+C', 'ok'); t('x^3/3', 'x^3/3+C', 'near'); t('1/3x^3+C', 'x^3/3+C', 'ok'); t('log x+C', 'log(abs(x))+C', 'ok'); t('log|x|+C', 'log(abs(x))+C', 'ok');
t('2sin x cos x', 'sin(2x)', 'ok'); t('sin2x', '2sin(x)cos(x)', 'ok'); t('e^(2x)', 'e^(2x)', 'ok'); t('3+2i', '3+2i', 'ok'); t('π/3', 'pi/3', 'ok'); t('60', 'pi/3', 'ng'); t('sin^2 x', 'sin(x)^2', 'ok');
t('x=5', '5', 'ok'); t('y=2x+1', '2x+1', 'ok'); t('2x+1', '2x+3', 'ng'); t('log_2 3', 'log(2,3)', 'ok'); t('5!', '120', 'ok'); t('２ｘ＋１', '2x+1', 'ok'); t('(3', '3', 'err'); t('a√b', 'a*sqrt(b)', 'ok');t('12πcm','12pi','ng');
for (const s of ['2sqrt(3)', '(1+sqrt(5))/2', '-(3/4)x^2+2x-1', '2^(n+1)', '3*2^(n-1)', '(x+1)^2(x-3)', 'sin(2x)^2', 'log(2,8)', '-(x+1)', '2/3pi', 'e^(-x)', '(x-1)/(x+2)', '-2sin(x)cos(x)','1,3','x<=-1,3<x','a*b^2','5-(-3)','x*e^x','2*3','(-2)^3','log(x)/2','(2/3)x^3','sin(x+pi/3)','cos(x)*e^x']) console.log(s.padEnd(22), tx(s));
if (!equivalent('sqrt(x^2)', 'abs(x)') || equivalent('sqrt(x^2)', 'x')) { bad++; console.log('abs NG'); }
console.log(bad ? bad + ' 件失敗' : '採点エンジン: すべて合格'); process.exit(bad ? 1 : 0);
