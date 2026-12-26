// ───────── People on foot ─────────
// They keep to the pavements and footpaths, cross at junctions when it is safe, and cars give way to those who have waited.
// Saved of a walker: {id,r: route of edges,i,s: place on it,q: side in the direction of walking,from,to,n,k,t,legs: the way round a junction [[x,z,x,z,arm or 0],...],j: which one,f: way done on it,w: ticks waited}
const PACE = .088, FAR = 95;
const paceOf = c => (c.bike?PACE*3.1:PACE)*(.88+.24*hash(c.id,73));
const footSide = e => ROADS[e.k].lanes?e.hw+ROADS[e.k].side*.55:e.hw*.45;
function footAt(r,s,q,o){ const e = edge(abs(r)), f = r>0; on(e,f?s:e.len-s,o); if(!f){ o[2] = -o[2]; o[3] = -o[3]; } const w = footSide(e)*q; o[0] -= o[3]*w; o[1] += o[2]*w; o[4] += ROADS[e.k].lanes?KERB_:.12; return o; }
const KERB_ = .17;
// Shortest way on foot between two plots; one-way signs do not matter
function footRoute(a,b){ const A = edge(a.e), B = edge(b.e); if(!A||!B) return null; if(A===B) return {r:[b.s>a.s?A.id:-A.id],len:abs(b.s-a.s)}; const O = new Map(), H = new Heap(), put = (n,c,v) => { const o = O.get(n); if(o&&c>=o.c) return; O.set(n,{c,v}); H.push(c,n); }; put(A.a,a.s,-A.id); put(A.b,A.len-a.s,A.id); let best = 1e9, end = null;
  while(H.n){ const c = H.top(), n = H.pop(); if(c>=best) break; if(c>O.get(n).c) continue; if(n===B.a&&c+b.s<best){ best = c+b.s; end = [n,B.id]; } if(n===B.b&&c+B.len-b.s<best){ best = c+B.len-b.s; end = [n,-B.id]; } for(const id of arms(n)){ const e = edge(id); if(e.lock||isRail(e)) continue; put(other(e,n),c+e.len*(ROADS[e.k].lanes?1:.92),e.a===n?id:-id); } }
  if(!end) return null; const r = [end[1]]; for(let n=end[0],k=0;k<300;k++){ const v = O.get(n).v; r.unshift(v); if(abs(v)===A.id) break; n = startOf(v); } return {r,len:best}; }
const plotSide = (r,l) => r>0?l.q:-l.q;       // on which hand a plot lies for somebody who walks along r
// By car or on foot: the longer the way, the more people drive
function prefersFeet(a,b,car,salt){ if(hypot(a.x-b.x,a.z-b.z)>FAR) return null; const f = footRoute(a,b); if(!f) return null; const t = f.len/PACE; return hash(a.id*3+b.id+salt,74)<1/(1+Math.exp((t-car-260)/170))?f:null; }
function setWalk(a,b,n,k,f){ const c = {id:newId(),r:f.r,i:0,s:f.r[0]>0?a.s:edge(abs(f.r[0])).len-a.s,q:plotSide(f.r[0],a),from:a.id,to:b.id,n,k,t:S.tick,w:0}; S.walks.set(c.id,c); S.move.now.foot++; }
// The way round a junction from one pavement to the next. Corner k lies between arm k and the next one by angle
function roundCorner(c){
  const r = c.r[c.i], r2 = c.r[c.i+1], id = endOf(r), J = joint(id), l = J.list, m = l.length, at = e => l.findIndex(a => a.e===e), from = footAt(r,edge(abs(r)).len-backOf(edge(abs(r)),id),c.q,[]), last_ = c.i+2===c.r.length, B = last_?placeOf(c.to):null, a = at(abs(r)), b = at(abs(r2)), P = (i,left) => { const x = l[i], e = edge(x.e), rr = e.a===id?x.e:-x.e, o = footAt(rr,x.back,(left?1:-1),[]); return [o[0],o[1]]; };
  const free_q = q => { const o = footAt(r2,backOf(edge(abs(r2)),id),q,[]); return [[from[0],from[1],o[0],o[1],0]]; }; if(a<0||b<0||m<2){ const q = last_&&B?plotSide(r2,B):c.q; return {legs:free_q(q),q}; }
  // Side "left" of an arm, seen from the junction, faces the corner after it. Somebody who arrives with the pavement on hand q stands on side left if q is -1
  const start = c.q<0?a:(a-1+m)%m, goals = [[b,1],[(b-1+m)%m,-1]].filter(g => !last_||!B||plotSide(r2,B)===g[1]); let best = null; for(const [g,q] of goals) for(const d of [1,-1]){ const cross = []; let k = start; while(k!==g&&cross.length<=m){ cross.push(d>0?(k+1)%m:k); k = (k+d+m)%m; } if(!best||cross.length<best.cross.length) best = {cross,d,q}; }
  const legs = []; let x = [from[0],from[1]]; const go = (p,arm) => { if(arm||hypot(p[0]-x[0],p[1]-x[1])>.15) legs.push([...x,...p,arm].map(v => rint(v*100)/100)); x = p; }; for(const i of best.cross){ go(P(i,best.d<0),0); go(P(i,best.d>0),l[i].e); } const o = footAt(r2,backOf(edge(abs(r2)),id),best.q,[]); go([o[0],o[1]],0); return {legs,q:best.q};
}
const WALK_ = 80;                          // at lights people start to cross only at the beginning of a phase, then those who turn have their turn
// May somebody step onto arm e of junction id now?
function clearToCross(id,e,waited){
  const I = D.inside.get(id); if(I) for(const c of I) if(abs(c.r[c.i])===e||abs(c.r[c.i+1])===e) return false; const E = edge(e), r = E.b===id?e:-e; if(control(node(id))==="light"&&waited<900&&(greenFor(id,e)||S.tick-(node(id).lit?.[1]||0)>WALK_)) return false;
  for(let l=0;l<lanesOf(E);l++){ const c = D.lanes.get(laneKey(r,l))?.[0]; if(c&&c.v>.05&&lineAt(r)-c.s<c.v*c.v*30+1&&waited<30) return false; } return true;
}
const blockedByWalkers = (id,a,b) => { const w = D.walkers.get(id); return !!w&&(w.has(a)||w.has(b)); };
function walkTick(){
  D.walkers.clear(); const mark_ = (id,e) => { let w = D.walkers.get(id); if(!w) D.walkers.set(id,w = new Set()); w.add(e); };
  for(const c of S.walks.values()){ if(c.st){ stroll(c); continue; } const v = paceOf(c); if(c.legs){ const L = c.legs[c.j], arm = L[4], id = endOf(c.r[c.i]); if(arm&&!c.f){ if(!clearToCross(id,arm,c.w)){ if(++c.w>(control(node(id))==="light"?900:45)) mark_(id,arm); continue; } } if(arm) mark_(id,arm); c.w = 0; c.f += v*(arm?1.25:1); if(c.f>=hypot(L[2]-L[0],L[3]-L[1])){ c.j++; c.f = 0; if(c.j>=c.legs.length){ c.i++; c.s = backOf(edge(abs(c.r[c.i])),id); delete c.legs; } } continue; }
    const r = c.r[c.i], e = edge(abs(r)), B = placeOf(c.to), last_ = c.i===c.r.length-1, end = last_?(r>0?B.s:e.len-B.s):e.len-backOf(e,endOf(r)); if(c.s<end){ const stop = c.s+barrier(r,c.s,.4,0,false); c.w = stop<c.s+v&&stop<end?1:0; c.s = min(end,stop,c.s+v); continue; } if(c.s>end+.2&&last_){ c.s = max(end,c.s-v); continue; }
    if(!last_){ const g = roundCorner(c); c.legs = g.legs; c.q = g.q; c.j = 0; c.f = 0; c.w = 0; if(!c.legs.length){ c.i++; c.s = backOf(edge(abs(c.r[c.i])),startOf(c.r[c.i])); delete c.legs; } continue; }
    if(c.q!==plotSide(r,B)&&!c.over){ // across the road in front of the door
      let ok = c.w>120; if(!ok){ ok = true; for(const d of [1,-1]) for(let l=0;l<lanesOf(e);l++) for(const o of D.lanes.get(laneKey(d*e.id,l))||[]){ const s = d>0?o.s:e.len-o.s, me = r>0?c.s:e.len-c.s, z = (me-s)*d; if(z>-2.4&&z<2.4+o.v*34) ok = false; } } if(!ok){ c.w++; continue; } c.over = 1; } if(c.over){ c.over += v; if(c.over<footSide(e)*2) continue; }
    if(c.bus){ S.walks.delete(c.id); joinQueue(c); continue; }
    if(c.to<0){ const o = footAt(r,c.s,c.q,[]); c.st = [r2(o[0]),r2(o[1]),B.x,B.z,2+floor(rand()*5),0]; c.way = [[c.st[0],c.st[1]]]; delete c.legs; continue; }
    S.walks.delete(c.id); if(c.quiet) continue; const now = S.move.now; now.done++; now.time.push(S.tick-c.t); event("trip",c); if(c.k==="shop"||c.k==="park") insertPlan([S.tick+rint(HOUR*(.4+hash(c.id,72))),c.to,c.from,c.n,"home"]); }
}
// After a change of the roads
function mendWalks(same){       // same: the town as it was saved, those who are crossing go on
  D.walkers = new Map(); for(const c of [...S.walks.values()]){ const B = placeOf(c.to); if(c.st&&B) continue; if(!B?.b||!B.e){ S.walks.delete(c.id); S.move.now.lost++; continue; } if(c.r.every((r,i) => i<c.i||edge(abs(r))&&(i<=c.i||startOf(r)===endOf(c.r[i-1])))&&abs(c.r.at(-1))===B.e&&(!c.legs||same&&c.legs.every(q => !q[4]||edge(q[4])))) continue; const e = edge(abs(c.r[c.i])); if(!e){ S.walks.delete(c.id); S.move.now.lost++; continue; } delete c.legs; const s = clamp(c.s,0,e.len), f = footRoute({e:e.id,s:c.r[c.i]>0?s:e.len-s},B); if(!f){ S.walks.delete(c.id); S.move.now.lost++; continue; } if(f.r[0]!==c.r[c.i]){ c.s = e.len-s; c.q = -c.q; } else c.s = s; c.r = f.r; c.i = 0; } }
function walksSplit(id,s,id2,len){ for(const c of S.walks.values()) if(c.r.some(r => abs(r)===id)) splitWay(c,id,s,id2,len); }
