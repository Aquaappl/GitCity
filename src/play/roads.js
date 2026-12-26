// ───────── Roads: a graph of nodes and curves ─────────
// Saved of an edge: the nodes a and b, the control point c of its curve (null: straight), its type k and heights h at even steps. shape() adds points p with heights y and lengths L
const mix2 = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const bezAt = (a,c,b,t) => { const u = 1-t; return c?[u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]:mix2(a,b,t); };
// Points at even steps of at most two units: p places, t where they are on the curve, L length up to there
function bez(a,c,b){
  const m = c?48:1, q = [], l = [0]; for(let i=0;i<=m;i++){ q.push(bezAt(a,c,b,i/m)); if(i) l.push(l[i-1]+hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])); }
  const len = l[m], n = max(1,ceil(len/2)), p = [], t = [], L = []; for(let i=0,j=1;i<=n;i++){ const s = len*i/n; while(j<m&&l[j]<s) j++; const f = (s-l[j-1])/(l[j]-l[j-1]||1), v = (j-1+clamp(f,0,1))/m; t.push(v); p.push(bezAt(a,c,b,v)); L.push(s); }
  return {p,t,L,len};
}
// The part of a curve between two of its places: ends and control point
const part = (a,c,b,t0,t1) => c?{a:bezAt(a,c,b,t0),b:bezAt(a,c,b,t1),c:mix2(mix2(a,c,t0),mix2(c,b,t0),t1)}:{a:mix2(a,b,t0),b:mix2(a,b,t1),c:null};
const tightest = l => { let r = 1e9; for(let i=1;i<l.p.length-1;i++){ const [a,b,c] = [l.p[i-1],l.p[i],l.p[i+1]], x1 = b[0]-a[0], z1 = b[1]-a[1], x2 = c[0]-b[0], z2 = c[1]-b[1], d = abs(atan2(x1*z2-z1*x2,x1*x2+z1*z2)); if(d>1e-4) r = min(r,hypot(x2,z2)/d); } return r; };
const valueAt = (h,f) => { const u = clamp(f,0,1)*(h.length-1), i = min(floor(u),h.length-2); return h.length<2?h[0]:lerp(h[i],h[i+1],u-i); };

// How deep below the ground a road has to be for the ground to close above it, in units: a tunnel. Less is a cutting
const COVER = 3.02, buriedAt = (x,z,y) => height(x,z)-y>COVER, inTunnel = (e,s) => { const o = on(e,s); return buriedAt(o[0],o[1],o[4]); };
// Heights along a road from ya to yb: it follows the ground, keeps above water and never gets steeper than its type allows, if that is possible
function profile(l,ya,yb,k,lift=[0,0],even=false){
  const n = max(1,Math.round(l.len/4)), d = l.len/n, gm = ROADS[k].grade*.96, at = i => l.p[min(l.p.length-1,Math.round(i/n*(l.p.length-1)))], G = [], wet = []; for(let i=0;i<=n;i++){ const [x,z] = at(i); G.push(height(x,z)); wet.push(isWet(x,z)); }
  let h = G.map((g,i) => { let s = 0, c = 0; for(let j=-2;j<=2;j++) if(G[i+j]!==undefined&&!wet[i+j]){ s += G[i+j]; c++; } const up_ = lerp(lift[0],lift[1],i/n); return (wet[i]?up_<-1.2?g:1.5:c?s/c:g)+up_; }); if(even) h = h.map((_,i) => lerp(ya,yb,i/n)); h[0] = ya; h[n] = yb;
  for(let q=0;q<3;q++) h = h.map((v,i) => i&&i<n?(h[i-1]+2*v+h[i+1])/4:v);
  for(let q=0;q<2;q++){ for(let i=1;i<n;i++) h[i] = clamp(h[i],h[i-1]-gm*d,h[i-1]+gm*d); for(let i=n-1;i>0;i--) h[i] = clamp(h[i],h[i+1]-gm*d,h[i+1]+gm*d); }
  // Below a river: deep enough under the bed, and the way down to there starts early
  if(min(...lift)<-1.2&&wet.some(Boolean)){ const top = G.map((g,i) => wet[i]&&lerp(lift[0],lift[1],i/n)<-1.2?g-COVER-.2:1e9); for(let i=1;i<=n;i++) top[i] = min(top[i],top[i-1]+gm*d); for(let i=n;i--;) top[i] = min(top[i],top[i+1]+gm*d); for(let i=1;i<n;i++) h[i] = min(h[i],top[i]); for(let i=1;i<n;i++) h[i] = max(h[i],h[0]-gm*d*i,h[n]-gm*d*(n-i)); }
  let grade = 0, deep = 0, over = 0, move = 0, under = 0, soak = false; for(let i=0;i<=n;i++){ if(i) grade = max(grade,abs(h[i]-h[i-1])/d); const v = h[i]-G[i]; if(!wet[i]) deep = max(deep,-v); if(v<-COVER) under += d; else if(wet[i]&&v<-.6&&i&&i<n) soak = true; else if(wet[i]||v>1.6) over += d; else move += abs(v)*d; }
  return {h:h.map(v => rint(v*100)/100),grade,deep,under:min(under,l.len),soak,over:min(over,l.len),move,wet:wet.some(Boolean)};
}

function addNode(x,z,y){ const n = {id:newId(),x:rint(x*100)/100,z:rint(z*100)/100,y:rint(y*100)/100}; S.nodes.set(n.id,n); D.arms.set(n.id,[]); return n; }
const xz = n => [n.x,n.z], node = id => S.nodes.get(id), edge = id => S.edges.get(id), arms = id => D.arms.get(id);
const other = (e,id) => e.a===id?e.b:e.a;
// Works out the points of an edge and enters it into the index
function shape(e){
  const a = node(e.a), b = node(e.b), l = bez(xz(a),e.c,xz(b)); e.p = l.p; e.t = l.t; e.L = l.L; e.len = l.len; e.hw = ROADS[e.k].hw; if(!e.h) e.h = profile(l,a.y,b.y,e.k).h; e.y = l.L.map(s => valueAt(e.h,s/l.len));
  const m = e.hw+ROADS[e.k].side+1; D.roads.set(e.id,e.p.slice(1).map((q,i) => { const p = e.p[i]; return [min(p[0],q[0])-m,min(p[1],q[1])-m,max(p[0],q[0])+m,max(p[1],q[1])+m]; }));
  for(const id of [e.a,e.b]){ const l = arms(id); if(!l.includes(e.id)) l.push(e.id); } fresh(e); const c = e.p[e.p.length>>1]; touch("r",c[0],c[1],e.len/2+12); return e;
}
// A change at a junction also moves the ends of the other roads there
const fresh = e => { D.ver++; for(const k of [e.a,e.b]){ D.joints.delete(k); for(const id of arms(k)||[]){ const o = S.edges.get(id); if(o?.p&&o!==e){ const m = o.p[o.p.length>>1]; touch("r",m[0],m[1],1); } } } };
// Place, direction and height at length s of an edge: [x,z,dx,dz,y]
function on(e,s,o=[]){ const L = e.L, n = L.length-1; s = clamp(s,0,e.len); const i = min(n-1,floor(s/(e.len/n))), f = (s-L[i])/(L[i+1]-L[i]||1), a = e.p[i], b = e.p[i+1], d = hypot(b[0]-a[0],b[1]-a[1])||1; o[0] = lerp(a[0],b[0],f); o[1] = lerp(a[1],b[1],f); o[2] = (b[0]-a[0])/d; o[3] = (b[1]-a[1])/d; o[4] = lerp(e.y[i],e.y[i+1],f); return o; }
// Nearest place on an edge: {s,d}
function nearest(e,x,z){ let d = 1e9, s = 0; for(let i=1;i<e.p.length;i++){ const [a,b] = e.p[i-1], [c,q] = e.p[i], u = c-a, v = q-b, t = clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1), g = hypot(x-a-u*t,z-b-v*t); if(g<d){ d = g; s = lerp(e.L[i-1],e.L[i],t); } } return {s,d}; }
const LOOSE = 5;                          // the end of a road is easier to hit: two ends side by side are never meant
// What a pointer at (x,z) means: a junction, a place on a road, or open ground
// want: only places at about this height, for a road on piers or below the ground. Without it the ground itself is meant, and what lies in a tunnel is left out
function snap(x,z,r=4,rail,want){ const level = y => want===undefined?!buriedAt(x,z,y):abs(y-want)<FLAT+.4;
  let best = null, d = r; for(const n of nodesNear(x,z,max(r,LOOSE))){ if(railNode(n.id)!==!!rail||!level(n.y)) continue; const q = hypot(n.x-x,n.z-z)*(arms(n.id).length<2&&!n.lock?min(1,r/LOOSE):1); if(q<d){ d = q; best = {n:n.id,x:n.x,z:n.z}; } } if(best) return best;
  for(const id of D.roads.near(x,z,r)){ const e = edge(id), q = nearest(e,x,z); if(isRail(e)===!!rail&&q.d-e.hw<d&&!e.lock&&level(on(e,q.s)[4])){ d = max(0,q.d-e.hw); const o = on(e,q.s), m = q.s<5?node(e.a):q.s>e.len-5?node(e.b):null; best = m?{n:m.id,x:m.x,z:m.z}:{e:id,s:q.s,x:o[0],z:o[1]}; } }
  return best||{x,z};
}
const nodesNear = (x,z,r) => { const o = new Set(); for(const id of D.roads.near(x,z,r)){ const e = edge(id); for(const k of [e.a,e.b]){ const n = node(k); if(hypot(n.x-x,n.z-z)<=r) o.add(n); } } return o; };
// Direction in which an edge leaves a node, taken over its first few units
const leaves = (e,id) => { const n = e.a===id, o = on(e,n?min(3,e.len/2):max(e.len-3,e.len/2)), q = node(id), l = hypot(o[0]-q.x,o[1]-q.z)||1; return [(o[0]-q.x)/l,(o[1]-q.z)/l]; };
const angleOf = (u,v) => Math.acos(clamp(u[0]*v[0]+u[1]*v[1],-1,1));
const FLAT = 1.3;                         // roads closer in height than this meet, the others pass over each other or are too close
const SHARP = .42;                        // smallest angle between two arms of a junction

// The surface of a junction. Every arm stops short of the middle (back) by as much as the rounded corners need; traffic waits there and the picture is cut there
// list: the arms by angle, each {e,d: direction,back,hw,side}, with left and right where another road comes close on that side. Foot paths end at the pavement of the road they reach
function joint(id){
  let J = D.joints.get(id); if(J) return J; const all = arms(id).map(k => { const e = edge(k), R = ROADS[e.k], d = leaves(e,id); return {e:k,d,ang:atan2(d[1],d[0]),hw:R.hw,side:R.side,car:!!R.lanes,k:e.k,len:e.len,back:0}; });
  const cars = all.filter(a => a.car), list = (cars.length?cars:all).sort((a,b) => a.ang-b.ang), n = list.length; J = {list,paths:cars.length?all.filter(a => !a.car):[],wide:max(...list.map(a => a.hw)),smooth:false};
  if(n>1) for(let i=0;i<n;i++){ const a = list[i], b = list[(i+1)%n], th = ((b.ang-a.ang)%(2*PI)+2*PI)%(2*PI)||2*PI; if(th<PI-.09){ const r = a.car?.6+.42*(a.hw+b.hw):.4, f = min(r/Math.tan(th/2),6), q = sin(th), c = cos(th); const x = (b.hw+a.hw*c)/q+f, y = (a.hw+b.hw*c)/q+f; a.back = max(a.back,x); b.back = max(b.back,y); a.left = x; b.right = y; } }
  if(n===2&&max(list[0].back,list[1].back)<.01){ if(list[0].hw===list[1].hw) J.smooth = true; else for(const a of list) a.back = 2.5; }   // a wide road narrows over a few units if(n===1&&list[0].car) list[0].back = Math.sqrt(max(0,bulb(list[0])**2-list[0].hw**2));
  for(const a of list) a.back = min(a.back+(J.smooth||n<2?0:.15),a.len*.42); for(const a of J.paths) a.back = min(J.wide+.55,a.len*.42); D.joints.set(id,J); return J;
}
const bulb = a => max(a.hw,isBig(a.k)?a.hw:2.5);   // a dead end is wide enough to turn
// Room a corner takes on side q of a road, counted from the junction
const cornerOf = (e,id,q) => { const J = joint(id), a = J.list.find(a => a.e===e.id); return !a?0:J.list.length<2?a.back+(bulb(a)>a.hw?1:0):((e.a===id)===(q>0)?a.left:a.right)||0; };
const backOf = (e,id) => { const J = joint(id), a = J.list.find(a => a.e===e.id)||J.paths.find(a => a.e===e.id); return a?a.back:0; };

// ── Building: the plan is what the preview shows and what is built. q: {a,b: {n}|{e,s}|{x,z}, c: control point, k: type, lift: [start,end]}
function anchor(q,lift){
  if(q.n!==undefined){ const n = node(q.n); return n&&{n:n.id,x:n.x,z:n.z,y:n.y}; }
  if(q.e!==undefined){ const e = edge(q.e); if(!e) return null; const s = clamp(q.s,0,e.len), o = on(e,s); return e.lock?null:s<5?anchor({n:e.a}):s>e.len-5?anchor({n:e.b}):{e:e.id,s,x:o[0],z:o[1],y:o[4]}; }
  return {x:q.x,z:q.z,y:(lift<-1.2?height(q.x,q.z):max(height(q.x,q.z),-.2))+lift,free:true};
}
function planRoad(q){
  const R = ROADS[q.k], lift = q.lift||[0,0], A = anchor(q.a,lift[0]), B = anchor(q.b,lift[1]); if(!R||!A||!B) return no("gone"); if(q.even&&B.free) B.y = A.y;
  const c = q.c||null, line = bez([A.x,A.z],c,[B.x,B.z]), P = line.p, bad = (err,x=P[P.length>>1][0],z=P[P.length>>1][1],more) => no(err,{at:[x,z],line,...more}); if(line.len<6) return bad("short");
  for(const [x,z] of P) if(!inside(x,z,3)) return bad("edge",x,z); if(tightest(line)<R.r) return bad("bend");
  const mixed = E => E.n!==undefined?arms(E.n).length&&railNode(E.n)!==!!R.rail:E.e!==undefined&&isRail(edge(E.e))!==!!R.rail; if(mixed(A)||mixed(B)) return bad("mixed"); const onPlat = (id,u) => railStops().some(t => t.rail.e===id&&abs(t.rail.s-u)<PLAT/2+3); for(const E of [A,B]) if(R.rail&&E.e!==undefined&&onPlat(E.e,E.s)) return bad("platform",E.x,E.z);
  for(const E of [A,B]) if(E.free&&isWet(E.x,E.z)&&!buriedAt(E.x,E.z,E.y)) return bad("water",E.x,E.z);
  const pr = profile(line,A.y,B.y,q.k,lift,q.even); if(pr.grade>R.grade+.002) return bad("steep",undefined,undefined,{grade:pr.grade}); if(pr.soak) return bad("soak");
  const yAt = s => valueAt(pr.h,s/line.len), tAt = s => { const n = line.L.length-1, u = clamp(s/line.len,0,1)*n, i = min(n-1,floor(u)); return lerp(line.t[i],line.t[i+1],u-i); };
  // Roads in the way: a junction at the same height, enough room below or above, or no
  const near = new Set(); for(let i=0;i<P.length;i+=3) for(const id of D.roads.near(P[i][0],P[i][1],9)) near.add(id); const own = (E,e) => E.e===e.id||E.n!==undefined&&(e.a===E.n||e.b===E.n), cuts = [], cross = [], seen = new Set();
  const cutNode = (n,s) => { if(seen.has(n.id)) return; seen.add(n.id); cuts.push({n:n.id,x:n.x,z:n.z,y:n.y,s}); };
  for(const E of [A,B]) if(E.n) seen.add(E.n);
  for(const id of near) for(const k of [edge(id).a,edge(id).b]){ if(seen.has(k)||isRail(edge(id))!==!!R.rail) continue; const n = node(k); let d = 1e9, s = 0; for(let i=0;i<P.length;i++){ const v = hypot(P[i][0]-n.x,P[i][1]-n.z); if(v<d){ d = v; s = line.L[i]; } } if(d<3&&abs(yAt(s)-n.y)<FLAT){ if(s<6||s>line.len-6) return bad("close",n.x,n.z); cutNode(n,s); } }
  for(const id of near){ const e = edge(id); for(const h of meetings(line,e)){
    if(own(A,e)&&h.s<4||own(B,e)&&h.s>line.len-4) continue; const dy = abs(yAt(h.s)-h.y); if(dy>=CLEAR) continue; if(isRail(e)!==!!R.rail){ if(dy>FLAT) return bad("clear",h.x,h.z,{need:CLEAR}); if(h.sin<.64) return bad("crossangle",h.x,h.z); const w = R.rail?e:null, u = R.rail?h.u:h.s, len = w?w.len:line.len; if(w&&w.lock) return bad("lock",h.x,h.z); if(u<(w?backOf(w,w.a):2)+6||u>len-(w?backOf(w,w.b):2)-6) return bad("crossnear",h.x,h.z); if(!R.rail&&onPlat(id,h.u)) return bad("platform",h.x,h.z); if(!R.rail&&(h.u<4||h.u>e.len-4)&&arms(h.u<4?e.a:e.b).length>2) return bad("crossnear",h.x,h.z); cross.push({x:h.x,z:h.z,y:h.y,s:h.s,sin:h.sin}); continue; } if(dy>FLAT) return bad("clear",h.x,h.z,{need:CLEAR}); if(e.lock) return bad("lock",h.x,h.z);
    const end = h.u<5?node(e.a):h.u>e.len-5?node(e.b):null; if(end){ if(seen.has(end.id)) continue; if(lineD(end.x,end.z,P)<3.4){ if(h.s<6||h.s>line.len-6) return bad("close",h.x,h.z); cutNode(end,h.s); continue; } return bad("close",h.x,h.z); }
    if(h.sin<sin(SHARP)) return bad("angle",h.x,h.z); if(h.s<6||h.s>line.len-6) return bad("close",h.x,h.z); if(cuts.some(o => o.e===id&&abs(o.u-h.u)<6)) return bad("angle",h.x,h.z); cuts.push({e:id,u:h.u,x:h.x,z:h.z,y:h.y,s:h.s}); } }
  cuts.sort((a,b) => a.s-b.s); for(let i=1;i<cuts.length;i++) if(cuts[i].s-cuts[i-1].s<6) return bad("close",cuts[i].x,cuts[i].z);
  // The pieces between them, each with its own part of the curve
  const stops = [{...A,s:0},...cuts,{...B,s:line.len}]; if(A.e!==undefined) stops[0].u = A.s; if(B.e!==undefined) stops.at(-1).u = B.s; const pieces = [];
  for(let i=1;i<stops.length;i++){ const a = stops[i-1], b = stops[i], g = part([A.x,A.z],c,[B.x,B.z],tAt(a.s),tAt(b.s)), l = bez([a.x,a.z],g.c,[b.x,b.z]), f = profile(l,a.y,b.y,q.k,[lerp(lift[0],lift[1],a.s/line.len),lerp(lift[0],lift[1],b.s/line.len)],q.even); if(f.soak) return bad("soak",a.x,a.z); for(const v of cross) if(v.s>=a.s&&v.s<=b.s){ const m = f.h.length-1, at = (v.s-a.s)/(b.s-a.s), dy = v.y-valueAt(f.h,at); f.h = f.h.map((y,i) => i&&i<m?r2(y+dy*(1-smooth(2.6,R.rail?22:13,abs(i/m-at)*l.len))):y); const off = v.y-valueAt(f.h,at); if(abs(off)>.25) return bad("crossnear",v.x,v.z); for(let i=1;i<=m;i++) f.grade = max(f.grade,abs(f.h[i]-f.h[i-1])/(l.len/m)); } if(f.grade>R.grade+(R.rail?.012:.02)) return bad("steep",a.x,a.z,{grade:f.grade}); pieces.push({a:i-1,b:i,c:g.c,h:f.h,l,f}); }
  const dirs = pieces.map(p => { const n = p.l.p.length-1, j = min(n,2), d = (a,b) => { const l = hypot(b[0]-a[0],b[1]-a[1])||1; return [(b[0]-a[0])/l,(b[1]-a[1])/l]; }; return [d(p.l.p[0],p.l.p[j]),d(p.l.p[n],p.l.p[n-j])]; }), clearOf = new Map();
  for(let i=0;i<stops.length;i++){ const s = stops[i], out = []; if(s.n!==undefined) for(const id of arms(s.n)) out.push([id,leaves(edge(id),s.n)]); else if(s.e!==undefined){ const o = on(edge(s.e),s.u); out.push([s.e,[o[2],o[3]]],[s.e,[-o[2],-o[3]]]); } if(out.length+(i?1:0)+(i<pieces.length?1:0)>6) return bad("arms",s.x,s.z);
    for(const d of [i&&dirs[i-1][1],i<pieces.length&&dirs[i][0]].filter(Boolean)) { let flat = 0; for(const [id,v] of out){ const a = angleOf(d,v); if(!R.rail&&a<SHARP) return bad("angle",s.x,s.z); flat = max(flat,a); clearOf.set(i+":"+id,min(clearOf.get(i+":"+id)??9,a)); } if(R.rail&&out.length&&flat<PI-.3) return bad("railbend",s.x,s.z); } }
  // Side by side with another road at the same height there has to be room for both pavements
  for(const p of pieces) for(let i=1;i<p.l.p.length-1;i++){ const [x,z] = p.l.p[i], y = valueAt(p.h,p.l.L[i]/p.l.len); for(const id of D.roads.near(x,z,1)){ const e = edge(id), w = e.hw+R.hw+.5, n = nearest(e,x,z); if(n.d>=w||abs(on(e,n.s)[4]-y)>=CLEAR-.2||cross.some(v => hypot(x-v.x,z-v.z)<w/v.sin+3)) continue;
    const room = [[p.a,p.l.L[i]],[p.b,p.l.len-p.l.L[i]]].some(([j,s]) => { const g = clearOf.get(j+":"+id); return g!==undefined&&s<w/max(sin(min(g,PI/2)),.1)+3; }); if(!room) return bad("beside",x,z); } }
  // What has to go: empty plots without a word, buildings at a price
  const hit = [...new Set(pieces.flatMap(p => lotsUnder(p.l,R.hw+R.side+.05,i => valueAt(p.h,p.l.L[i]/p.l.len))))], homes = hit.filter(id => lot(id).b), pinned = homes.find(id => lot(id).pin); if(pinned) return bad("pinned",lot(pinned).x,lot(pinned).z);
  const cost = rint(sum(pieces,p => R.cost*(p.l.len+p.f.over*2.4+p.f.under*4)+p.f.move*3)+sum(homes,id => clearing(lot(id))));
  return {ok:true,q,line,stops,pieces,cost,len:line.len,over:pr.over,under:sum(pieces,p => p.f.under),grade:max(...pieces.map(p => p.f.grade)),joins:cuts.length,cross:cross.length,hit,homes:homes.length,people:sum(homes,id => lot(id).b.r)};
}
// Crossings of a planned line with an edge: s on the line, u on the edge
function meetings(l,e){ const o = []; for(let i=1;i<l.p.length;i++) for(let j=1;j<e.p.length;j++){ const [ax,az] = l.p[i-1], [bx,bz] = l.p[i], [cx,cz] = e.p[j-1], [dx,dz] = e.p[j]; if(max(ax,bx)<min(cx,dx)||max(cx,dx)<min(ax,bx)||max(az,bz)<min(cz,dz)||max(cz,dz)<min(az,bz)) continue; const x1 = bx-ax, z1 = bz-az, x2 = dx-cx, z2 = dz-cz, q = x1*z2-z1*x2; if(abs(q)<1e-9) continue; const t = ((cx-ax)*z2-(cz-az)*x2)/q, u = ((cx-ax)*z1-(cz-az)*x1)/q; if(t<0||t>=1||u<0||u>=1) continue;
  o.push({s:lerp(l.L[i-1],l.L[i],t),u:lerp(e.L[j-1],e.L[j],u),x:ax+x1*t,z:az+z1*t,y:lerp(e.y[j-1],e.y[j],u),sin:abs(q)/(hypot(x1,z1)*hypot(x2,z2))}); } return o; }

function buildRoad(q){
  const p = planRoad(q); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost});
  for(const id of p.hit) dropLot(id);
  // Places on roads become junctions first, the farthest along each road first, so that the others keep their number
  const ids = p.stops.map(s => s.n), at = p.stops.map((s,i) => i).filter(i => p.stops[i].e!==undefined).sort((i,j) => p.stops[j].u-p.stops[i].u); for(const i of at) ids[i] = splitEdge(p.stops[i].e,p.stops[i].u).id;
  p.stops.forEach((s,i) => ids[i] ??= addNode(s.x,s.z,s.y).id); const made = [];
  for(const w of p.pieces){ const e = {id:newId(),a:ids[w.a],b:ids[w.b],c:w.c&&w.c.map(v => rint(v*100)/100),k:q.k,h:w.h}; S.edges.set(e.id,e); shape(e); fellRoad(e); made.push(e.id); }
  relink(); pay(p.cost,"build"); return {ok:true,cost:p.cost,edges:made,nodes:ids};
}
// A junction in the middle of a road. The first half keeps its number
function splitEdge(id,s){
  const e = edge(id), o = on(e,s), n = addNode(o[0],o[1],o[4]), a = xz(node(e.a)), b = xz(node(e.b)), m = e.L.length-1, u = s/e.len*m, i = min(m-1,floor(u)), t = lerp(e.t[i],e.t[i+1],u-i), l = part(a,e.c,b,0,t), r = part(a,e.c,b,t,1), H = e.h, f = s/e.len, cut = (f0,f1) => { const k = max(1,Math.round((H.length-1)*(f1-f0))); return Array.from({length:k+1},(_,j) => valueAt(H,lerp(f0,f1,j/k))); };
  const len = e.len, e2 = {...pickEdge(e),tr:undefined,id:newId(),a:n.id,b:e.b,c:r.c,h:cut(f,1)}, to = e.b; D.arms.set(to,arms(to).filter(x => x!==id)); Object.assign(e,{b:n.id,c:l.c,h:cut(0,f)}); S.edges.set(e2.id,e2); { const n2 = node(to); if(n2.main) n2.main = n2.main.map(x => x===id?e2.id:x); if(n2.ban) n2.ban = n2.ban.map(q => q.map(x => x===id?e2.id:x)); } shape(e); shape(e2); delete e.vm; delete e.vt; delete e2.vt; carsSplit(id,s,e2.id,len); trainsSplit(id,s,e2.id,len); for(const l of S.lots.values()) if(l.e===id&&l.s>s){ l.e = e2.id; l.s -= s; } return n;
}
const pickEdge = ({id,a,b,c,k,h,tr,flip,lock,name,wr}) => ({id,a,b,c,k,h,...(wr&&{wr}),...(tr&&{tr}),...(flip&&{flip}),...(lock&&{lock}),...(name&&{name})});

function planRemove(id){ const e = edge(id); if(!e) return no("gone"); if(e.lock) return no("lock"); if(isRail(e)&&railStops().some(t => t.rail.e===id)) return no("hasstation"); const cost = rint(e.len*2); return {ok:true,cost,len:e.len}; }
function removeRoad(id){
  const p = planRemove(id); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); const e = edge(id), c = e.p[e.p.length>>1]; S.edges.delete(id); D.roads.delete(id); fresh(e); touch("r",c[0],c[1],e.len/2+12);
  for(const k of [e.a,e.b]){ const l = arms(k).filter(x => x!==id); D.arms.set(k,l); if(!l.length){ S.nodes.delete(k); D.arms.delete(k); } } for(const l of [...S.lots.values()]) if(l.e===id&&!findRoad(l)&&!l.b) dropLot(l.id); relink(); pay(p.cost,"build"); return {ok:true,cost:p.cost};
}
// Plots that lost their road may have found a new one
function relink(){ if(S.stops?.size) fixStops(); for(const l of S.lots.values()) if(!l.e||!edge(l.e)) findRoad(l); D.count++; hourly(); startTraffic(); }
const clearing = l => rint(l.w*l.d*(3+l.b.v*4));   // price of taking a building down
// The nodes that can be reached from the way in, on roads for cars
function linked(){ const from = [...S.nodes.values()].filter(n => n.ext).map(n => n.id), o = new Set(from); while(from.length) for(const id of arms(from.pop())){ const e = edge(id); if(!ROADS[e.k].lanes) continue; for(const n of [e.a,e.b]) if(!o.has(n)){ o.add(n); from.push(n); } } return o; }
