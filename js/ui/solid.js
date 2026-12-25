// 回せる・切れる立体(自作「空間図形シミュレーター」のエンジンを部品化)
/* ---------- ベクトル ---------- */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),nrm=a=>mul(a,1/(len(a)||1)),lerp=(a,b,t)=>add(a,mul(sub(b,a),t)),mid=(a,b)=>lerp(a,b,.5);
const key=p=>p.map(v=>Math.round(v*1000)).join(',');
/* ---------- 立体 ---------- */
const poly=faces=>({faces,smooth:false});
function box(a,b,c){const E=[0,0,0],F=[a,0,0],G=[a,b,0],H=[0,b,0],A=[0,0,c],B=[a,0,c],C=[a,b,c],D=[0,b,c];
  return{m:poly([[E,F,G,H],[A,B,C,D],[E,F,B,A],[F,G,C,B],[G,H,D,C],[H,E,A,D]]),P:{A,B,C,D,E,F,G,H}}}
function prism3(a2,b2,c2,h){const A=[...a2,h],B=[...b2,h],C=[...c2,h],D=[...a2,0],E=[...b2,0],F=[...c2,0];
  return{m:poly([[A,B,C],[D,E,F],[A,B,E,D],[B,C,F,E],[C,A,D,F]]),P:{A,B,C,D,E,F}}}
function pyr4(a,h){const s=a/2,A=[-s,-s,0],B=[s,-s,0],C=[s,s,0],D=[-s,s,0],O=[0,0,h];
  return{m:poly([[A,B,C,D],[O,A,B],[O,B,C],[O,C,D],[O,D,A]]),P:{O,A,B,C,D}}}
function cone(r,h,n=72){const O=[0,0,h],rim=[];for(let i=0;i<n;i++){const t=-Math.PI/2+i/n*2*Math.PI;rim.push([r*Math.cos(t),r*Math.sin(t),0])}
  const f=rim.map((p,i)=>[O,p,rim[(i+1)%n]]);f.push(rim.slice());
  return{m:{faces:f,smooth:true,rims:rim.map((p,i)=>[p,rim[(i+1)%n]])},P:{O,A:rim[0]}}}
function cyl(r,h,n=72){const b=[],t=[];for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*2*Math.PI;b.push([r*Math.cos(a),r*Math.sin(a),0]);t.push([r*Math.cos(a),r*Math.sin(a),h])}
  const f=b.map((p,i)=>[p,b[(i+1)%n],t[(i+1)%n],t[i]]);f.push(b.slice(),t.slice());
  return{m:{faces:f,smooth:true,rims:[...b.map((p,i)=>[p,b[(i+1)%n]]),...t.map((p,i)=>[p,t[(i+1)%n]])]},P:{}}}
function sphere(r,la=18,lo=40){const pt=(i,j)=>{const th=Math.PI*i/la,ph=2*Math.PI*j/lo;return[r*Math.sin(th)*Math.cos(ph),r*Math.sin(th)*Math.sin(ph),r*Math.cos(th)]};
  const f=[];for(let i=0;i<la;i++)for(let j=0;j<lo;j++){const q=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)].filter((p,k,a)=>a.findIndex(x=>key(x)===key(p))===k);if(q.length>=3)f.push(q)}
  const eq=[];for(let j=0;j<lo;j++)eq.push([pt(la/2,j),pt(la/2,j+1)]);
  return{m:{faces:f,smooth:true,rims:eq},P:{}}}
function clip(m,n,d){const E=1e-7,out=[],cut=[];
  for(const f of m.faces){const r=[];for(let i=0;i<f.length;i++){const P=f[i],Q=f[(i+1)%f.length],dp=dot(n,P)-d,dq=dot(n,Q)-d;
      if(dp<=E)r.push(P);if(Math.abs(dp)<=E)cut.push(P);
      if((dp<-E&&dq>E)||(dp>E&&dq<-E)){const X=lerp(P,Q,dp/(dp-dq));r.push(X);cut.push(X)}}
    const u=r.filter((p,i)=>key(p)!==key(r[(i+1)%r.length]));if(u.length>=3)out.push(u)}
  const uq=[...new Map(cut.map(p=>[key(p),p])).values()];let cap=[];
  if(uq.length>=3){const c=mul(uq.reduce((s,p)=>add(s,p),[0,0,0]),1/uq.length),u=nrm(sub(uq[0],c)),w=cross(nrm(n),u);
    cap=uq.sort((a,b)=>Math.atan2(dot(sub(a,c),w),dot(sub(a,c),u))-Math.atan2(dot(sub(b,c),w),dot(sub(b,c),u)));out.push(cap)}
  return{m:poly(out),cap}}
function cut(m,p1,p2,p3,smallPt,size){const n=cross(sub(p2,p1),sub(p3,p1)),d=dot(n,p1),a=clip(m,n,d),b=clip(m,mul(n,-1),-d);
  const s=dot(n,smallPt)-d<0,nh=nrm(n),k=size*.8;
  return{pieces:[{m:s?b.m:a.m},{m:s?a.m:b.m,sep:mul(nh,s?-k:k)}],cap:a.cap}}
function prep(m){const V=new Map();m.faces.forEach(f=>f.forEach(p=>V.set(key(p),p)));
  const c=mul([...V.values()].reduce((s,p)=>add(s,p),[0,0,0]),1/V.size);
  m.N=m.faces.map(f=>{let n=[0,0,0];for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];n=add(n,[(a[1]-b[1])*(a[2]+b[2]),(a[2]-b[2])*(a[0]+b[0]),(a[0]-b[0])*(a[1]+b[1])])}
    n=nrm(n);const fc=mul(f.reduce((s,p)=>add(s,p),[0,0,0]),1/f.length);return dot(n,sub(fc,c))<0?mul(n,-1):n});
  const ek=(a,b)=>{const x=key(a),y=key(b);return x<y?x+'|'+y:y+'|'+x};
  m.E=new Map();m.faces.forEach((f,fi)=>f.forEach((p,i)=>{const q=f[(i+1)%f.length],k=ek(p,q);if(!m.E.has(k))m.E.set(k,{a:p,b:q,f:[]});m.E.get(k).f.push(fi)}));
  m.R=new Set((m.rims||[]).map(([a,b])=>ek(a,b)));m.V=[...V.values()];return m}
const sc=(B,x={})=>({pieces:[{m:B.m}],pts:B.P,segs:[],polys:[],path:[],...x});

function tetra(a) { const k = a / Math.sqrt(8), A = [k, k, k], B = [-k, -k, k], C = [k, -k, -k], D = [-k, k, -k]; return { m: poly([[A, B, C], [A, C, D], [A, D, B], [B, C, D]]), P: { A, B, C, D, M: mid(A, B), N: mid(C, D) } }; }
const MAKE = { tetra, box, prism3, pyr4, cone, cyl, sphere };
/** spec: {make:['box',a,b,c], pts?:{P:[x,y,z]}, segs?:[['A','G']], cut?:['B','D','E','A'] (最後は切り離す側の頂点), hide?:'文字'} */
export function mountSolid(el, spec) {
  const B = MAKE[spec.make[0]](...spec.make.slice(1)), P = { ...B.P }; for (const k in spec.pts || {}) P[k] = spec.pts[k];
  let pieces = [{ m: B.m }], cap = null;
  if (spec.cut) { const c = cut(B.m, P[spec.cut[0]], P[spec.cut[1]], P[spec.cut[2]], P[spec.cut[3]], Math.max(...spec.make.slice(1).filter(x => typeof x === 'number'))); pieces = c.pieces; cap = c.cap; }
  pieces.forEach(p => prep(p.m));
  const all = pieces.flatMap(p => p.m.V), lo = [0, 1, 2].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...all.map(p => p[i]))), C = mul(add(lo, hi), .5), rad = Math.max(...all.map(p => len(sub(p, C)))) * (spec.cut ? 1.22 : 1.04);
  let yaw = -.62, pitch = .42, sep = 0;
  el.innerHTML = '<svg role="img" aria-label="ドラッグで回せる立体の図"></svg>'; const sv = el.firstChild;
  const css = v => { el.style.setProperty('outline-color', `var(${v})`); const m = getComputedStyle(el).outlineColor.match(/[\d.]+/g) || [128, 128, 128]; return m.slice(0, 3).map(Number); };
  function draw() {
    const W = el.clientWidth, H = el.clientHeight; if (!W) return;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), k = Math.min(W, H) * .43 / rad;
    const Y = n => [n[0] * cy - n[1] * sy, n[0] * sy + n[1] * cy, n[2]], vv = [0, -cp, sp], front = n => dot(Y(n), vv) > 1e-9;
    const pr = (p, o) => { const q = Y(sub(add(p, o || [0, 0, 0]), C)); return [W / 2 + q[0] * k, H / 2 - (q[2] * cp + q[1] * sp) * k, dot(q, vv)]; };
    const bg = css('--paper'), fc = css('--face'), Lt = nrm([-.35, -.55, .75]), offs = pieces.map(p => p.sep ? mul(p.sep, sep) : [0, 0, 0]), faces = []; let ed = '', hid = '';
    pieces.forEach((pc, pi) => { const m = pc.m, o = offs[pi], fr = m.N.map(front);
      m.faces.forEach((f, fi) => { if (!fr[fi]) return; const Q = f.map(p => pr(p, o)), d = Q.reduce((t, q) => t + q[2], 0) / Q.length, al = .16 + .4 * Math.max(0, dot(Y(m.N[fi]), Lt)), col = bg.map((b, j) => Math.round(b * (1 - al) + fc[j] * al)); faces.push([d, `<polygon points="${Q.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="rgb(${col})" stroke="rgb(${col})" stroke-width="${m.smooth ? .8 : 0}"/>`]); });
      m.E.forEach((e, kk) => { const f = e.f.map(j => fr[j]), any = f.some(Boolean); if (!(!m.smooth || m.R.has(kk) || (f.length === 2 && f[0] !== f[1]))) return; const a = pr(e.a, o), b = pr(e.b, o), ln = `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; if (any || (m.smooth && !m.R.has(kk))) ed += ln; else hid += ln; }); });
    faces.sort((a, b) => a[0] - b[0]);
    let out = faces.map(f => f[1]).join('') + `<g class="s-hid">${hid}</g><g class="s-ed">${ed}</g>`;
    if (cap) out += `<polygon class="s-cap" points="${cap.map(p => pr(p)).map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/>`;
    for (const [a, b] of spec.segs || []) { const p = pr(P[a]), q = pr(P[b]); out += `<line class="s-hot" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }
    const c0 = pr(C); for (const n in P) { if ((spec.hide || '').includes(n)) continue; const only1 = pieces.length > 1 && !pieces[0].m.V.some(v => key(v) === key(P[n])); const q = pr(P[n], only1 ? offs[1] : null); let dx = q[0] - c0[0], dy = q[1] - c0[1], dl = Math.hypot(dx, dy); if (dl < 8) { dx = 0; dy = -1; dl = 1; } out += `<circle class="s-dt" cx="${q[0]}" cy="${q[1]}" r="2.6"/><text x="${q[0] + dx / dl * 14}" y="${q[1] + dy / dl * 14 + 5}" text-anchor="middle">${n}</text>`; }
    sv.innerHTML = out;
  }
  let d = null; el.onpointerdown = e => { d = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (!d) return; yaw -= (e.clientX - d[0]) * .011; pitch = Math.max(-1.55, Math.min(1.57, pitch + (e.clientY - d[1]) * .011)); d = [e.clientX, e.clientY]; draw(); };
  el.onpointerup = el.onpointercancel = () => { d = null; };
  const ro = new ResizeObserver(draw); ro.observe(el);
  return { setSep(v) { sep = v; draw(); }, hasCut: !!cap, draw };
}
