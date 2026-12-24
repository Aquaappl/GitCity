// ───────── Junctions ─────────
// A car picks its next road before the junction and keeps it. It crosses on a curve from its own lane into the lane it wants (a way), which is a short road of its own for as long as that takes.
// It enters when the light allows it, when there is room behind the last car of the next road, and when no car on a crossing way is in front of it. Among those who wait, whoever came first goes first, and going straight on counts as a little earlier.
const laneOff = (e,k) => (e.w===2?(k%2?.85:2.2):.62)*-W.C.side;
const lanePoint = (e,s,dir,k,o) => { along(e,dir>0?s:e.len-s,P4); const u = P4[2]*dir, v = P4[3]*dir, f = laneOff(e,k); o[0] = P4[0]-v*f; o[1] = P4[1]+u*f; o[2] = u; o[3] = v; return o; };
const ahead = c => c.dir>0?c.e.b:c.e.a, openArms = (n,N) => n.e.filter(e => e.at<=N&&e.a!==e.b);
// How far from the middle of node n a car on road e has room to wait beside the other roads: further back where one of them leaves at a sharp angle
function clearOf(n,e){
  const arms = openArms(n,U.uN.value), key = arms.length*1e4+arms.reduce((k,q) => k+q.i%97,0), m = n.clear||(n.clear = new Map()), old = m.get(e); if(old&&old[0]===key) return old[1];
  const way = q => { const [,,u,v] = along(q,q.a===n?min(2,q.len/2):max(q.len-2,q.len/2),P4); return q.a===n?[u,v]:[-u,-v]; }, wide = max(0,...arms.filter(q => q!==e).map(q => q.hw)), [u,v] = way(e); let s = arms.length<2?2.4:arms.length<3?2.2:e===n.e.find(q => q.w===2)&&wide<3?2.6:wide+1.9;
  if(arms.length>2) for(const q of arms) if(q!==e){ const [x,z] = way(q), t = Math.acos(clamp(u*x+v*z,-1,1)); if(t<1.2) s = max(s,min(12,(e.hw+q.hw)/2/Math.tan(t/2)+1.2)); }
  m.set(e,[key,s]); return s;
}
// Where the way of a car from road e through node n begins or ends
const setBack = (n,e) => min(e.len*.42,clearOf(n,e));
function wayThrough(c,n,out){
  const e = c.e, dir = c.dir, od = out===e?-dir:out.a===n?1:-1, open = n.e.reduce((k,q,i) => q.at<=U.uN.value?k+2**i:k,0), key = [e.i,dir,out.i,od,c.k%2,open].join();
  const all = W.ways||(W.ways = new Map()); let w = all.get(key); if(w) return w;
  const arms = openArms(n,U.uN.value), hold = setBack(n,e); let a, b, t, p; for(const f of [1,.75,.55,.4]){ a = hold*f; b = setBack(n,out)*f; p = [];   // tighter where the curve would leave the tarmac
    const A = lanePoint(e,e.len-a,dir,c.k,[]), B = lanePoint(out,b,od,c.k,[]), D = hypot(B[0]-A[0],B[1]-A[1]), m = max(4,Math.ceil(D/.7)); t = Math.acos(clamp(A[2]*B[2]+A[3]*B[3],-1,1)); const h = t>2.6?max(1.7,D*.7):D*(t<.05?1/3:4/3*Math.tan(t/4)/(2*sin(t/2)));
    for(let i=0;i<=m;i++){ const s = i/m, u = 1-s, f = [u*u*u,3*u*u*s,3*u*s*s,s*s*s]; p.push([f[0]*A[0]+f[1]*(A[0]+A[2]*h)+f[2]*(B[0]-B[2]*h)+f[3]*B[0],.15,f[0]*A[1]+f[1]*(A[1]+A[3]*h)+f[2]*(B[1]-B[3]*h)+f[3]*B[1]]); }
    if(p.every(([x,,z]) => arms.some(q => lineD(x,z,q.p)<q.hw-.4))) break; }
  const path = new Path(p,false); w = {i:1e6+all.size,w:1,way:path,n,in:e,dir,out,od,a,b,hold,len:max(.1,path.len),at:max(e.at,out.at),v:t>2?3:t>.6?4.8:9,straight:t<.6,arms:arms.length,meets:new Map()}; all.set(key,w); return w;
}
// The stretch of way p on which its car is in the way of one on way q, or null
function crossing(p,q){
  if(p.meets.has(q)) return p.meets.get(q); const A = [0,0,0], B = [0,0,0]; let a = 1e9, b = -1; for(let s=0;s<=p.len+.2;s+=.35){ p.way.at(min(s,p.len),A); for(let u=0;u<=q.len+.2;u+=.35){ q.way.at(min(u,q.len),B); if(hypot(A[0]-B[0],A[2]-B[2])<1){ a = min(a,s); b = max(b,s); break; } } }
  const r = b<0?null:[a,b]; p.meets.set(q,r); return r;
}
// Too short to wait on between two junctions
const tight = (c,e) => e.len-clearOf(e.a,e)-clearOf(e.b,e)<vehicleRadius(c)*2+.4;
// Could car c start on way w now? If not, c.claim says whether only the others at this junction keep it from going
function wayFree(c,w,lanes,t){
  const n = w.n, r = vehicleRadius(c), end = laneKey(w.out,w.od,c); let room = 0, free = true; c.claim = false;
  if(n.fleet!==W.fleetKey){ n.fleet = W.fleetKey; n.inside = []; n.waiting = []; }
  for(let i=n.inside.length;i--;){ const {c:q,w:v} = n.inside[i], s = q.e.at>U.uN.value||q.e.up?1e9:q.e===v?q.s:q.go===v||q.plan?.includes(v)?-.1:q.e===v.out&&q.dir===v.od?v.len+q.s-v.b:1e9, R = vehicleRadius(q); if(s-R>v.len+.4||q===c){ n.inside.splice(i,1); continue; }
    if(s<0&&(q.e===c.e&&q.dir===c.dir?q.s<c.s:v.in===c.e&&v.dir===c.dir)) continue;   // still behind c
    if(s<v.len&&laneKey(v.out,v.od,q)===end) room += 2*R+.5;
    if(v===w){ if(s<R+r+.6) free = false; } else if(w.arms>2||v.in===w.in){ const x = crossing(v,w); if(x&&s-R<x[1]+.2&&(x[1]+.2+R-s)/min(v.v,q.v*q.f)+.2>(crossing(w,v)[0]-r)/min(w.v,c.v*c.f)) free = false; } }   // unless it is gone by the time c gets there
  if(tight(c,w.out)){ if(room||lanes.get(end)?.some(q => !q.go)) return false; }   // someone stands there
  else { const tail = lanes.get(end)?.at(-1), last = tail?tail.s-vehicleRadius(tail)-.5:room?w.out.len-setBack(w.od>0?w.out.b:w.out.a,w.out)-.5:1e9; if(last-room<w.b+(w.arms>2?2*r+.2:r)) return false; }
  c.claim = true; const mine = rank(c,w,t); n.waiting = n.waiting.filter(q => t-q.t<.35&&q.c.claim&&q.c.next===q.w&&q.c!==c);
  return free&&!(w.arms>2&&n.waiting.some(q => q.rank<mine&&crossing(q.w,w)));
}
const rank = (c,w,t) => c.since===undefined?t:c.since-(w.straight?2.5:0);
// The ways of car c through the next junction, and through the ones right behind it if there is no place to wait in between
function planWays(c,N,t){
  const l = [], {e,dir} = c; for(let i=0;i<4;i++){ const n = ahead(c), w = wayThrough(c,n,nextRoad(c,n,openArms(n,N).filter(q => q!==c.e),N,t)); l.push(w); if(w.out===e||!tight(c,w.out)) break; c.e = w.out; c.dir = w.od; }
  c.e = e; c.dir = dir; c.next = l[0]; c.plan = l.slice(1); c.go = null;
}
// One step of a car on the streets. False while its road is closed
function driveStreet(c,t,dt,N,lanes){
  const r = vehicleRadius(c);
  if(c.e.way){ const w = c.e, tail = lanes.get(laneKey(w.out,w.od,c))?.at(-1), limit = min(c.followLimit??Infinity,tail?w.len+tail.s-w.b-vehicleRadius(tail)-r-.5:Infinity); c.s = max(c.s,min(limit,c.s+dt*min(w.v,c.v*c.f)));
    if(c.s<w.len) return; c.s += w.b-w.len; c.e = w.out; c.dir = w.od; c.next = c.go = c.plan.shift()||null; const key = laneKey(c.e,c.dir,c), q = lanes.get(key); if(q) q.push(c); else lanes.set(key,[c]); return; }
  const n = ahead(c), e = c.e, left = e.len-c.s; if(e.exits) for(const x of e.exits) if(x.dir===c.dir) x.s = min(x.at??=x.s,e.len-setBack(n,e)-2);   // a ramp leaves the street before the junction
  if(c.next&&(c.next.at>N||c.next.in!==e||c.next.dir!==c.dir)) { c.next = c.go = null; }
  if(!c.next&&left<14||c.next&&!c.go&&t-(c.since??t)>(c.claim?14:6)){ planWays(c,N,t); if(c.since!==undefined) c.since = t; }
  const w = c.next, line = w?e.len-w.a:Infinity, signal = c.dir>0?e.endSignal:e.startSignal, held = signal?.red&&!c.go?e.len-signal.stop-r:Infinity; let limit = min(c.s>held?Infinity:held,c.followLimit??Infinity);
  const to = min(limit,c.s+dt*c.v*c.f), stop = w?e.len-w.hold-r+.8:Infinity; if(w&&!c.go&&to>stop){ const ways = [w,...c.plan]; if(ways.every(w => wayFree(c,w,lanes,t))){ c.go = w; delete c.since; for(const w of ways) w.n.inside.push({c,w}); } else { c.since ??= t; if(c.claim&&!signal?.red) n.waiting.push({c,w,t,rank:rank(c,w,t)}); limit = min(limit,max(stop,c.s)); } }
  c.s = max(c.s,min(limit,c.s+dt*c.v*c.f)); if(w&&c.go&&c.s>=line){ c.s -= line; c.e = w; c.dir = 1; const key = laneKey(w,1,c), q = lanes.get(key); if(q) q.push(c); else lanes.set(key,[c]); }
}
// People, riders and carts go their own way through a crossing
function stroll(c,t,dt,N){
  c.s += dt*c.v*c.f; if(c.s<=c.e.len) return; const n = ahead(c), e = nextRoad(c,n,openArms(n,N).filter(e => e!==c.e),N,t); c.dir = e===c.e?-c.dir:e.a===n?1:-1; c.s = 0; c.e = e;
}
// Where car number i starts: on an open road, off the junctions and not inside another car. taken: the places given out so far, by lane
function startPlace(c,i,roads,taken){
  const r = vehicleRadius(c); for(let k=0;k<9;k++){ const e = roads[floor(hash(i,54+k*7)*roads.length)], dir = hash(i,55+k*7)<.5?1:-1, a = setBack(dir>0?e.a:e.b,e)+r-1, b = e.len-setBack(dir>0?e.b:e.a,e)-r+1, s = lerp(a,max(a,b),hash(i,56+k*7)), key = laneKey(e,dir,c), l = taken.get(key)||[]; Object.assign(c,{e,dir,s}); if(k<8&&(b<a||l.some(q => abs(q[0]-s)<q[1]+r+.6))) continue; l.push([s,r]); taken.set(key,l); return c; }
}
