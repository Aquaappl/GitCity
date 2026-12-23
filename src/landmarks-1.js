// ───────── Landmark kit ─────────
class Kit{
  constructor(){ this.box = []; this.east = []; this.hip = []; this.pitch = []; this.cyl = []; this.parts = []; this.glow = []; this.fire = []; }
  b(x,y,z,sx,sy,sz,col,st=0,rot=0,seed=.3){ this.box.push([x,y,z,rot,sx,sy,sz,lin(col),seed,st]); return this; }
  r(x,y,z,d,h,col,st=0,seed=.3){ this.cyl.push([x,y,z,0,d,h,d,lin(col),seed,st]); return this; }          // cylinder with windows
  g(geo,col,x=0,y=0,z=0){ this.parts.push(paint(geo.translate(x,y,z),col)); return this; }
  c(x,y,z,r0,r1,h,col,seg=16,rot=0){ return this.g(new THREE.CylinderGeometry(r1,r0,h,seg).rotateY(rot).translate(0,h/2,0),col,x,y,z); }
  pyr(x,y,z,sx,h,sz,col,top=.02){ return this.g(new THREE.CylinderGeometry(.7071*top,.7071,h,4).rotateY(PI/4).scale(sx,1,sz).translate(0,h/2,0),col,x,y,z); }
  dome(x,y,z,r,col,sq=1){ return this.g(new THREE.SphereGeometry(r,20,8,0,2*PI,0,PI/2).scale(1,sq,1),col,x,y,z); }
  gable(x,y,z,sx,h,sz,col,rot=0){ if(sx>2.4) return this.roof(x,y,z,sx,h,sz,col,rot); return this.g(unitPrism().scale(sx,h,sz).rotateY(rot),col,x,y,z); }
  bar(a,b,t,col,seg=5){ const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(t,t,d.length(),seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())); A.addScaledVector(d,.5); return this.g(g,col,A.x,A.y,A.z); }
  lathe(p,col,y=0,sx=1,sz=1){ return this.g(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)),32).scale(sx,1,sz),col,0,y,0); }
  torus(x,y,z,R,r,col,rx=0,ry=0){ return this.g(new THREE.TorusGeometry(R,r,6,36).rotateX(rx).rotateY(ry),col,x,y,z); }
  light(x,y,z,s=3,col=0xff4530){ this.glow.push([x,y,z,s,col]); return this; }
  neon(geo,col){ this.fire.push(paint(geo,col)); return this; }
  // Test for the ground the finished landmark covers: outline of its pieces between kerb and head height, gaps between them filled
  plan(){
    const row = new Map(), col = new Map(), v = [0,0,0].map(() => [0,0,0]), put = (m,k,x) => { const r = m.get(k); if(!r) m.set(k,[x,x]); else { r[0] = min(r[0],x); r[1] = max(r[1],x); } };
    let R = 0; const add = (g,x=0,y=0,z=0,a=0,sx=1,sy=1,sz=1) => { const P = g.attributes.position, I = g.index, c = cos(a), s = sin(a); for(let i=0,n=I?I.count:P.count;i<n;i+=3){
      v.forEach((q,k) => { const j = I?I.getX(i+k):i+k, X = P.getX(j)*sx, Z = P.getZ(j)*sz; q[0] = x+c*X+s*Z; q[1] = y+P.getY(j)*sy; q[2] = z-s*X+c*Z; });
      const [p,q,r] = v; if(min(p[1],q[1],r[1])>2.2||max(p[1],q[1],r[1])<.4) continue; const d = (e,f) => hypot(e[0]-f[0],e[1]-f[1],e[2]-f[2]), m = min(60,Math.ceil(max(d(p,q),d(q,r),d(r,p))/.7));
      for(let e=0;e<=m;e++) for(let f=0;f<=m-e;f++){ const t = e/m, u = f/m, w = 1-t-u, h = p[1]*w+q[1]*t+r[1]*u; if(h<.4||h>2.2) continue; const X = p[0]*w+q[0]*t+r[0]*u, Z = p[2]*w+q[2]*t+r[2]*u; put(row,Math.round(Z),X); put(col,Math.round(X),Z); R = max(R,hypot(X,Z)); } } };
    [[this.box,unitBox()],[this.cyl,unitCyl()],[this.east,unitEast()],[this.hip,unitPagoda()],[this.pitch,unitGable()]].forEach(([L,g]) => L.forEach(b => add(g,...b))); (this.loft||[]).forEach(([i,...b]) => add(LOFT[i](),...b)); this.parts.forEach(g => add(g));
    for(const m of [row,col]) [...m.keys()].sort((a,b) => a-b).forEach((k,i,K) => { if(i) for(let j=K[i-1]+1;j<k;j++){ const a = m.get(K[i-1]), b = m.get(k); m.set(j,[min(a[0],b[0]),max(a[1],b[1])]); } });
    return {R,has:(x,z) => { const a = row.get(Math.round(z)), b = col.get(Math.round(x)); return !!a&&!!b&&x>=a[0]&&x<=a[1]&&z>=b[0]&&z<=b[1]; }};
  }
  // Steel lattice tower
  truss(H,r0,pw,cols,n=14,top=.32,t=.17,band=2){ const rad = y => r0*(1-y/(H*1.18))**pw+top, v = (a,y) => [rad(y)*cos(a),y,rad(y)*sin(a)]; for(let i=0;i<n;i++){ const y=i*H/n,y2=(i+1)*H/n,c=cols[floor(i/band)%cols.length]; for(let j=0;j<4;j++){ const a=PI/4+j*PI/2,b=a+PI/2; this.bar(v(a,y),v(a,y2),t,c).bar(v(a,y2),v(b,y2),t*.5,c).bar(v(a,y),v(b,y2),t*.42,c).bar(v(b,y),v(a,y2),t*.42,c); } } return this; }
  eaves(x,y,z,sx,sz,h,col,rot=0){ const sq = max(sx,sz)/min(sx,sz)<1.12; (sq?this.hip:this.east).push(sz>sx?[x,y,z,rot+PI/2,sz,h*1.1,sx,lin(col)]:[x,y,z,rot,sx,h*1.1,sz,lin(col)]); return this; }
  roof(x,y,z,sx,h,sz,col,rot=0){ this.pitch.push([x,y,z,rot,sx,h,sz,lin(col)]); return this; }          // tiled pitched roof, ridge along x          // curved East Asian roof
  bridge(x0,z0,x1,z1,H,col,cable,stone){ const L = hypot(x1-x0,z1-z0), ux=(x1-x0)/L, uz=(z1-z0)/L, P = (t,y,s) => [x0+ux*t*L-uz*s,y,z0+uz*t*L+ux*s];
    for(const t of [.24,.76]){ for(const s of [-4,4]) this.bar([P(t,-5,s)[0],-5,P(t,0,s)[2]],P(t,H,s),stone?.75:.42,col,stone?4:6); for(const y of stone?[H-.6,H-1.6]:[H*.55,H*.95]) this.bar(P(t,y,-4),P(t,y,4),stone?.8:.35,col,4); }
    const sag = t => t<.24?lerp(1,H,(t/.24)**1.5):t>.76?lerp(1,H,((1-t)/.24)**1.5):2.2+(H-2.2)*((t-.5)/.26)**2;
    for(const s of [-4,4]) for(let i=0;i<30;i++){ const a=i/30,b=(i+1)/30; this.bar(P(a,sag(a),s),P(b,sag(b),s),.1,cable,4); this.bar(P(a,.4,s),P(a,sag(a),s),.035,cable,3); } this.light(...P(.24,H+.5,0),2).light(...P(.76,H+.5,0),2); return this; }
}
const wood = "#6f3b2a", tile = "#4a5158", white = "#ece8df";
const M = {
  oval:k => { k.lathe([[4.6,.6],[6.6,2.9],[7.6,3.3],[7.8,2.6],[7.4,0]],"#b9a68a",0,1.15,.9).lathe([[5.2,3.0],[7.7,3.4]],"#e6e4de",0,1.15,.9).g(new THREE.CircleGeometry(4.7,32).rotateX(-PI/2).scale(1.15,1,.9),"#a9553c",0,.3,0).g(new THREE.CircleGeometry(3.7,32).rotateX(-PI/2).scale(1.15,1,.9),"#5f8f42",0,.34,0); for(let i=0;i<4;i++) k.light(6.5*cos(i*PI/2+.8),4.6,5.5*sin(i*PI/2+.8),2.2,0xdfeaff); },
  // LA
  observatory:k => { k.b(0,0,0,11,1.6,3.4,"#efece3",9); k.c(0,1.6,0,1.9,1.9,1.4,"#efece3",8).dome(0,3,0,1.8,"#4b5f58"); for(const x of [-4.7,4.7]) k.c(x,0,0,1.4,1.4,2.2,"#efece3",16).dome(x,2.2,0,1.3,"#4b5f58"); k.c(0,0,3.6,.35,.12,2.8,"#efece3",6); },
  ballpark:k => { for(let i=0;i<4;i++) k.g(new THREE.CylinderGeometry(5+i*.9,4.4+i*.9,1.1,28,1,true,-PI*.78,PI*1.56),["#c9b27a","#4c86a8","#c9b27a","#e2dfd6"][i],0,.55+i*1.05,0); k.g(new THREE.CircleGeometry(5.6,30).rotateX(-PI/2),"#5c9142",0,.2,0).g(new THREE.CircleGeometry(2.2,4).rotateX(-PI/2),"#b07a4c",0,.24,-1.6); for(const a of [-1.6,-.6,.6,1.6]) k.light(7.4*sin(a),6.5,-7.4*cos(a),2.4,0xe5eeff).bar([7.4*sin(a),3,-7.4*cos(a)],[7.4*sin(a),6.4,-7.4*cos(a)],.12,"#c9ccd0"); },
  // NY
  // Paris
  eiffel:k => { k.truss(46,8.2,2.5,["#7c6048"],15,.45,.3,1); k.b(0,8.5,0,9.6,.7,9.6,"#8a6c52").b(0,9.2,0,8.4,.8,8.4,"#6e5640",3).b(0,17.6,0,5.6,.6,5.6,"#8a6c52").b(0,18.2,0,4.8,.7,4.8,"#6e5640",3).b(0,44.5,0,1.9,1.3,1.9,"#8a6c52").c(0,46,0,.3,.08,6,"#8a6c52",6); for(let j=0;j<4;j++){ const a=j*PI/2; for(let i=0;i<10;i++){ const f=t=>{ const x=-4.6+9.2*t,y=1.5+6.6*sin(PI*t)**.7,z=6.3-1.2*sin(PI*t); return [x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a)]; }; k.bar(f(i/10),f((i+1)/10),.2,"#8a6c52"); } } k.light(0,52,0,4,0xfff0c8); k.warm = "#ffae4a"; },
  // Original towns, future, Edo
  modernTower:k => { k.truss(37,3.9,1.9,["#d2492f","#e9e6df"],14,.32,.17,2).b(0,14.8,0,3.6,1.4,3.6,white,3).b(0,26,0,2,1.1,2,white,3).bar([0,36,0],[0,45,0],.16,"#d2492f").light(0,45.3,0); },
  wheel:k => { k.torus(0,9,0,7.6,.2,"#eef0ee").torus(0,9,0,6.4,.1,"#cfd6d8"); for(let i=0;i<20;i++){ const a=i*PI/10; k.bar([0,9,0],[7.6*cos(a),9+7.6*sin(a),0],.05,"#dfe4e4").b(7.6*cos(a),8.4+7.6*sin(a)-.4,0,.8,.9,.9,["#d9503f","#efb93b","#3f8fc2","#4da86c"][i%4]); } for(const z of [-1.3,1.3]) k.bar([0,9,z*.5],[-3.6,0,z],.24,white).bar([0,9,z*.5],[3.6,0,z],.24,white); k.b(0,0,3.6,6,1.5,2.4,"#d9d4c7",4).light(0,9,.4,15,0x70b8ff); },
  super:k => { k.b(0,0,0,9,5,9,"#c4cacc",4); for(let i=0;i<6;i++) k.b(0,5+i*9.5,0,6.4-i*.62,9.5,6.4-i*.62,"#9db4c0",3,i*.09,.5); k.c(0,62,0,.8,.08,13,"#e6ebee",8).light(0,75.4,0,3); },
  museum:k => { k.b(0,0,0,13,3,7,"#dcd6c8",9).gable(0,3,3.4,6,1.5,1.4,"#cfc7b5"); for(let i=-3;i<=3;i++) k.c(i*.85,0,4.2,.18,.16,3,"#e6e1d5",10); k.c(0,3,-.6,2.6,2.6,1.6,"#dcd6c8",24).dome(0,4.6,-.6,2.6,"#6d8f83",.95); },
};
