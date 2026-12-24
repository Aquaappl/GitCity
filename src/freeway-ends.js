// ───────── Where the freeways of real cities end ─────────
// The lines come from maps, and some of them stop in the middle of the town. Every such end gets one of these, whichever takes least of the freeway away:
//   bend    two freeways that end at the same place become one
//   join    it meets another freeway at a junction
//   on      it goes on to the horizon where nothing is in its way
//   street  it comes down to a street and joins it. The street opens later in the life of the town, and until then barriers stand there and nobody drives on it
//   ramps   it stops where its last pair of ramps leaves
// The ground plan of the town is finished by then and stays as it is.
const turnAbout = n => floor(T/9)%n;                       // several ways from one street take turns
const SLIP = 2.75, outer = h => h.h<4?1.4:4.1;
const bezier = (a,c,b,n=12) => Array.from({length:n+1},(_,i) => { const t = i/n, u = 1-t; return a.map((v,k) => u*u*v+2*u*t*c[k]+t*t*b[k]); });
// Where two lines (a point and a direction each) meet
const corner = (a,u,b,v) => { const D = u[0]*v[1]-u[1]*v[0], t = abs(D)<.05?NaN:((b[0]-a[0])*v[1]-(b[1]-a[1])*v[0])/D; return t===t?[a[0]+u[0]*t,a[1]+u[1]*t]:[(a[0]+b[0])/2,(a[1]+b[1])/2]; };
// The maps draw a freeway in pieces, and where two of them do not quite meet, the line runs to and fro or takes a step aside. The deck was built like that.
// Here the line first leaves out what it runs twice, then it is pulled straight like a rubber band, as far as the houses beside it allow. Bridges that are landmarks and cloverleafs stay where they are
function straighten(k,h){
  const {C,ix,loops,marks,homes,Lr} = k, near = (x,z) => max(abs(x),abs(z))<C.limit*1.35, hold = [...marks.filter(m => m.r===0).map(m => [m.x,m.z,45]),...loops.filter(l => l.m.A===h||l.m.B===h).map(l => [l.m.x,l.m.z,95])];
  const fine = p => { const o = [p[0]]; for(let i=1;i<p.length;i++){ const a = p[i-1], b = p[i], d = hypot(b[0]-a[0],b[1]-a[1]), n = near(...a)||near(...b)?max(1,Math.round(d/2.5)):1; for(let j=1;j<=n;j++) o.push([lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n)]); } return o; };
  const bad = (x,z) => homes(x,z,h.h+.35)||marks.some(m => m.r&&hypot(m.x-x,m.z-z)<m.r+h.h);
  let p = fine(h.p); const len = p.map((v,i) => i?hypot(v[0]-p[i-1][0],v[1]-p[i-1][1]):0); for(let i=1;i<len.length;i++) len[i] += len[i-1];
  const mine = ix.filter(c => c.h===h&&c.fit).map(c => [c.s-Lr-7,c.s+Lr+7]).concat([[0,32],[len.at(-1)-32,len.at(-1)]].filter(([a,b]) => { const i = len.findIndex(v => v>=a), j = len.findLastIndex(v => v<=b); return hypot(p[i][0]-p[j][0],p[i][1]-p[j][1])>24; })), pinned = (a,b=a) => mine.some(([u,v]) => a<v&&b>u);
  for(let i=0;i<p.length;i++){ if(!near(...p[i])||hold.some(([x,z,r]) => hypot(p[i][0]-x,p[i][1]-z)<r)) continue; let to = 0; for(let j=i+1;j<p.length&&len[j]-len[i]<150;j++) if(len[j]-len[i]>18&&hypot(p[j][0]-p[i][0],p[j][1]-p[i][1])<min(h.h*1.6,(len[j]-len[i])*.4)&&!pinned(len[i],len[j])&&![.25,.5,.75].some(t => bad(lerp(p[i][0],p[j][0],t),lerp(p[i][1],p[j][1],t)))) to = j; if(to){ p.splice(i+1,to-i-1); len.splice(i+1,to-i-1); } }
  const mid = p.map(([x,z],i) => [x,z,pinned(len[i])]), q = [mid[0]]; for(let i=1;i<mid.length;i++){ const a = mid[i-1], b = mid[i], n = max(1,Math.round(hypot(b[0]-a[0],b[1]-a[1])/2.5)); for(let j=1;j<=(near(...a)?n:1);j++) q.push(near(...a)?[lerp(a[0],b[0],j/n),lerp(a[1],b[1],j/n),j<n?a[2]&&b[2]:b[2]]:b); }
  p = q.map(v => [v[0],v[1]]); const old = p.map(v => [...v]), fixed = p.map(([x,z],i) => !i||i===p.length-1||q[i][2]||!near(x,z)||hold.some(([a,b,r]) => hypot(a-x,b-z)<r));
  for(let n=0;n<170;n++) for(let i=1;i<p.length-1;i++) if(!fixed[i]){ const a = p[i-1], b = p[i+1], X = (a[0]+b[0])/2, Z = (a[1]+b[1])/2; if(hypot(X-old[i][0],Z-old[i][1])>16||bad(X,Z)&&(!bad(...p[i])||homes(X,Z,h.h+.1))) continue; p[i] = [X,Z]; }
  const dir = i => atan2(p[i+1][1]-p[i][1],p[i+1][0]-p[i][0]), o = [p[0]]; let last = dir(0); for(let i=1;i<p.length-1;i++){ const d = dir(i)-last; if(abs(d-Math.round(d/2/PI)*2*PI)>.05||hypot(p[i+1][0]-o.at(-1)[0],p[i+1][1]-o.at(-1)[1])>8.5){ o.push(p[i]); last = dir(i); } }
  h.p = [...o,p.at(-1)]; h.L = null; arcOf(h);
}
// The interchanges on the new line. Ramps that would run into houses or across their own freeway are left out, and so is an interchange without ramps or on a street that is not there yet
function recross(k){
  const {ix,loops,Lr,T,ramps,landing,rampPts,homes} = k; for(const l of loops) for(const [h,s] of [[l.m.A,"sa"],[l.m.B,"sb"]]) if(h.L) l.m[s] = hwNear(h,l.m.x,l.m.z).s;
  for(const c of [...ix]){ const h = c.h; if(h.closed) continue; if(c.fit){ let b = 1e9; for(let i=1;i<h.p.length;i++){ const p = h.p[i-1], q = h.p[i], l = hypot(q[0]-p[0],q[1]-p[1])||1, t = clamp(((c.x-p[0])*(q[0]-p[0])+(c.z-p[1])*(q[1]-p[1]))/l/l,0,1), d = hypot(p[0]+(q[0]-p[0])*t-c.x,p[1]+(q[1]-p[1])*t-c.z); if(d<b){ b = d; c.s = h.L[i-1]+t*l; } } continue; }
    let best = null, b = 30; for(let i=1;i<h.p.length;i++){ const p = h.p[i-1], q = h.p[i]; if(hypot(p[0]-c.x,p[1]-c.z)>34) continue; const x1 = q[0]-p[0], z1 = q[1]-p[1]; for(let j=1;j<c.e.p.length;j++){ const r = c.e.p[j-1], s = c.e.p[j], x2 = s[0]-r[0], z2 = s[1]-r[1], D = x1*z2-z1*x2; if(abs(D)<1e-6) continue; const t = ((r[0]-p[0])*z2-(r[1]-p[1])*x2)/D, u = ((r[0]-p[0])*z1-(r[1]-p[1])*x1)/D; if(t<0||t>1||u<0||u>1) continue; const x = p[0]+x1*t, z = p[1]+z1*t, d = hypot(x-c.x,z-c.z); if(d<b){ b = d; best = {s:h.L[i-1]+t*hypot(x1,z1),x,z,ux:x2/hypot(x2,z2),uz:z2/hypot(x2,z2),streetS:c.e.L[j-1]+u*hypot(x2,z2),sin:abs(D)/hypot(x1,z1)/hypot(x2,z2)}; } } }
    if(!best) for(const v of [0,c.e.len]){ const [x,z,u,w] = along(c.e,v,T), f = hwNear(h,x,z); if(hypot(f.x-x,f.z-z)<h.h+3&&hypot(x-c.x,z-c.z)<20) best = {s:f.s,x,z,ux:u,uz:w,streetS:v,sin:abs(u*f.dz-w*f.dx)}; }   // the street ends below the freeway
    const mine = ramps.filter(r => r.c===c); let ok = best&&best.sin>.5; if(ok){ Object.assign(c,best); c.ends = [landing(c,-1),landing(c,1)]; ok = c.ends.every(e => e[2].at<=0);
      const m = hwAt(h,c.s); if(ok) for(const r of [...mine]){ r.p = rampPts(c,r.sx,r.sz); const far = hwAt(h,c.s+r.sx*Lr); if(far.dx*m.dx+far.dz*m.dz<.4||r.p.some(([x,t,z]) => homes(x,z,.75)||t>.4&&t<.85&&lineD(x,z,h.p)<h.h*(1-t)*1.5+.2)){ mine.splice(mine.indexOf(r),1); ramps.splice(ramps.indexOf(r),1); } } }
    c.part = mine.length<4; if(!ok||!mine.length){ ix.splice(ix.indexOf(c),1); for(const r of mine) ramps.splice(ramps.indexOf(r),1); } }
}
const crossings = hw => { const o = []; for(let i=0;i<hw.length;i++) for(let j=i+1;j<hw.length;j++) for(let a=1;a<hw[i].p.length;a++) for(let b=1;b<hw[j].p.length;b++){ const p = hw[i].p[a-1], q = hw[i].p[a], r = hw[j].p[b-1], s = hw[j].p[b]; if(abs(p[0]-r[0])>60||abs(p[1]-r[1])>60) continue; const x1 = q[0]-p[0], z1 = q[1]-p[1], x2 = s[0]-r[0], z2 = s[1]-r[1], D = x1*z2-z1*x2; if(abs(D)<1e-6) continue; const ox = r[0]-p[0], oz = r[1]-p[1], t = (ox*z2-oz*x2)/D, u = (ox*z1-oz*x1)/D; if(t>=0&&t<=1&&u>=0&&u<=1) o.push({A:hw[i],B:hw[j],sa:hw[i].L[a-1]+t*hypot(x1,z1),sb:hw[j].L[b-1]+u*hypot(x2,z2),x:p[0]+x1*t,z:p[1]+z1*t,sin:abs(D)/(hypot(x1,z1)*hypot(x2,z2))}); } return o; };

// Choose an end for every freeway and shorten or lengthen the lines. k: what the town knows about itself
function planEnds(k){
  const {C,ix,loops,lots} = k; k.plan = []; if(!C.real||!C.car) return;
  const lg = new Grid(12); lots.forEach(l => lg.add(l.x,l.z,hypot(l.w,l.d)/2+8,l)); k.homes = (x,z,r) => lg.at(x,z).some(l => { const a = x-l.x, b = z-l.z, c = cos(l.rot), s = sin(l.rot); return hypot(max(0,abs(a*c-b*s)-l.w/2),max(0,abs(a*s+b*c)-l.d/2))<r; });
  // Interchanges that fit their freeway keep it as it is
  for(const c of ix){ const m = hwAt(c.h,c.s), {Lr,ramps} = k; c.fit = [-1,-.8,-.6,-.4,-.2,.2,.4,.6,.8,1].every(f => { const p = hwAt(c.h,c.s+f*Lr); return p.dx*m.dx+p.dz*m.dz>.3; })&&ramps.filter(r => r.c===c).every(r => r.p.every(([x,t,z]) => t<.4||t>.85||lineD(x,z,c.h.p)>c.h.h*(1-t)*1.5+.2)); }
  for(const h of C.hw) if(!h.closed) straighten(k,h); recross(k);
  const ms = [...new Set(loops.map(l => l.m))], lines = C.hw.map(h => [h.p,h.L,h.len]), at = ix.map(c => c.s), on = ms.map(m => [m.sa,m.sb]), walls = () => k.plan.filter(e => e.how==="wall").map(e => C.hw.indexOf(e.h)*2+e.q);
  const run = (first,pick) => { C.hw.forEach((h,i) => [h.p,h.L,h.len] = lines[i]); ix.forEach((c,i) => { c.s = at[i]; delete c.half; }); ms.forEach((m,i) => [m.sa,m.sb] = on[i]); tryEnds(k,first,pick); return walls(); };
  const stuck = run(-1,0); let least = stuck.length, best = [-1,0], now = best; for(const o of stuck.flatMap(i => [[i,0],[i,1]])){ const n = run(...now = o).length; if(n<least){ least = n; best = o; } if(!n) break; } if(now!==best) run(...best);   // an end that finds nothing gets the first choice, or the first but one if that leaves another end without
  for(const c of [...ix]) if(c.part&&k.plan.some(e => e.h===c.h&&(e.q?c.h.len-c.s:c.s)<k.Lr+14+(e.how==="street"?e.s+75:0)||e.g===c.h&&abs(e.sg-c.s)<k.Lr+18)){ ix.splice(ix.indexOf(c),1); for(let i=k.ramps.length;i--;) if(k.ramps[i].c===c) k.ramps.splice(i,1); }   // incomplete interchanges that an end needs the room of
  for(const h of C.hw){ const l = k.plan.filter(e => e.h===h&&e.how==="street"); if(l.length===2&&!k.plan.some(e => e.g===h)&&!ix.some(c => c.h===h)) for(const e of l) e.at = max(l[0].at,l[1].at); }   // from one street to another: open when both are there
}
function tryEnds(k,first,pick){
  const {C,w,ix,loops,Lr,openD,marks,ground} = k, plan = k.plan = [];
  const {homes} = k;
  const tall = (x,z,r) => marks.some(m => m.r&&hypot(m.x-x,m.z-z)<m.r+r), isle = (x,z) => marks.some(m => !m.r&&hypot(m.x-x,m.z-z)<28), other = (h,x,z,r) => C.hw.some(g => g!==h&&lineD(x,z,g.p)<g.h+r);
  const from = (h,q) => s => { const p = hwAt(h,q?h.len-s:s), o = q?1:-1; return {x:p.x,z:p.z,dx:p.dx*o,dz:p.dz*o}; };              // walking back from the end; dx, dz points out of it
  const keep = k.keep = (h,a,b) => { const s = [a,...h.L.filter(l => l>a+.5&&l<b-.5),b], P = s.map(v => hwAt(h,v)); if(h.ys) h.ys = P.map(p => p.y); h.p = P.map(p => [p.x,p.z]); h.L = null; arcOf(h); slide(h,-a); };
  const slide = (h,d) => { if(!d) return; for(const c of ix) if(c.h===h) c.s += d; for(const m of new Set(loops.map(l => l.m))){ if(m.A===h) m.sa += d; if(m.B===h) m.sb += d; } for(const e of plan) if(e.g===h){ e.sg += d; e.sides.forEach(s => s.to += d); } };   // places on a freeway count from its start
  const cut = (h,q,s) => s>0&&keep(h,q?0:s,q?h.len-s:h.len);
  const taken = h => plan.reduce((n,e) => n+(e.h===h&&e.how==="street"?e.s+70:0),0);
  // How much of an end can go without touching ramps and junctions
  const room = (h,q) => { const d = s => q?h.len-s:s; return min(h.len-60-taken(h),...ix.filter(c => c.h===h&&!c.part).map(c => d(c.s)-Lr-14),...loops.flatMap(l => [l.m.A===h?d(l.m.sa)-80:1e9,l.m.B===h?d(l.m.sb)-80:1e9]),...plan.filter(e => e.g===h).map(e => d(e.sg)-34)); };
  let ends = C.hw.flatMap(h => h.closed?[]:[1,0].map(q => ({h,q}))).filter(({h,q}) => { const e = h.p[q?h.p.length-1:0]; return hypot(e[0],e[1])<700; });
  const done = (e,o) => { Object.assign(e,o); plan.push(e); ends = ends.filter(x => x!==e); };
  // bend: the shortest stumps first. Two freeways on nearly the same line may share more
  const touch = (h,q) => { const tip = from(h,q)(0); return C.hw.filter(g => g!==h&&!g.closed).flatMap(g => { let b = 1e9, s = 0; for(let v=0;v<g.len;v+=1){ const p = hwAt(g,v), d = hypot(p.x-tip.x,p.z-tip.z); if(d<b){ b = d; s = v; } } const p = hwAt(g,s); return b<g.h+h.h+2?[{g,sg:s,d:0,x:p.x,z:p.z}]:[]; }); };   // an end that just reaches another freeway
  const pairs = [...crossings(C.hw),...ends.flatMap(e => touch(e.h,e.q).map(t => ({A:e.h,sa:e.q?e.h.len:0,B:t.g,sb:t.sg,x:t.x,z:t.z,sin:1})))].map(m => { const [a,b] = [[m.A,m.sa],[m.B,m.sb]].map(([h,s]) => ends.filter(e => e.h===h).map(e => ({e,d:e.q?h.len-s:s})).sort((x,y) => x.d-y.d)[0]); return {m,a,b,far:a&&b?a.d+b.d:1e9}; }).filter(p => p.far<(p.m.sin<.5?190:80)).sort((a,b) => a.far-b.far);
  for(const {m,a,b} of pairs){ if(!ends.includes(a.e)||!ends.includes(b.e)||a.d>room(a.e.h,a.e.q)||b.d>room(b.e.h,b.e.q)) continue;
    const ta = from(a.e.h,a.e.q), tb = from(b.e.h,b.e.q), u = ta(a.d+12), v = tb(b.d+12), turn = Math.acos(clamp(-(u.dx*v.dx+u.dz*v.dz),-1,1)); if(turn>2) continue;
    for(const R of [34,26,20,15]){ const t = max(6,R*Math.tan(turn/2)), p = ta(a.d+t), q = tb(b.d+t), c = corner([p.x,p.z],[p.dx,p.dz],[q.x,q.z],[q.dx,q.dz]), l = bezier([p.x,p.z],hypot(c[0]-m.x,c[1]-m.z)<t?c:[m.x,m.z],[q.x,q.z],14); if(l.some(([x,z]) => homes(x,z,max(a.e.h.h,b.e.h.h)))) continue; cut(a.e.h,a.e.q,a.d+t); cut(b.e.h,b.e.q,b.d+t); done(a.e,{how:"bend",line:l,to:b.e}); done(b.e,{how:"bent",to:a.e}); break; } }
  // The other ends, one after the other
  const turn = e => C.hw.indexOf(e.h)*2+e.q===first?0:1; for(const e of [...ends].sort((a,b) => turn(a)-turn(b))){ const {h,q} = e, at = from(h,q), M = room(h,q), tries = [];
    // join
    const near = crossings(C.hw).filter(m => m.A===h||m.B===h).map(m => ({g:m.A===h?m.B:m.A,sg:m.A===h?m.sb:m.sa,d:q?h.len-(m.A===h?m.sa:m.sb):m.A===h?m.sa:m.sb,x:m.x,z:m.z})); near.push(...touch(h,q).filter(t => !near.some(n => n.g===t.g&&n.d<40)));
    near.sort((a,b) => a.d-b.d); for(const n of near.slice(0,2)){ if(n.d>min(150,M)||n.g.closed||n.sg<34||n.sg>n.g.len-34||ix.some(c => c.h===n.g&&abs(c.s-n.sg)<(c.part?14:Lr+18))||plan.some(p => p.g===n.g&&abs(p.sg-n.sg)<44)||loops.some(l => l.m.A===n.g&&abs(l.m.sa-n.sg)<90||l.m.B===n.g&&abs(l.m.sb-n.sg)<90)) continue; const j = junction(e,n,at,homes); if(j) tries.push([n.d*.6+max(0,20-j.m)+ix.filter(c => c.part&&(c.h===h&&(q?h.len-c.s:c.s)<j.back+Lr+14||c.h===n.g&&abs(c.s-n.sg)<Lr+18)).length*25,() => { cut(h,q,j.back); done(e,{how:"join",g:n.g,sg:n.sg,...j}); }]); }
    // on
    way: for(const s0 of [0,6,12,18,24,30,36,42,48]){ if(s0>M) break; const b = at(s0); for(const i of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]) for(const L of i?[30,60]:[0]){ let x = b.x, z = b.z, a = atan2(b.dz,b.dx), ok = true, sea = 0; const l = []; for(let s=0;hypot(x,z)<940&&s<1700;s+=4){ if(s<L) a += i*.024; x += cos(a)*4; z += sin(a)*4; l.push([x,z]); if(C.water(x,z)>0) sea += 4; if(homes(x,z,h.h+.6)||tall(x,z,h.h)||isle(x,z)||ground(x,z)>12||other(h,x,z,h.h+1)){ ok = false; break; } } if(ok){ tries.push([s0*.5+abs(i)*L*.05+sea*.12+(near.some(n => n.d<40)?40:0),() => { cut(h,q,s0); h.p = q?[...h.p,...l]:[...l.reverse(),...h.p]; h.L = null; const was = h.len; arcOf(h); if(!q) slide(h,h.len-was); done(e,{how:"on"}); }]); break way; } } }
    // street: `s` steps back from the end lies on a street, and the next 22 or more are free for the way down
    { const ahead = s => { if(s>=0) return at(s); const p = at(0); return {...p,x:p.x-p.dx*s,z:p.z-p.dz*s}; }, free = s => { const p = ahead(s); return [-SLIP,0,SLIP].every(o => openD(p.x-p.dz*o,p.z+p.dx*o)>.15)&&!homes(p.x,p.z,SLIP+.35)&&!other(h,p.x,p.z,SLIP+.3); }; let best = null;
      for(let s=-7;s<min(320,M-40);s+=.5){ let p = ahead(s), g = 2.5; const n = ahead(s+.5); if(openD(p.x,p.z)<0) { if(openD(n.x,n.z)<0) continue; } else { if(free(s)||!free(s+.5)) continue; const f = [-SLIP,SLIP].map(o => ({...p,x:p.x-p.dz*o,z:p.z+p.dx*o})).find(f => openD(f.x,f.z)<.15); if(!f) continue; p = f; g = .5; }   // straight onto a street, or just past its end
        while(g<64&&free(s+g)&&(g>20||C.water(ahead(s+g).x,ahead(s+g).z)<-3)) g += .5; if(g<22.5) continue;
        const m = foot(k,p); if(!m) continue; const c = max(0,s)+10+(g<30?(30-g)*5:0)+m.at/w.CAP*80+ix.filter(c => c.h===h&&c.part&&(q?h.len-c.s:c.s)<s+130).length*25; if(!best||c<best.c) best = {...m,c,s,gap:g}; }
      if(best) tries.push([best.c,() => done(e,{how:"street",...best})]); }
    // ramps
    const c = ix.filter(c => c.h===h&&!c.half).sort((a,b) => (a.s-b.s)*(q?-1:1))[0]; if(c&&k.ramps.filter(r => r.c===c&&r.sx===(q?-1:1)).length===2&&(q?c.s:h.len-c.s)>Lr+60+taken(h)&&!plan.some(p => p.g===h&&(q?p.sg>c.s-Lr*.62-34:p.sg<c.s+Lr*.62+34))) tries.push([60+(q?h.len-c.s:c.s)*.5,() => { c.half = q?-1:1; cut(h,q,(q?h.len-c.s:c.s)+Lr*.62); done(e,{how:"ramps",c}); }]);
    tries.sort((a,b) => a[0]-b[0]); if(tries.length) tries[turn(e)?0:min(pick,tries.length-1)][1](); else done(e,{how:"wall"}); }
}
// Where a road from the freeway meets the streets at p: on the side of a street, or as one more arm of a junction. One turns into the street on the near side and out of the street that comes from there.
// inn, out: the street that leads there and the one that leads away, with the place on it counted the way one drives
function foot({road,C,T},p){
  let t = null, d = 99; for(const [,,,r] of road.at(p.x,p.z)) if(r.at<Infinity){ const v = lineD(p.x,p.z,r.p)-r.hw; if(v<d){ d = v; t = r; } } if(!t||d>.2||t.a===t.b) return null;
  let u = 0, b = 1e9; for(let v=0;v<=t.len;v+=.25){ along(t,v,T); const f = hypot(T[0]-p.x,T[1]-p.z); if(f<b){ b = f; u = v; } } along(t,u,T); if(C.water(T[0],T[1])>-2) return null;
  const right = [p.dz*C.side,-p.dx*C.side], v = clamp(u,5.2,t.len-5.2);
  if(t.len>10.4&&abs(v-u)<1.6){ along(t,v,T); if(abs(T[2]*p.dz-T[3]*p.dx)<.6) return null; const dir = T[2]*right[0]+T[3]*right[1]>0?1:-1, q = dir>0?v:t.len-v; return {inn:{e:t,s:q-3,dir},out:{e:t,s:q+3,dir},hub:[T[0],T[1]],hw:t.hw,at:t.at}; }
  const n = u<t.len/2?t.a:t.b; if(hypot(n.x-p.x,n.z-p.z)>4.5) return null;
  const arms = n.e.filter(e => e.at<Infinity&&e.a!==e.b).map(e => { along(e,e.a===n?min(4,e.len/2):max(e.len-4,e.len/2),T); const x = T[0]-n.x, z = T[1]-n.z, a = atan2(x*right[0]+z*right[1],-(x*p.dx+z*p.dz)); return {e,a:a<0?a+2*PI:a,x,z}; }).sort((a,b) => a.a-b.a), A = arms[0], Z = arms.at(-1); if(!A||A.a<.95||2*PI-Z.a<.95||A.e.len<7||Z.e.len<7) return null;
  return {out:{e:A.e,s:3.5,dir:A.e.a===n?1:-1},inn:{e:Z.e,s:Z.e.len-3.5,dir:Z.e.a===n?-1:1},hub:[n.x,n.z],hw:max(...arms.map(a => a.e.hw)),at:max(A.e.at,Z.e.at),bend:A===Z?[A.x,A.z]:null};
}
// The mouth of a freeway on the side of another: tarmac with a rounded corner on both sides, clear of houses. a, b: the ends of the opening on the other freeway
function junction(e,n,at,homes){
  const {h} = e, {g,sg} = n, p = at(n.d+22), c = hwAt(g,sg), side = Math.sign((p.x-n.x)*c.nx+(p.z-n.z)*c.nz), sin_ = abs(p.dx*c.nx+p.dz*c.nz); if(sin_<.62) return null;
  for(const m of [16,13,10.5,8.5,7]){ const back = n.d+(g.h+m+h.h*Math.sqrt(1-sin_*sin_))/sin_, a = at(back), out = [a.dx,a.dz], sides = [];
    for(const q of [-1,1]){ const s = [a.x-a.dz*h.h*q,a.z+a.dx*h.h*q]; let u = sg; for(let i=0;i<4;i++){ const r = hwAt(g,u), f = [r.x+r.nx*g.h*side,r.z+r.nz*g.h*side], v = corner(s,out,f,[r.dx,r.dz]); u += (v[0]-f[0])*r.dx+(v[1]-f[1])*r.dz; } const way = Math.sign((-a.dz*q)*c.dx+a.dx*q*c.dz)||1, r = [m,10,7,5,3.6,2.4].filter(v => v<=m).map(v => { const to = u+way*v, r = hwAt(g,to), f = [r.x+r.nx*(g.h-.05)*side,r.z+r.nz*(g.h-.05)*side]; return {q,to,edge:bezier(s,corner(s,out,f,[r.dx,r.dz]),f)}; }).find(s => !s.edge.some(([x,z]) => homes(x,z,.25))); if(r) sides.push(r); }
    if(back>h.len-40||sides.length<2||sides.some(s => s.to<8||s.to>g.len-8)) continue; return {m:min(...sides.map(s => abs(s.to-sg))),back,side,sides}; }
  return null;
}

// The heights of the ends, once the freeways have theirs. k.open: where the edge of a freeway leaves room for a junction
function endHeights(k){
  const {ground,openD} = k;
  const ease = (h,q,y) => { const n = h.p.length, d = y-h.ys[q?n-1:0], l = clamp(abs(d)*26,20,110); h.ys = h.ys.map((v,i) => v+d*(1-smooth(0,l,q?h.len-h.L[i]:h.L[i]))); }, end = e => e.h.ys[e.q?e.h.p.length-1:0];
  for(const e of k.plan){ const {h,q} = e;
    if(e.how==="join") ease(h,q,hwAt(e.g,e.sg).y);
    if(e.how==="bend"){ const y = max(end(e),end(e.to)); ease(h,q,y); ease(e.to.h,e.to.q,y); }
    if(e.how==="street"){ // Rises from the street with 12 to 20%, passes over the next street, and meets the deck
      const at = s => { const p = hwAt(h,clamp(q?h.len-s:s,0,h.len)), o = q?1:-1, m = min(0,s); return {x:p.x-p.dx*o*m,z:p.z-p.dz*o*m,y:p.y}; }, G = clamp(3.8/(e.gap-4),.12,.2), base = max(0,ground(at(e.s).x,at(e.s).z))+.15, rise = d => base+(d<1?0:d<9?G*(d-1)*(d-1)/16:G*(d-5)), wide = h.h>4?16:0; let D = 12; while(D<120&&rise(D)<at(e.s+D).y) D += 1; D = min(D+4,h.len-e.s-60);
      const l = []; for(let d=0;d<D+wide-.5;d+=1.5){ const p = at(e.s+d); l.push([p.x,p.z,min(rise(d),p.y),lerp(SLIP,h.h,wide?smooth(D,D+wide-2,d):d/D)]); } { const p = at(e.s+D+wide); l.push([p.x,p.z,p.y,h.h]); }
      for(let i=0;i<4;i++) l.forEach((p,i) => { if(i>8&&i<l.length-1) p[2] = (l[i-1][2]+2*p[2]+l[i+1][2])/4; }); e.line = l; e.grade = max(...l.slice(1).map((p,i) => (p[2]-l[i][2])/(hypot(p[0]-l[i][0],p[1]-l[i][1])||1))); k.keep(h,q?0:e.s+D+wide,q?h.len-e.s-D-wide:h.len);
      const o = at(e.s+1); k.road.add((o.x+e.hub[0])/2,(o.z+e.hub[1])/2,SLIP+9,[[o.x,o.z],e.hub,SLIP+1.7,{at:e.at,hw:SLIP+1}]); } }   // no lamp and no tree in its mouth
for(const e of k.plan) if(e.how==="join") k.open.push(Array.from({length:13},(_,i) => { const p = hwAt(e.g,lerp(e.sides[0].to,e.sides[1].to,i/12)); return [p.x+p.nx*e.g.h*e.side,p.z+p.nz*e.g.h*e.side,p.y]; }));
}
// What is built there. high: the ribbon of the freeways
function buildEnds(k,high,statics){
  const {plan,C} = k, strip = (a,b,kind,at=0) => { const o = high.p.length/3; let v = 0; a.forEach((p,i) => { const q = b[i], w = hypot(p[0]-q[0],p[2]-q[2])/2; if(i) v += hypot(p[0]-a[i-1][0],p[2]-a[i-1][2]); for(const [r,s] of [[p,-w],[q,w]]){ high.p.push(...r); high.n.push(0,1,0); high.u.push(s,v); high.k.push(kind,99,-1,-1); high.at.push(at); } if(i){ const j = o+i*2; high.ix.push(j-2,j-1,j,j-1,j+1,j); } }); }, wall = (l,deep=.7) => high.add(l,0,4,0,deep);
  const beside = l => [-1,1].map(q => l.map((p,i) => { const a = l[max(0,i-1)], b = l[min(l.length-1,i+1)], dx = b[0]-a[0], dz = b[1]-a[1], n = hypot(dx,dz)||1; return [p[0]-dz/n*p[3]*q,p[2],p[1]+dx/n*p[3]*q]; }));
  const leg = (x,z,y,r,w) => { const g = max(0,k.ground(x,z)); if(y-g<3.2||k.openD(x,z)<.8||C.hw.some(h => lineD(x,z,h.p)<h.h+1&&hwNear(h,x,z).y<y-2)) return; statics.put(x,min(0,g),z,r,1.05,y-.6-min(0,g),1.05,STONE); statics.put(x,y-1.2,z,r,w*1.5,.6,1.3,STONE); };
  high.gap = null; for(const e of plan){ const {h,q} = e;
    if(e.how==="join"){ const y0 = h.ys[q?h.p.length-1:0], [l,r] = e.sides.map(s => { const y1 = hwAt(e.g,s.to).y; return s.edge.map(([x,z],i,a) => [x,lerp(y0,y1,i/(a.length-1)),z]); }), low = min(y0,l.at(-1)[1],r.at(-1)[1])-max(0,k.ground(l[6][0],l[6][2]));
      { const c = hwAt(e.g,e.sg), under = [l,r].map(l => { const p = l.at(-1); return [...l.slice(0,-1),[p[0],p[1]-.03,p[2]],[p[0]-c.nx*e.side*1.4,p[1]-.04,p[2]-c.nz*e.side*1.4]]; }); strip(...under,7); } for(const s of [l,r]) wall(s,low<3.5?low+.4:.7); leg((l[4][0]+r[4][0])/2,(l[4][2]+r[4][2])/2,l[4][1],0,3); }
    if(e.how==="bend"){ const y = h.ys[q?h.p.length-1:0], n = e.line.length-1, line = e.line.map(([x,z],i) => [x,z,y,lerp(h.h,e.to.h.h,smooth(.1,.9,i/n))]), [a,b] = beside(line), low = y-max(0,k.ground(...e.line[n>>1])); strip(a,b,h.h===e.to.h.h?h.h<4?11:2:7); for(const s of [a,b]) wall(s,low<3.5?low+.4:.7); leg(...e.line[n>>1],y,0,h.h); }
    if(e.how==="street"){ const l = e.line, n = l.findIndex(p => p[3]>SLIP+.01), m = n<0||h.h<4?l.length:n, [a,b] = beside(l), low = l.findIndex(p => p[2]>3.4); strip(a.slice(1,m),b.slice(1,m),11); if(m<l.length) strip(a.slice(m-1),b.slice(m-1),7);
      for(const s of [a,b]){ wall(s.slice(1,low+1),3.9); wall(s.slice(low),.7); } for(let i=low+3;i<l.length;i+=9) leg(l[i][0],l[i][1],l[i][2],atan2(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]),l[i][3]);
      // The mouth opens together with the street
      const p = l[0], d = [p[0]-l[2][0],p[1]-l[2][1]], f = hypot(...d), u = [d[0]/f,d[1]/f], y = p[2]+.01, deep = (e.hub[0]-p[0])*u[0]+(e.hub[1]-p[1])*u[1], row = (s,w) => [-1,1].map(q => [p[0]+u[0]*s-u[1]*w*q,y,p[1]+u[1]*s+u[0]*w*q]);
      if(e.bend){ const c = [p[0]-u[0]*2,p[1]-u[1]*2], z = [e.hub[0]+e.bend[0],e.hub[1]+e.bend[1]], [a,b] = beside(bezier(c,corner(c,u,z,e.bend.map(v => v/hypot(...e.bend))),z,14).map(([x,z],i) => [x,z,y,lerp(SLIP-.15,e.hw,smooth(0,.8,i/14))])); strip(a,b,7,e.at); }
      else { const rows = [row(-1.7,SLIP-.1),row(.2,SLIP+.5),row(.9,SLIP+1.5),row(deep,SLIP+1.7)]; strip(rows.map(r => r[0]),rows.map(r => r[1]),7,e.at); }
      e.shut = {x:p[0]-u[0]*2.2,z:p[1]-u[1]*2.2,r:atan2(u[0],u[1]),y:l[1][2],at:e.at}; }
    if(e.how==="ramps"||e.how==="wall"){ const i = q?h.p.length-1:0, a = h.p[i], b = h.p[q?i-1:1], y = h.ys[i], r = atan2(a[0]-b[0],a[1]-b[1]), w = h.h-(e.how==="ramps"?.2:0); statics.put(a[0],y-.7,a[1],r,w*2,1.25,.3,STONE); for(const x of [-.5,.5]) statics.put(a[0]+cos(r)*w*x,y+.62,a[1]-sin(r)*w*x,r,w*.7,.5,.12,lin("#b8402e")); leg(a[0]-sin(r)*2,a[1]-cos(r)*2,y,r,w); } }
}
// Barriers across a way down whose street has not been built yet. Its cars wait beyond the horizon, so that the first ones arrive when it opens
function closedEnds(N){
  for(const c of fleet) if(c.e?.up&&c.e.at>N) c.s = c.e.far-6-(c.k%23)*11;
  const I = W.shut; if(!I||I.at===N) return; I.at = N; I.n = 0;
  for(const {shut} of W.ends) if(shut&&N<shut.at){ const {x,z,r,y} = shut, a = cos(r), b = -sin(r), put = (o,h,w,t,d,c) => I.put(x+a*o,y+h,z+b*o,r,w,t,d,lin(c));
    for(const o of [-1.75,0,1.75]) put(o,0,1.55,.42,.42,"#b9b5aa"); for(const o of [-2.1,2.1]) put(o,.4,.09,.75,.09,"#8b8d8f"); for(let i=0;i<8;i++) put(-2.1+i*.6,.78,.6,.3,.07,i%2?"#d8d6cf":"#a93226"); }
  I.done();
}
const hwNear = (h,x,z) => { let b = 1e9, s = 0; h.p.forEach((p,i) => { const d = hypot(p[0]-x,p[1]-z); if(d<b){ b = d; s = h.L[i]; } }); return {...hwAt(h,s),s}; };
// ── Lanes ──
// Every lane is one piece of road, or several where a junction splits it: cars in the lanes beside a junction all turn into the other freeway, and cars from there take their place behind it, so nobody has to merge.
// Pieces that follow each other are one path. Those from horizon to horizon carry through traffic; where a freeway ends in a street or in ramps, only cars that drive between town and freeway go there
function freewayLanes(k){
  const {C,w,ix,ramps,plan,Lr,E,T} = k, d = C.side, pieces = [], ends = plan.filter(e => ["street","ramps","wall"].includes(e.how)), bare = new Set(ends.map(e => e.h));
  for(let more=true;more;){ more = false; for(const e of plan){ const o = e.how==="join"?e.g:e.how==="bend"?e.to.h:null; if(!o) continue; const pair = (a,b) => { if((bare.has(b)||b.h<4)&&!bare.has(a)){ bare.add(a); more = true; } }; pair(e.h,o); if(e.how==="bend") pair(o,e.h); } }   // these have cars on their outer lanes only
  // Inside a sharp bend a lane beside the line would run back for a moment
  const tidy = (l,c) => { const o = [l[0]]; l.forEach((p,i) => { const a = c[max(0,i-1)], b = c[min(c.length-1,i+1)], q = o.at(-1), n = hypot(b[0]-a[0],b[1]-a[1])||1; if((p[0]-q[0])*(b[0]-a[0])+(p[2]-q[2])*(b[1]-a[1])>.12*n) o.push(p); }); if(o.at(-1)!==l.at(-1)) o.splice(o.length>1?-1:1,1,l.at(-1)); return o; };
  const spot = (h,s,o) => { const p = hwAt(h,s); return [p.x+p.nx*o,p.y+.02,p.z+p.nz*o]; };
  C.hw.forEach(h => { for(const o of h.h<4?[1.4]:bare.has(h)?[4.1]:[1.7,4.1]) for(const s of [-1,1]){ const fw = s*d<0, L = fw?h.L:[...h.L].reverse(), all = offset(h.p,o*s,0).map((q,i) => [q[0],h.ys[i]+.02,q[2]]), pts = fw?all:all.reverse(), way = fw?h.p:[...h.p].reverse(), at = s => { const p = hwAt(h,s); return [p.x,p.z]; }, out = o!==1.7;
    const gaps = plan.filter(e => e.how==="join"&&e.g===h&&e.side===s&&(out||!bare.has(e.h))).map(e => { const t = e.sides.map(x => x.to).sort((a,b) => fw?a-b:b-a); return {e,up:t[0],down:t[1]}; }).sort((a,b) => fw?a.up-b.up:b.up-a.up); let from = L[0];
    for(const g of [...gaps,null]){ const to = g?g.up:L.at(-1), in_ = L.map((l,i) => i).filter(i => fw?L[i]>from+.2&&L[i]<to-.2:L[i]<from-.2&&L[i]>to+.2), p = g||gaps.length?[spot(h,from,o*s),...in_.map(i => pts[i]),spot(h,to,o*s)]:pts; pieces.push({h,s,o,out,fw,from,to,pts:tidy(p,g||gaps.length?[at(from),...in_.map(i => way[i]),at(to)]:way)}); if(g){ g.before = pieces.at(-1); from = g.down; } }
    gaps.forEach((g,i) => { const b = pieces.at(-1-gaps.length+i), a = pieces.at(-gaps.length+i); (g.e.host||(g.e.host = [])).push({o,b,a}); }); } });
  const arrive = e => pieces.filter(p => p.h===e.h&&p.fw===(e.q===1)&&abs(p.to-(e.q?e.h.len:0))<.01), leave = e => pieces.filter(p => p.h===e.h&&p.fw===(e.q!==1)&&abs(p.from-(e.q?e.h.len:0))<.01);
  const link = (a,b) => { if(!a||!b) return; const p = a.pts, q = b.pts, u = [p.at(-1)[0]-p.at(-2)[0],p.at(-1)[2]-p.at(-2)[2]], v = [q[1][0]-q[0][0],q[1][2]-q[0][2]], m = corner([p.at(-1)[0],p.at(-1)[2]],u.map(x => x/hypot(...u)),[q[0][0],q[0][2]],v.map(x => x/hypot(...v))); a.next = b; b.prev = a; a.bend = bezier(p.at(-1),[m[0],(p.at(-1)[1]+q[0][1])/2,m[1]],q[0]).slice(1,-1); };
  const match = (l,o) => l.find(p => p.out===(o!==1.7));
  for(const e of plan){ if(e.how==="join") for(const {o,b,a} of e.host||[]){ link(b,match(leave(e),o)); link(match(arrive(e),o),a); }
    if(e.how==="bend") for(const o of [1.7,4.1]) for(const back of [0,1]){ const [x,y] = back?[e.to,e]:[e,e.to], a = match(arrive(x),o), b = match(leave(y),o); if(!a||!b) continue; link(a,b); const l = back?[...e.line].reverse():e.line, n = l.length-1; a.bend = l.map(([x,z],i) => { const p = l[max(0,i-1)], q = l[min(n,i+1)], f = hypot(q[0]-p[0],q[1]-p[1]), u = -d*lerp(a.o,b.o,smooth(.1,.9,i/n)); return [x-(q[1]-p[1])/f*u,lerp(a.pts.at(-1)[1],b.pts[0][1],i/n),z+(q[0]-p[0])/f*u]; }); a.bend = tidy(a.bend,l.map(p => [p[0],p[1]])).slice(1,-1); } }
  for(const e of ends){ for(const p of arrive(e)) p.last = e; for(const p of leave(e)) p.first = e; }
  const chain = p => { const l = []; for(;p&&!p.seen;p=p.next){ p.seen = true; l.push(p); } return l; }, span = l => l.reduce((n,p) => n+abs(p.to-p.from),0);
  const road = (l,n,cut=0) => { const P = [], S = []; l.forEach((p,i) => { p.pts.forEach((q,j) => { P.push(q); S.push(!j&&i&&i===cut?0:1); }); if(p.bend) for(const q of p.bend){ P.push(q); S.push(1.7); } }); const path = new Path(P); if(l.length>1){ const D = path.L.map((v,i,L) => i?v-L[i-1]:0); for(let i=1;i<P.length;i++) path.L[i] = path.L[i-1]+(S[i]?D[i]*S[i]:1); path.len = path.L.at(-1); }
    const r = [path,n,l.some(p => p.o>2)?13:17]; r.open = !cut&&!l[0].first; r.two = l.every(p => p.h.h>4&&bare.has(p.h)); r.far = cut?path.L[S.indexOf(0)]:path.len; l.forEach(p => p.road = r); w.paths.push(r); return r; };
  for(const p of pieces) if(!p.prev&&!p.first){ const l = []; for(let x=p;x;x=x.next) l.push(x); if(!l.at(-1).last) road(chain(p),clamp(Math.round(span(l)/75),5,l.length>1?30:18)); }
  const lone = []; for(const e of ends) for(const p of pieces) if(p.first===e&&!p.seen){ const l = chain(p), z = l.at(-1).last; if(z) road(l,0); else lone.push([e,l]); }
  const back = pieces.filter(p => !p.prev&&!p.first&&!p.seen).map(chain); for(const [e,l] of lone){ const i = max(0,back.findIndex(b => b.at(-1).last===e)), [b] = back.splice(i,1); road(b?[...l,...b]:l,0,b?l.length:0); }
  for(const l of back) road(l,0); for(const p of pieces) if(!p.seen){ const l = chain(p); road(l,clamp(Math.round(span(l)/75),5,30)); }
  // ── Between town and freeway: up one ramp from the kerb lane of the street, along the outer freeway lane, and down the opposite ramp of the same side into the street
  const flow = l => { for(let i=1;i<l.length-1;i++) if((l[i][0]-l[i-1][0])*(l[i+1][0]-l[i][0])+(l[i][2]-l[i-1][2])*(l[i+1][2]-l[i][2])<0){ l.splice(i,1); i = max(0,i-2); } return l; };   // a ramp that is pulled to its street at the end may take a step back
  const up = [], down = [], near = (lane,q) => { let b = 1e9, a = 0; for(let u=0;u<lane.len;u+=.5){ lane.at(u,P0); const g = hypot(P0[0]-q[0],P0[2]-q[2]); if(g<b){ b = g; a = u; } } return a; };
  const trip = (u,o,most) => { if(!u.road.open) most = max(most,clamp(Math.round((o.pos-u.pos)/(u.road.two?36:50)),4,80));   // the only cars there are
    const lane = u.road[0], from = u.pos, run = (o.pos-from+lane.len)%lane.len||lane.len, r = {i:u.exit?u.exit.rs[0].i:E.length+w.ramps.length,w:1,up:u.p,road:u.road,lane,from,run,down:o.p,len:u.p.len+run+o.p.len,to:o.to,most,base:u.road.open?6:most,two:u.road.two,at:max(u.at||0,o.at||0)}; const far = u.road.far-from; r.far = u.p.len+(far>0&&far<run?far:run); w.ramps.push(r); if(u.exit) u.exit.rs.push(r); else (u.e.exits||(u.e.exits=[])).push(u.exit = {rs:[r],get r(){ return this.rs[turnAbout(this.rs.length)]; },s:u.s,dir:u.dir}); };
  for(const c of ix) for(const sz of [-1,1]){ const f = d*-sz, m = hwAt(c.h,c.s), [,,e,s,dir] = c.ends[(c.ux*m.nx+c.uz*m.nz)*sz>0?1:0]; along(e,s,T); const g = (e.w===2?2.2:.72)*d*dir, kx = T[3]*g*dir, kz = -T[2]*g*dir;
    const ramp = (sx,q) => { const r = ramps.find(r => r.c===c&&r.sx===sx&&r.sz===sz); return r&&r.p.map((p,i) => { const g = q*smooth(.72,1,p[1]); return [p[0]+kx*g,max(.15,r.y[i]+.02),p[2]+kz*g]; }); }, on = sx => pieces.find(p => p.h===c.h&&p.s===sz&&p.out&&(c.s+sx*Lr-p.from)*(c.s+sx*Lr-p.to)<=0)||pieces.find(p => p.h===c.h&&p.s===sz&&p.out);
    const a = ramp(f,-dir), b = ramp(-f,dir), most = c===ix[0]?18:min(8,floor(48/ix.length)), A = a&&{p:new Path(flow(a).reverse(),false),road:on(f).road,e,s:dir>0?e.len-s:s,dir:-dir,most}, B = b&&{p:new Path(flow(b),false),road:on(-f).road,to:{e,s:dir>0?s:e.len-s,dir}}; if(A&&A.road) A.pos = near(A.road[0],A.p.p.at(-1)); if(B&&B.road) B.pos = near(B.road[0],B.p.p[0]); if(A&&B&&!(A.road===B.road&&A.road?.open)){ A.pos += .4; B.pos -= .6; }
    if(A&&B&&A.road===B.road&&A.road?.open) trip(A,B,most); else { if(A?.road) up.push(A); if(B?.road) down.push(B); } }
  for(const x of ends) if(x.how==="street"){ const {inn,out,line:l} = x, kerb = ({e,s,dir},t=0) => { const o = (e.w===2?2.2:.62)*-d*dir; along(e,dir>0?s+t:e.len-s-t,T); return [T[0]-T[3]*o,.15,T[1]+T[2]*o]; };
    const side = o => l.map((p,i) => { const a = l[max(0,i-1)], b = l[min(l.length-1,i+1)], dx = b[0]-a[0], dz = b[1]-a[1], n = hypot(dx,dz)||1, u = lerp(1.2,outer(x.h),clamp((p[3]-SLIP)/(x.h.h-SLIP),0,1))*o; return [p[0]-dz/n*u,p[2]+.02,p[1]+dx/n*u]; }).slice(2);
    const turn = (g,on) => { const f = kerb(on), h = kerb(on,-.5), a = g[0], b = g[1], m = corner([a[0],a[2]],[a[0]-b[0],a[2]-b[2]].map((x,_,l) => x/hypot(...l)),[f[0],f[2]],[f[0]-h[0],f[2]-h[2]].map((x,_,l) => x/hypot(...l))); return [...bezier(f,[m[0],.16,m[1]],a,8),...g.slice(1)]; };
    // Away from the street one drives on one's own side of the line; the way down is on the other side of it
    const A = {p:new Path(turn(side(-d),inn),false),at:x.at,...inn,road:leave(x).find(p => p.out)?.road,most:10}, B = {p:new Path(turn(side(d),out).reverse(),false),at:x.at,to:out,road:arrive(x).find(p => p.out)?.road};
    if(A.road){ A.pos = near(A.road[0],A.p.p.at(-1)); up.push(A); } if(B.road){ B.pos = near(B.road[0],B.p.p[0]); down.push(B); } }
  up.sort((a,b) => a.pos-b.pos); for(const u of up){ const far = o => u.road.open?(o.pos-u.pos+u.road[0].len)%u.road[0].len:o.pos-u.pos, l = down.filter(o => o.road===u.road&&!o.used&&far(o)>30).sort((a,b) => far(a)-far(b)); if(!l.length) continue; l[0].used = true; trip(u,l[0],u.most); }
  for(const o of down) if(!o.used&&!o.road.open){ const u = up.filter(u => u.road===o.road&&o.pos-u.pos>30).at(-1); if(u) trip(u,o,u.most); }   // the way in and out that is left over
}
