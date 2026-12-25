// ───────── Waste, fire, illness, school, parks ─────────
// Vans are cars like all others: {base: the station or 0 for the region, call: what it goes to, load}. They queue in the same traffic, so a jam delays them
// S.calls: {id,k: fire or aid,lot,t: since,st: 0 waits, 1 somebody is coming, 2 somebody is there,at,base}. S.care: what has happened, for the maps and the chronicle
const CARE = {
  "recycling yard":{does:"waste",vans:5,price:5200}, "fire station":{does:"fire",vans:3,price:6400}, "Clinic":{does:"aid",vans:1,beds:600,price:4200}, "hospital":{does:"aid",vans:4,beds:4000,price:19500},
  "school with a yard":{does:"school",places:300,price:8400}, "kindergarten":{does:"school",places:70,price:2600}, "Terrace school":{does:"school",places:60}, "schoolhouse":{does:"school",places:80}, "school under a green roof":{does:"school",places:320,price:9500}, "police station":{does:"guard",reach:150,price:5200}, "library or small museum":{does:"culture",reach:140}
};
const care = l => l?.b&&CARE[l.b.k], serves = (l,k) => { const c = care(l); return c?.does===k&&up(l)&&!l.b.off&&!!l.e; }, stations = k => [...S.lots.values()].filter(l => serves(l,k));
// What a station can do: its own vans, beds or places, and what systems add (l,what,v) => v. duty: whether a station looks after a building
const CAPS = [], DUTY = []; const capOf = (l,what) => { let v = care(l)?.[what]||0; for(const f of CAPS) v = f(l,what,v); return max(v?1:0,rint(v)); }, duty = (s,l) => DUTY.every(f => f(s,l));
const LOAD = 200, filth = l => l.b.r+l.b.n*.7, PUPILS = .16, isVan = c => c.base!==undefined||c.k==="bus", siren = c => c.k==="fire"||c.k==="aid";
const freshCare = () => ({fires:0,burnt:0,calls:0,dead:0,fire:[],aid:[],waste:0,bill:0,edu:0,visits:0,wait:[],left:0});
// Time for a car from a place to where O was worked out for (reachFrom with back)
const costFrom = (O,l) => { const e = edge(l.e); if(!e) return 1e9; const f = l.s/e.len, t = edgeTime(e); return min(may(e,1)?(O.get(e.b)?.c??1e9)+t*(1-f):1e9,may(e,-1)?(O.get(e.a)?.c??1e9)+t*f:1e9); };
// Time a car needs from the nearest of these places to a plot, as the traffic is now: timesFrom(list)(plot), 1e9 where none gets to
function timesFrom(list){ const H = new Heap(), O = new Map(), push = (n,c) => { if(c>=(O.get(n)??1e9)) return; O.set(n,c); H.push(c,n); }; for(const l of list){ const e = edge(l.e), f = l.s/e.len; if(may(e,-1)) push(e.a,slow(e,-1)*f); if(may(e,1)) push(e.b,slow(e,1)*(1-f)); } while(H.n){ const c = H.top(), n = H.pop(); if(c>O.get(n)) continue; for(const id of arms(n)){ const e = edge(id), d = e.a===n?1:-1; if(ROADS[e.k].lanes&&may(e,d)) push(other(e,n),c+slow(e,d)+4); } }
  return l => { const e = l.e&&edge(l.e); if(!e) return 1e9; const f = l.s/e.len; let v = min(may(e,1)?(O.get(e.a)??1e9)+slow(e,1)*f:1e9,may(e,-1)?(O.get(e.b)??1e9)+slow(e,-1)*(1-f):1e9); for(const q of list) if(q.e===l.e){ const d = l.s>q.s?1:-1; if(may(e,d)) v = min(v,slow(e,d)*abs(l.s-q.s)/e.len); } return v; }; }
const vansOut = () => { const m = new Map(); for(const l of [S.cars.values(),S.queue]) for(const c of l) if(c.base!==undefined){ const k = c.k+c.base; m.set(k,(m.get(k)||0)+1); } for(const c of S.calls) if(c.st===2){ const k = c.k+c.base; m.set(k,(m.get(k)||0)+1); } return m; };
function sendVan(k,from,to,base,more){ const A = from?lot(from):0, B = to?lot(to):0; if(from&&!A?.b||to&&!B?.b) return false; const r = route(A,B,S.tick%997); if(!r?.length) return false; S.queue.unshift({id:newId(),r,i:0,s:0,v:0,l:0,u:-1,go:0,out:0,from,to,n:1,k,t:S.tick,at:S.tick,w:0,p:A?PULL:0,base,...more}); return true; }
// The nearest station with a van at home; the region helps from outside with one
function nearestFree(k,l,out){ const O = reachFrom(l,true); let best = null; for(const s of stations(k)){ if((out.get(k+s.id)||0)>=capOf(s,"vans")||s===l||!duty(s,l)) continue; const c = costFrom(O,s); if(c<1e9&&(!best||c<best.c)) best = {c,id:s.id}; } if((out.get(k+"0")||0)<1) for(const n of S.nodes.values()) if(n.ext){ const c = (O.get(n.id)?.c??1e9)+(best?220:60); if(c<1e9&&(!best||c<best.c)) best = {c,id:0}; } return best; }
// The building that has waited longest for its size and is not too far. Nobody else is on the way there
function nextWaste(x,z,from){ const taken = new Set([...S.cars.values(),...S.queue].filter(c => c.k==="waste").map(c => c.to)); let best = null; for(const l of S.lots.values()){ if(!up(l)||!l.e||(l.b.g||0)<filth(l)*.6+1||taken.has(l.id)||!D.link.has(edge(l.e).a)||from&&!duty(from,l)) continue; const v = l.b.g/(35+hypot(l.x-x,l.z-z)); if(!best||v>best.v) best = {v,l}; } return best?.l; }
function careTick(){
  if(free()) return; const out = vansOut(); if(S.tick%60===0){ for(const s of [...stations("waste"),null]) for(let i=s?capOf(s,"vans"):1;i--;){ if((out.get("waste"+(s?s.id:0))||0)>i) continue; const from = s||{x:S.start[0],z:S.start[1]}, l = nextWaste(from.x,from.z,s); if(!l) break; if(!sendVan("waste",s?s.id:0,l.id,s?s.id:0,{load:0})) break; } }
  const coming = new Set([...S.cars.values(),...S.queue].filter(c => c.call).map(c => c.call)); for(const c of [...S.calls]){ const l = lot(c.lot); if(!l?.b){ S.calls.splice(S.calls.indexOf(c),1); continue; } if(c.st===1&&!coming.has(c.id)) c.st = 0; if(c.st===0&&l.e&&S.tick-c.t>=(c.next||0)){ const s = nearestFree(c.k,l,out); if(s&&sendVan(c.k,s.id,l.id,s.id,{call:c.id})){ c.st = 1; c.base = s.id; out.set(c.k+s.id,(out.get(c.k+s.id)||0)+1); } else c.next = S.tick-c.t+90; }
    if(c.k==="fire"){ if(c.st<2){ l.b.fire = min(100,(l.b.fire||0)+2.6); if(l.b.fire>=100){ S.care.burnt++; S.calls.splice(S.calls.indexOf(c),1); const was = {id:l.id,k:l.b.k,era:l.b.era}; empty(l); l.b = null; if(USES[l.use].hand) dropLot(l.id); touch("l",l.x,l.z,l.w+4); D.count++; D.homes = D.shops = null; startTraffic(true); event("burnt",was); } } else if(S.tick-c.at>110*gain("fight",c)){ delete l.b.fire; leave1(c,l); } }
    else if(c.st===2&&S.tick-c.at>50) leave1(c,l); else if(c.st<2&&S.tick-c.t>2300){ S.care.dead++; event("late",c); leave_(l,1); S.calls.splice(S.calls.indexOf(c),1); } }
}
// A van is done at a place and goes home
function leave1(c,l){ S.calls.splice(S.calls.indexOf(c),1); sendVan(c.k,l.id,c.base&&lot(c.base)?.b?c.base:0,c.base,{home:1}); }
const note1 = (l,v) => { l.push(v); if(l.length>40) l.shift(); };
// A van has arrived. Answers whether it was one
function vanDone(c){
  if(!isVan(c)) return false; if(c.home||!c.to){ if(c.load) event("fetched",c); return true; } const l = lot(c.to); if(!l?.b) return true; if(c.call){ const q = S.calls.find(q => q.id===c.call); if(q){ q.st = 2; q.at = S.tick; note1(S.care[q.k],rint((S.tick-q.t)/12)); event("came",q); } else sendVan(c.k,l.id,c.base,c.base,{home:1}); return true; }
  const LOAD_1 = LOAD*gain("load",c); let load = c.load||0; for(const o of S.lots.values()) if(o.e===l.e&&up(o)&&o.b.g&&abs(o.s-l.s)<16){ const n = min(o.b.g,LOAD_1-load); o.b.g -= n; load += n; S.care.waste += n; if(!c.base) S.care.bill += n; if(o.b.g<filth(o)*2.4+4) delete o.b.bad.waste; if(load>=LOAD_1) break; } const next = load<LOAD_1*.92&&nextWaste(l.x,l.z,c.base&&lot(c.base)?.b?lot(c.base):null); if(next&&sendVan("waste",l.id,next.id,c.base,{load})) return true; sendVan("waste",l.id,c.base&&lot(c.base)?.b?c.base:0,c.base,{home:1,load}); return true;
}
// Once an hour: waste grows. Once a day: fires, illness, school places
function careHour(){ if(free()) return; for(const l of S.lots.values()) if(up(l)){ const f = filth(l); l.b.g = min(400,(S.grace>S.tick?min(l.b.g||0,f*.8):l.b.g||0)+f/40); trouble(l,"waste",l.b.g>f*2.8+6); if(l.b.r&&l.b.bad.waste&&S.tick-l.b.bad.waste>DAY*1.5&&rand()<.1) leave_(l,1); } }
function careDay(){
  schools(); if(free()) return; const pop = D.sum.pop, beds = sum(stations("aid"),l => capOf(l,"beds")), sick = pop?1+.9*clamp(1-beds/pop,0,1):1; if(S.opts.calm||pop<220) return; const at = () => rint(rand()*DAY*.8);
  for(const l of S.lots.values()){ if(!up(l)||USES[l.use].of==="green") continue; if(rand()<(USES[l.use].of==="work"?.0045:.0016)*(USES[l.use].hand?.4:1)&&!S.calls.some(c => c.lot===l.id)) S.soon.push([S.tick+at(),"fire",l.id]); if(l.b.r&&rand()<l.b.r*.0013*sick*(1+(l.b.bad.waste?.5:0)+airAt(l.x,l.z)*.8)*gain("ill",l)) S.soon.push([S.tick+at(),"aid",l.id]); }
}
function callsDue(){ if(!S.soon.length) return; S.soon = S.soon.filter(([t,k,id]) => { if(t>S.tick) return true; const l = lot(id); if(up(l||{})&&!S.calls.some(c => c.lot===id&&c.k===k)){ S.calls.push({id:newId(),k,lot:id,t:S.tick,st:0,at:0,base:0}); k==="fire"?S.care.fires++:S.care.calls++; } return false; }); }
// Every home looks for the nearest school with places left, by the way on foot
function schools(){
  const L = stations("school").map(l => ({l,left:capOf(l,"places"),O:null})), homes = [...S.lots.values()].filter(l => up(l)&&l.b.r&&isHome(l)); let want = 0, got = 0; for(const l of homes) delete l.b.sc; const P = []; for(const s of L){ s.O = farFrom([{l:s.l}]); for(const h of homes){ const e = edge(h.e); if(!e) continue; P.push([min((s.O.get(e.a)??1e9)+h.s,(s.O.get(e.b)??1e9)+e.len-h.s),h,s]); } } P.sort((a,b) => a[0]-b[0]||a[1].id-b[1].id); for(const [d,h,s] of P){ if(h.b.sc||d>420||!duty(s.l,h)) continue; const n = max(1,rint(h.b.r*PUPILS)); if(s.left<n) continue; s.left -= n; h.b.sc = s.l.id; got += n; } for(const h of homes) want += max(1,rint(h.b.r*PUPILS)); D.pupils = {want,got}; S.care.edu = clamp(S.care.edu+(want?(got/want*100*gain("edu")-S.care.edu)*.045:0),0,100);
}
// ── Grounds people walk to: the gate is where the nearest street passes
const PLEASANT = {lawn:1,plaza:1,meadow:.7,sand:1.2,gravel:.5};
function spotsNow(){ const key = [D.ver,D.count,S.areas.size,S.things.size].join(); if(D.spotsAt===key) return D.spots; D.spotsAt = key; D.spots = new Map(); for(const a of S.areas.values()){ if(!PLEASANT[a.k]||areaOf(a.p)<30) continue; let best = null; for(const [x,z] of a.p) for(const id of D.roads.near(x,z,9)){ const e = edge(id); if(e.lock) continue; const n = nearest(e,x,z); if(n.d>=9+e.hw||best&&n.d>=best.d) continue; const s = clamp(n.s,.5,e.len-.5), o = on(e,s), q = (x-o[0])*-o[3]+(z-o[1])*o[2]>0?1:-1, f = footAt(id,s,q,[]); if(openTo(f[0],f[1],x,z)) best = {d:n.d,e:id,s,x,z}; } if(!best) continue; const o = on(edge(best.e),best.s), q = (best.x-o[0])*-o[3]+(best.z-o[1])*o[2]>0?1:-1, near = [...D.things.near(...middle(a.p).slice(0,2),middle(a.p)[2])].length; D.spots.set(a.id,{id:-a.id,area:a.id,e:best.e,s:best.s,q,x:best.x,z:best.z,b:{},want:PLEASANT[a.k]*gain("green")*(1+Math.sqrt(areaOf(a.p))*.12+min(near,12)*.12)}); } return D.spots; }
const placeOf = id => id<0?S.stops.has(-id)?stopPlace(-id):spotsNow().get(-id):lot(id), arms_ = l => l.use==="office"||l.use==="shops"?8:3;   // looking for a place to park
const openTo = (x,z,X,Z) => { const n = max(1,ceil(hypot(X-x,Z-z)/.6)); for(let i=0;i<=n;i++){ const a = lerp(x,X,i/n), b = lerp(z,Z,i/n); for(const id of D.things.near(a,b,2)){ const t = S.things.get(id); if(hypot(t.x-a,t.z-b)<THINGS[t.k].rad*.8+.12) return false; } for(const id of D.lots.near(a,b,.5)){ const l = lot(id); if(!l.b||l.use==="green") continue; const c = cos(l.rot), s = sin(l.rot), u = a-l.x, v = b-l.z; if(abs(c*u-s*v)<l.w/2&&abs(s*u+c*v)<l.d/2) return false; } } return true; };
function nextStep(c){ const a = S.areas.get(-c.to); if(!a) return null; const [x,z,R] = middle(a.p); for(let i=0;i<14;i++){ const X = x+(rand()*2-1)*R, Z = z+(rand()*2-1)*R; if(within(X,Z,a.p)&&!isWet(X,Z)&&openTo(c.st[0],c.st[1],X,Z)) return [r2(X),r2(Z)]; } return null; }
// c.st: a walk inside: [x,z,X,Z,legs left,ticks to stand], c.way: the places passed, from the pavement on. The way back is the way in
function stroll(c){
  const T = c.st, v = paceOf(c)*.7, g = placeOf(c.to); if(T[5]>0){ T[5]--; return; } const d = hypot(T[2]-T[0],T[3]-T[1]); if(d>v){ T[0] += (T[2]-T[0])/d*v; T[1] += (T[3]-T[1])/d*v; return; }
  if(g&&T[4]>0){ if(c.way.length<14) c.way.push([T[2],T[3]]); T[4]--; T[5] = rint(30+rand()*170); const p = nextStep(c); if(p){ T[2] = p[0]; T[3] = p[1]; } else T[4] = 0; return; }
  const p = c.way.pop(); if(p&&openTo(T[2],T[3],...p)){ T[2] = p[0]; T[3] = p[1]; T[4] = 0; return; }
  S.walks.delete(c.id); S.move.now.done++; S.care.visits += c.n; event("trip",c); const H = lot(c.from); if(g&&H?.b){ const f = footRoute(g,H); if(f) setWalk(g,H,c.n,"home",f); }
}
const EVENTS = []; const event = (k,l) => { for(const f of EVENTS) f(k,l); };
