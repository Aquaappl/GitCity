// ───────── Where a building could stand ─────────
// All fronts along the roads near a point, the nearest first, that would take the order q as it is. A generator: looking everywhere takes longer than a frame. Yields a plot, or nothing after each try
function* placesFor(q,x,z,R=170){
  const L = []; for(const id of D.roads.near(x,z,R)){ const e = edge(id); if(!e||isRail(e)) continue; for(const side_ of [1,-1]){ const F = frontage(e,side_); if(!F||F[1]-F[0]<q.w) continue; const n = max(1,floor((F[1]-F[0]-q.w)/1.6)); for(let i=0;i<=n;i++){ const s = lerp(F[0]+q.w/2,F[1]-q.w/2,n?i/n:.5), o = on(e,s); L.push([hypot(o[0]-x,o[1]-z),id,side_,s]); } } }
  L.sort((a,b) => a[0]-b[0]||a[1]-b[1]||a[3]-b[3]); const had = []; for(const [d,e,side_,s] of L){ if(d>R) break; const E = edge(e); if(!E||!frontage(E,side_)){ yield null; continue; } const one = {...q,on:{e,q:side_,s}}, l = spotOf(one); if(!l||had.some(h => overlap(h,l))){ yield null; continue; } const p = planPlace(one); if(p.ok) had.push(p.l); yield p.ok?p.l:null; }
}
