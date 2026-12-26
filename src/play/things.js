// ───────── Plants, furniture and grounds set by hand ─────────
// A thing is {id,k,x,z,r: turned by,s: size}. rad: half its width, on: may stand on a pavement, face: looks at the nearest road or ground when nobody turns it
const THINGS = {
  oak:{of:"tree",tree:"leaf",rad:.3,size:1.3,price:35,on:1}, plane:{of:"tree",tree:"wild",rad:.3,size:1.5,price:35,on:1}, cherry:{of:"tree",tree:"leaf",rad:.3,size:1.2,price:45,on:1}, maple:{of:"tree",tree:"leaf",rad:.3,size:1.15,price:45,on:1}, fir:{of:"tree",tree:"fir",rad:.3,size:1.4,price:30}, pine:{of:"tree",tree:"pine",rad:.3,size:1.3,price:40}, palm:{of:"tree",tree:"palm",rad:.25,size:1,price:60,on:1},
  bush:{of:"tree",rad:.35,size:1,price:12,on:1}, hedge:{of:"tree",rad:.5,size:1,price:14,gap:.96,line:1}, flowers:{of:"tree",rad:.55,size:1,price:15,gap:1.2,on:1}, reeds:{of:"tree",rad:.4,size:1,price:8,wet:1}, boulder:{of:"tree",rad:.5,size:1,price:10},
  hire:{of:"prop",rad:1,price:320,on:1,face:1,gap:20}, bench:{of:"prop",rad:.35,price:20,on:1,face:1}, table:{of:"prop",rad:.6,price:30}, lamp:{of:"prop",rad:.12,price:40,on:1,face:1,gap:7}, light:{of:"prop",rad:.1,price:30,on:1,gap:4}, planter:{of:"prop",rad:.4,price:20,on:1}, bin:{of:"prop",rad:.12,price:8,on:1}, rack:{of:"prop",rad:.6,price:25,on:1,face:1}, bollard:{of:"prop",rad:.08,price:6,on:1,gap:.7}, fence:{of:"prop",rad:.5,price:10,gap:1,line:1}, wall:{of:"prop",rad:.5,price:16,gap:1,line:1}, flag:{of:"prop",rad:.12,price:25,on:1}, clock:{of:"prop",rad:.15,price:60,on:1}, kiosk:{of:"prop",rad:.7,price:180,on:1,face:1}, parasol:{of:"prop",rad:.6,price:30,on:1},
  fountain:{of:"prop",rad:1.6,price:400}, statue:{of:"prop",rad:.6,price:300}, swings:{of:"prop",rad:1,price:120}, slide:{of:"prop",rad:1,price:120}, sandpit:{of:"prop",rad:1,price:60}, pergola:{of:"prop",rad:1.4,price:160,face:1}, gazebo:{of:"prop",rad:1.3,price:260}, deck:{of:"prop",rad:1.5,price:320,wet:1,face:1}, steps:{of:"prop",rad:.9,price:80}
};
// Grounds: an outline and what covers it. fell: trees go
const GROUNDS = {lawn:{price:.6}, meadow:{price:.5}, plaza:{price:5,fell:1}, gravel:{price:2,fell:1}, earth:{price:.5,fell:1}, sand:{price:1.5,fell:1}, crops:{price:.8,fell:1}};
const enterThing = t => D.things.set(t.id,[[t.x-.5,t.z-.5,t.x+.5,t.z+.5]]);
const areaOf = p => abs(p.reduce((n,a,i) => { const b = p[(i+1)%p.length]; return n+a[0]*b[1]-b[0]*a[1]; },0)/2);
const within = (x,z,p) => { let o = false; for(let i=0,j=p.length-1;i<p.length;j=i++) if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0]) o = !o; return o; };
function planThing(k,x,z){
  const T = THINGS[k]; if(!T) return no("gone"); if(!inside(x,z,2)) return no("edge"); const h = height(x,z); if(T.wet?h<-1.6:h<-.45) return no("wet");
  for(const id of D.roads.near(x,z,5)){ const e = edge(id), n = nearest(e,x,z), y = on(e,n.s)[4]; if(y-height(x,z)>2.2||height(x,z)-y>COVER) continue; if(n.d<e.hw+(ROADS[e.k].lanes?T.on?.16:ROADS[e.k].side:0)+min(T.rad,.4)) return no("onroad"); }
  for(const id of D.lots.near(x,z,T.rad+.5)){ const l = lot(id); if(!l.b) continue; const c = cos(l.rot), s = sin(l.rot), a = x-l.x, b = z-l.z; if(abs(c*a-s*b)<l.w/2+T.rad*.5&&abs(s*a+c*b)<l.d/2+T.rad*.5&&l.use!=="green") return no("taken"); }
  for(const id of D.things.near(x,z,3)){ const t = S.things.get(id), q = THINGS[t.k]; if(hypot(t.x-x,t.z-z)<(T.line&&q.line?.55:(T.rad+q.rad)*.85)) return no("taken"); } return {ok:true,cost:T.price};
}
// l: [[kind,x,z,turned,size]]. What has no room is left out
function placeThings(l){
  // First all of them on trial, so that they see each other; they stay only if the whole lot can be paid and there is room for it
  const set = []; let cost = 0; for(const [k,x,z,r,s] of l){ const p = planThing(k,x,z); if(!p.ok) continue; cost += p.cost; const t = {id:S.next+set.length,k,x:rint(x*100)/100,z:rint(z*100)/100,r:rint(r*1000)/1000,s:rint(s*100)/100}; S.things.set(t.id,t); enterThing(t); set.push(t); }
  const why = !set.length?l.length===1?planThing(l[0][0],l[0][1],l[0][2]):no("noroom"):S.things.size>ROOM.things?no("room",{n:ROOM.things}):canPay(cost)?null:no("money",{cost}); if(why){ for(const t of set){ S.things.delete(t.id); D.things.delete(t.id); } return why; }
  S.next += set.length; for(const t of set){ const T = THINGS[t.k]; fellWild(t.x,t.z,T.of==="tree"?.9:T.rad+.6); touch("w",t.x,t.z,2); } pay(cost,"build"); return {ok:true,ids:set.map(t => t.id),cost};
}
const fellWild = (x,z,r) => { for(const i of wildNear(x,z,r)) S.felled.add(i); };
function dropThing(id){ const t = S.things.get(id); if(!t) return; S.things.delete(id); D.things.delete(id); touch("w",t.x,t.z,2); }
// what: "all" plants and furniture, "prop" only furniture, "tree" only plants, wild ones too
function clearThings(x,z,r,what="all"){ let n = 0; for(const id of D.things.near(x,z,r)){ const t = S.things.get(id); if(hypot(t.x-x,t.z-z)<=r&&(what==="all"||THINGS[t.k].of===what)){ dropThing(id); n++; } } if(what!=="prop"){ const l = wildNear(x,z,r); for(const i of l) S.felled.add(i); if(l.length) touch("w",x,z,r); n += l.length; } return n; }
// Grounds
function planArea(k,p){
  if(!GROUNDS[k]||p.length<3) return no("few"); for(let i=0;i<p.length;i++) for(let j=i+2;j<p.length;j++){ if(i===0&&j===p.length-1) continue; if(crossing(p[i],p[i+1],p[j],p[(j+1)%p.length])) return no("crossed"); }
  const A = areaOf(p); if(A<4) return no("small"); if(A>6000) return no("large");
  for(const [x,z] of p) if(!inside(x,z,2)) return no("edge"); return {ok:true,cost:rint(A*GROUNDS[k].price),area:A};
}
const crossing = (a,b,c,d) => { const f = (p,q,r) => (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]); return f(a,b,c)*f(a,b,d)<0&&f(c,d,a)*f(c,d,b)<0; };
const middle = p => { const x = p.map(q => q[0]), z = p.map(q => q[1]), a = (min(...x)+max(...x))/2, b = (min(...z)+max(...z))/2; return [a,b,max(max(...x)-a,max(...z)-b)+2]; };
function layArea(k,p){
  const r = planArea(k,p); if(!r.ok) return r; if(!canPay(r.cost)) return no("money",{cost:r.cost}); const a = {id:newId(),k,p:p.map(q => q.map(v => rint(v*100)/100))}; S.areas.set(a.id,a); const [x,z,m] = middle(p); if(GROUNDS[k].fell) for(const i of wildNear(x,z,m*1.5)){ const t = wildTree(i); if(within(t.x,t.z,p)) S.felled.add(i); } touch("w",x,z,m); touch("s",x,z,m); pay(r.cost,"build"); return {ok:true,id:a.id,cost:r.cost};
}
const areaAt = (x,z) => [...S.areas.values()].findLast(a => within(x,z,a.p));
function dropArea(id){ const a = S.areas.get(id); if(!a) return no("gone"); S.areas.delete(id); touch("w",...middle(a.p)); touch("s",...middle(a.p)); return {ok:true}; }
