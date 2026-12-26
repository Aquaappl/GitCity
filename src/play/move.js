// ───────── Traffic ─────────
// Every car on the screen is one that counts: it carries up to three people from a real building to a real one, keeps its distance, waits at the line and queues where the road is full. Nothing is drawn that is not here.
// Saved of a car: {id,r: route of edges, minus against their direction,i: where on it,s: way done on this edge,v: speed,l: lane,u: way done in the junction or -1,go: may enter the next junction,out: lane it will leave on,
//  from,to: plots (0: beyond the map),n: people,k: errand,t: tick it set out,at: tick it came onto this edge,w: ticks it stood,p: pulling out (>0) or in (<0)}
const GAP = .75, PULL = 14;                              // room between cars, ticks to leave or enter a plot
// People one car or group on the screen stands for: more in a larger town, so that streets of true size are not asked to carry every single person
const crowd = () => clamp(rint(3+D.sum.pop/450),3,16);
const LONG = {goods:3.2,bus:3.6,tram:6.4,waste:2.7,fire:2.8,aid:2}, long = c => c.tram?LONG.tram:LONG[c.k]||1.75;
const laneSide = (k,n) => ROADS[k].at?ROADS[k].at[n]:k==="avenue"?[.85,2.28][n]:k==="oneway"?[-.76,.76][n]:k==="lane"?.6:.74;
const lanesOf = e => ROADS[e.k].lanes, laneKey = (r,l) => r*4+l;
const endOf = r => { const e = edge(abs(r)); return r>0?e.b:e.a; }, startOf = r => { const e = edge(abs(r)); return r>0?e.a:e.b; };
const crowded = id => { const J = joint(id); return J.list.length>2; };
const lineAt = r => { const e = edge(abs(r)), n = endOf(r); return e.len-backOf(e,n)-(crowded(n)?1.95:.1); };  // where cars wait
// D.slowed: factors of the speed on single roads that systems set, by road, SLOW.now() works them out in a town just opened: a surface full of holes, an accident, a site
const SLOW = {now:() => new Map()}, SLOWERS = [], slowBy = (M,id,f) => M.set(id,(M.get(id)||1)*f);     // SLOWERS: systems that slow roads as well, (map of factors by road)
 const topSpeed = e => { const q = (D.slowed ||= SLOW.now()).get(e.id); return q?freeSpeed(e)*q:freeSpeed(e); }, freeSpeed = e => { if(e.vm===undefined){ let r = 1e9; if(e.c) r = tightest({p:e.p}); e.vm = min(ROADS[e.k].v,Math.sqrt(r*.026)); } return e.vm; };

// Place and direction on lane l of a route piece, s from its start
function laneAt(r,l,s,o){ const e = edge(abs(r)), f = r>0; on(e,f?s:e.len-s,o); if(!f){ o[2] = -o[2]; o[3] = -o[3]; } const q = laneSide(e.k,l)*S.side; o[0] -= o[3]*q; o[1] += o[2]*q; return o; }
// The way through a junction from one lane to another
function turnOf(r,l,r2,l2){
  const key = r+","+l+","+r2+","+l2; let t = D.turns.get(key); if(t) return t; const e = edge(abs(r)), n = endOf(r), a = laneAt(r,l,e.len-backOf(e,n),[]), b = laneAt(r2,l2,backOf(edge(abs(r2)),n),[]), back = r===-r2, d = hypot(b[0]-a[0],b[1]-a[1]), k = back?max(1.6,(joint(n).list.length<2?bulb(joint(n).list[0]):1.6)*1.25):d*.39, P = [];
  for(let i=0;i<=8;i++){ const t = i/8, u = 1-t, f = [u*u*u,3*u*u*t,3*u*t*t,t*t*t]; P.push([0,1].map(j => f[0]*a[j]+f[1]*(a[j]+a[j+2]*k)+f[2]*(b[j]-b[j+2]*k)+f[3]*b[j])); } const L = [0]; for(let i=1;i<9;i++) L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const bend = angleOf([a[2],a[3]],[b[2],b[3]]); t = {key,n,p:P,L,len:max(L[8],.02),y0:a[4],y1:b[4],bend,v:bend<.35?1:bend<1.9?.4:.24,side:sign_((a[2]*b[3]-a[3]*b[2])*S.side),back}; D.turns.set(key,t); return t;   // side: 1 towards the kerb, -1 across the other lanes
}
const sign_ = v => v>.15?1:v<-.15?-1:0;
// Whether two ways through a junction come too close, and how far along the first one that lasts
function meet(a,b){ const k = a.key+"|"+b.key; let m = D.meets.get(k); if(m!==undefined) return m; m = -1; for(let i=0;i<=8;i++) for(let j=0;j<=8;j++) if(hypot(a.p[i][0]-b.p[j][0],a.p[i][1]-b.p[j][1])<1.25){ m = max(m,a.L[i]); break; } D.meets.set(k,m); return m; }

// ── Lights: roads on the same line go together
const LIGHT = 300, AMBER = 20;
// Four households in ten have no car of their own. They take a bus where one goes; without one they ride along with somebody, as before
const ownsCar = l => hash(l.id,81)>.4;
const target_ = c => c.k==="bus"?c.stop?stopPlace(c.stop):c.dep?lot(c.dep):0:c.to?lot(c.to):0;
const control = n => n.ctl||(joint(n.id).list.length>2&&joint(n.id).list.some(a => isBig(a.k))?"light":"yield");
function phases(id){ let p = D.phase.get(id); if(p) return p; const g = []; for(const a of joint(id).list){ const q = g.find(l => l.some(b => { const d = angleOf(a.d,b.d); return d>PI-.75; })&&l.length<2); q?q.push(a):g.push([a]); } p = new Map(); g.forEach((l,i) => l.forEach(a => p.set(a.e,i))); p.n = g.length; D.phase.set(id,p); return p; }
// The lights see who is waiting: a direction without cars is passed over, a busy one gets more time. Saved at the node: lit [phase, tick it turned]
const greenFor = (id,e) => { const [i,t] = node(id).lit||[0,0]; return phases(id).get(e)===i%phases(id).n&&S.tick-t>=AMBER; };
const comes = (id,e,far) => { const r = e*(edge(e).b===id?1:-1), z = lineAt(r)-far; for(let l=0;l<lanesOf(edge(e));l++) if((D.lanes.get(laneKey(r,l))||[]).some(c => c.s>z&&!c.go&&!c.p&&c.i+1<c.r.length)) return true; return false; };
function changeLights(){ for(const id of D.lights ||= [...S.nodes.keys()].filter(id => joint(id).list.length>2&&control(node(id))==="light")){ const n = node(id), p = phases(id), L = n.lit ||= [0,S.tick], on_ = S.tick-L[1]-AMBER; if(p.n<2||on_<45) continue; const wants_ = i => { for(const [e,k] of p) if(k===i&&comes(id,e,i===L[0]?8:14)) return true; return false; }, max_ = n.green||LIGHT; if(on_<max_&&wants_(L[0])) continue; for(let k=1;k<p.n;k++){ const i = (L[0]+k)%p.n; if(wants_(i)){ n.lit = [i,S.tick]; break; } } } }

// ── Finding a way
// A road without room for one more car right now: worth a way round
const full = r => { const e = edge(abs(r)); for(let l=0;l<lanesOf(e);l++) if(roomOn(r,l)>=4) return false; return true; };
const slow = (e,d) => { const t = e.tr?.t?.[d>0?0:1]; return max(e.len/topSpeed(e),t||0); };
const wayKind = c => c.tram?"tram":c.k==="goods";       // goods: true keeps away from quiet streets, "tram" needs tracks and may turn back at any crossing
// Turns that are not allowed: node.ban, a list of [road one comes from,road one may not take]. Where there are any, the way depends on the road one came by
const bansNow = () => D.bans ||= new Map([...S.nodes.values()].filter(n => n.ban?.length).map(n => [n.id,n.ban])), barred = (n,v,w) => { const l = v&&bansNow().get(n); if(!l) return false; for(const q of l) if(q[0]===abs(v)&&q[1]===abs(w)) return true; return false; };
function route(a,b,salt=0,goods=false){                 // from plot a to plot b, 0 is the way out of the map. Answers signed edges, or null
  const ext = D.ext, goal = b?edge(b.e):null, from = a?edge(a.e):null, O = new Map(), H = new Heap(), bans = bansNow(); const tram = goods==="tram"; if(a&&!from||b&&!goal||tram&&(!a||!b||!ROADS[from.k].tram||!ROADS[goal.k].tram)) return null; const push = (n,c,v,p) => { const k = bans.has(n)?n+":"+v:n, o = O.get(k); if(o&&c>=o.c) return; O.set(k,{c,v,n,p}); H.push(c,k); };
  if(from&&from===goal){ const d = b.s>a.s?1:-1; if(may(from,d)&&abs(b.s-a.s)>1&&(a.dir||d)===d&&(b.dir||d)===d) return [d*from.id]; }
  if(from){ const f = a.s/from.len; if(may(from,-1)&&a.dir!==1) push(from.a,slow(from,-1)*f,-from.id); if(may(from,1)&&a.dir!==-1) push(from.b,slow(from,1)*(1-f),from.id); } else for(const n of ext) push(n,0,0);
  let end = null, best = 1e9; const tail = goal&&{a:may(goal,1)&&b.dir!==-1?slow(goal,1)*b.s/goal.len:1e9,b:may(goal,-1)&&b.dir!==1?slow(goal,-1)*(1-b.s/goal.len):1e9};
  while(H.n){ const c = H.top(), k = H.pop(); if(c>=best) break; const o = O.get(k), n = o.n; if(c>o.c) continue;
    if(goal){ if(n===goal.a&&tail.a<1e9&&c+tail.a<best&&!barred(n,o.v,goal.id)){ best = c+tail.a; end = [k,goal.id]; } if(n===goal.b&&tail.b<1e9&&c+tail.b<best&&!barred(n,o.v,goal.id)){ best = c+tail.b; end = [k,-goal.id]; } } else if(D.ext.includes(n)&&o.v){ best = c; end = [k,0]; break; }
    const Q = goods===true?quietRoads():null, deg = arms(n).length, J = deg>2?8+(control(node(n))==="light"?22:0):0; for(const id of arms(n)){ const e = edge(id); if(!ROADS[e.k].lanes||tram&&!ROADS[e.k].tram) continue; const d = e.a===n?1:-1; if(!may(e,d)||d*id===-o.v&&deg>1&&!tram||barred(n,o.v,id)) continue; push(other(e,n),c+slow(e,d)*(1+.16*hash(id*7+salt,51))+J+(full(d*id)?260:0)+(Q?.has(id)?500:0)+(ROADS[e.k].foot&&e!==goal?700:0),d*id,k); } }
  if(!end) return null; const r = end[1]?[end[1]]:[]; for(let k=end[0];;){ const o = O.get(k); if(!o.v) break; r.unshift(o.v); if(o.p===undefined||r.length>400) return r.length>400?null:r; k = o.p; } return r;
}

// ── The day's journeys. Drawn up at three in the morning; [tick, from, to, people, errand]
const SHIFT = {works:[5.4,2.6,14.8],depot:[4.8,2.8,13.8],office:[6.9,2.8,16.2],shops:[8,2.4,17.6],mixed:[8.2,2.4,17.8],civic:[6.4,2.8,15.4],mark:[8.4,2.4,17.4]};
// Journeys that systems add: (home or other plot,add(hour,from,to,people,errand),some,day,people in a car)
const TRIPS = [];
function planDay(){
  const PER_CAR = crowd(), base = S.tick-S.tick%DAY, P = [], add = (h,...x) => P.push([rint(base+h*HOUR),...x]), day = floor(S.tick/DAY), some = (v,i,k) => floor(v)+(hash(i*31+day*7,k)<v%1?1:0); for(const l of S.lots.values()){ if(!up(l)) continue; const b = l.b;
    if(b.r){ for(const [w,n] of b.to){ const T = SHIFT[w?lot(w).use:"works"]||SHIFT.works; for(let i=0,k=some(n/PER_CAR,l.id+w*13,61);i<k;i++){ const h = hash(l.id*17+w*3+i,62), g = hash(l.id*17+w*3+i,63), q = min(PER_CAR,n); add(T[0]+T[1]*h-(w?0:.6),l.id,w,q,"work"); add(T[2]+3*g,w,l.id,q,"home"); } }
      for(let i=0,k=some(b.r*.085,l.id,64);i<k;i++) add(9.5+9*hash(l.id*5+i+day,65),l.id,-1,min(b.r,2),"shop"); }
    if(b.sc&&b.r) for(let i=0,k=min(4,some(b.r*PUPILS/PER_CAR,l.id,75));i<k;i++){ const h = hash(l.id*7+i,76); const n = max(1,min(PER_CAR,rint(b.r*PUPILS))); add(6.8+1.9*h,l.id,b.sc,n,"school"); add(13.6+2.6*h,b.sc,l.id,n,"home"); }
    for(const f of TRIPS) f(l,add,some,day,PER_CAR);
    if(b.r) for(let i=0,k=some(b.r*(weekend_(day)?.09:.05),l.id,77);i<k;i++) add(9+8*hash(l.id*3+i+day,78),l.id,-2,min(b.r,1+floor(hash(l.id+i,79)*2)),"park");
    if(b.n&&(l.use==="works"||l.use==="depot")) for(let i=0,k=some((b.n*.03+(l.use==="depot"?.6:0))*3/PER_CAR,l.id,66);i<k;i++){ const h = 5+14*hash(l.id+i*3+day,67); add(h,l.id,0,1,"goods"); add(h+2+3*hash(l.id+i,68),0,l.id,1,"goods"); }
    if(b.n&&jobs(l)&&USES[l.use].of==="shop"&&hash(l.id+day,69)<1.05/PER_CAR) add(4+4*hash(l.id+day,70),0,l.id,1,"goods"); }
  // Visitors come where trains of the region stop, for the shops and the sights
  if(regionServed()&&!S.x?.guests){ const l = [...S.lots.values()].filter(l => up(l)&&l.e&&(USES[l.use]?.of==="shop"||l.use==="mixed"||l.use==="mark")); for(const w of l) for(let i=0,k=some((w.use==="mark"?9:w.b.n*.22)/PER_CAR,w.id,88);i<k;i++){ const h = 8.5+7*hash(w.id*7+i+day,89), n = 1+floor(hash(w.id+i,90)*3); add(h,0,w.id,n,"visit"); add(h+2+2*hash(w.id+i,91),w.id,0,n,"home"); } }
  S.plan = P.concat(S.plan.filter(p => p[4]==="goods"&&p[3]>8)).filter(p => p[0]>S.tick).sort((a,b) => a[0]-b[0]||a[1]-b[1]||a[2]-b[2]); S.move = {last:S.move?.now||null,now:fresh_()};
}
const weekend_ = day => day%4===0;            // a day on the screen stands for a month: every fourth one is quiet
const fresh_ = () => ({made:0,done:0,lost:0,none:0,foot:0,time:[],stood:0,ran:0});
// Plots by what they are for. The list does not ask whether a house stands yet: byWay() does, at the moment of choosing
const plotsFor = (k,f) => { const key = D.count+"."+S.lots.size; if(D[k+"Key"]!==key||!D[k]){ D[k+"Key"] = key; D[k] = [...S.lots.values()].filter(f); } return D[k]; };
const byWay = (a,l) => { let best = null; for(const w of l){ if(w.use&&!(up(w)&&(w.e||w.use!=="green"&&w.use!=="mark"))) continue; const v = hypot(w.x-a.x,w.z-a.z)*(.6+.8*rand()); if(!best||v<best.v) best = {v,w}; } return best?.w; };
const waiting = [];                         // cars that found no gap yet are in S.queue
function setOut([,a,b,n,k]){
  const A = a?lot(a):0; let B = b>0?lot(b):0; if(a&&!A?.b||b>0&&!B?.b) return void event("none",{from:a,to:b,k,n}); if(b===-1){ B = byWay(A,plotsFor("shops",l => USES[l.use]?.of==="shop"||l.use==="mixed")); if(!B||B===A) return void event("none",{from:a,k,n}); }
  if(b===-2){ B = byWay(A,[...[...spotsNow().values()].filter(p => hypot(p.x-A.x,p.z-A.z)<FAR*1.3),...plotsFor("greens",l => l.use==="green"||l.use==="mark")]); if(!B||hypot(B.x-A.x,B.z-A.z)>FAR*1.6) return void event("none",{from:a,k,n}); if(B.id<0){ const f = footRoute(A,B); return f?setWalk(A,B,n,k,f):0; } }
  // To and from the world outside: who takes the train in the morning also comes back by it
  if(k!=="goods"&&(!A||!B)&&S.lines.size){ const X = A||B, bus = byBus(A,B); if(bus){ const r = route(A,B,0), t = r?.length?sum(r,q => slow(edge(abs(q)),q))+620:1e6, w = isHome(X)&&!ownsCar(X)?500:0; if(hash(X.id,87)<1/(1+Math.exp((bus.c-t-w)/170))&&setBus(A,B,n,k,bus)) return; } }
  if(k!=="goods"&&PARK.ride?.(A,B,n,k)) return; let r = route(A,B,S.tick%997,k==="goods"); const extra = k!=="goods"&&PARK.cost?PARK.cost(B||A):0; if(A&&B&&k!=="goods"){ const f = prefersFeet(A,B,r?extra+sum(r,q => slow(edge(abs(q)),q)):1e6,n); const by_ = r?extra+sum(r,q => slow(edge(abs(q)),q)):1e6; if(f) return setWalk(A,B,n,k,f); for(const w of WHEELS) if(w.soon&&w.go(A,B,n,k,by_)) return; const bus = byBus(A,B); if(bus){ const t = r?.length?sum(r,q => slow(edge(abs(q)),q))+190+arms_(B)*14+extra:1e6, walk = hypot(A.x-B.x,A.z-B.z)*1.25/PACE; if((ownsCar(isHome(A)?A:B)?walk>bus.c*1.1&&hash(A.id*3+B.id+S.tick%7,80)<1/(1+Math.exp((bus.c-t-330)/190)):bus.c<walk*1.25+150&&(A.x-B.x)**2+(A.z-B.z)**2>3600)&&setBus(A,B,n,k,bus)) return; } } if(k!=="goods"&&A&&B) for(const w of WHEELS) if(!w.soon&&w.go(A,B,n,k,r?.length?sum(r,q => slow(edge(abs(q)),q)):1e6)) return; if(!r?.length){ S.move.now.none++; return void event("none",{from:a,to:B?B.id:0,k,n}); } let from = A, to = B; const more = {}; if(k!=="goods"&&PARK.spot){ const P = B&&PARK.spot(A,B,k), Q = A&&PARK.spot(null,A,"from"); if(Q&&Q!==B){ from = Q; more.src = a; } if(P&&P!==from){ to = P; more.goal = B.id; } if(from!==A||to!==B){ const r1 = route(from,to,S.tick%997); if(r1?.length) r = r1; else{ from = A; to = B; delete more.src; delete more.goal; } } }
  const c = {id:newId(),r,i:0,s:0,v:0,l:0,u:-1,go:0,out:0,from:from?from.id:0,to:to?to.id:0,n,k,t:S.tick,at:S.tick,w:0,p:A?PULL:0,...more}; S.queue.push(c);
}
const enterLane = (c,s) => { const e = edge(abs(c.r[c.i])), n = lanesOf(e), first = pickLane(c,c.i,n); for(const l of n>1?ROADS[e.k].bus&&c.k!=="bus"&&!siren(c)?[first]:[first,1-first]:[0]){ const L = D.lanes.get(laneKey(c.r[c.i],l))||[], half = long(c)/2; let k = 0; while(k<L.length&&L[k].s>s) k++; const f = L[k-1], b = L[k]; if(b?.go||f&&f.s-long(f)/2-half-s<GAP||b&&s-half-(b.s+long(b)/2)<GAP+b.v*9) continue; c.l = l; c.s = s; if(!D.lanes.has(laneKey(c.r[c.i],l))) D.lanes.set(laneKey(c.r[c.i],l),L); L.splice(k,0,c); return true; } return false; };
// The lane that suits the turn after this road: kerb side for a turn that way, the inner one for the other
function pickLane(c,i,n){ if(n<2) return 0; const r = c.r[i], r2 = c.r[i+1]; if(c.k==="bus") return c.tram?0:1; if(ROADS[edge(abs(r)).k].bus) return 0; if(!r2) return 1; const t = turnOf(r,0,r2,0); if(t.back||t.side<0) return 0; if(t.side>0) return 1; const q = l => (D.lanes.get(laneKey(r,l))||[]).length; return q(0)<=q(1)?0:1; }
// Sixty a tick look for a gap, in a long line by turns, so that one full street does not hold up the rest. Who finds none in three hours stays where they are
const PATIENCE = 3*HOUR;
function release(){ for(let i=S.queue.length>60?S.tick*60%S.queue.length:0,k=0;i<S.queue.length&&k<60;k++){ const c = S.queue[i], a = c.from&&lot(c.from), e = edge(abs(c.r[0])); if(!e||a===undefined||a&&!a.b||S.tick-c.t>PATIENCE&&!isVan(c)&&c.k!=="bus"){ S.queue.splice(i,1); S.move.now.none++; if(a?.b) event("none",c); continue; } const s = c.s0!==undefined?c.s0:a?clamp(c.r[0]>0?a.s:e.len-a.s,backOf(e,startOf(c.r[0]))+.1,lineAt(c.r[0])-.1):1.5; if(enterLane(c,s)){ S.queue.splice(i,1); c.at = S.tick; S.cars.set(c.id,c); if(!isVan(c)) S.move.now.made++; } else i++; } }

// ── One tick of driving
const LOOK = 9;
const roomOn = (r,l) => { const L = D.lanes.get(laneKey(r,l)), b = L?.at(-1), s0 = backOf(edge(abs(r)),startOf(r)), h = D.held.get(laneKey(r,l))||0; return b&&!b.go?b.s-long(b)/2-s0-h:h?lineAt(r)+.3-s0-h:1e3; };   // an empty lane takes one car however short it is, a second one only if it fits before the line. Whoever has its way through the next junction leaves for certain
const hold = (c,q) => { const k = laneKey(c.r[c.i+1],c.out); D.held.set(k,(D.held.get(k)||0)+q*(long(c)+GAP)); };
const eldest = (id,J) => { let o = null; for(const a of J.list){ const e = edge(a.e), q = a.e*(e.b===id?1:-1); for(let l=0;l<lanesOf(e);l++){ const c = D.lanes.get(laneKey(q,l))?.[0]; if(c&&c.w>700&&!c.go&&!c.p&&c.i+1<c.r.length&&lineAt(q)-c.s<=LOOK*.8&&(!o||c.w>o.w||c.w===o.w&&c.id<o.id)) o = c; } } return o; };
function ask_(c){                           // whether the first car at a line may go
  const r = c.r[c.i], r2 = c.r[c.i+1], id = endOf(r), n = node(id), e = abs(r), kind = control(n), J = joint(id); if(J.list.length>2&&kind==="light"){ const g = greenFor(id,e)||siren(c)||c.w>25&&turnOf(r,c.l,r2,0).side>0&&!turnOf(r,c.l,r2,0).back; if(!g) return false; } if(J.list.length>2&&kind==="stop"&&!isMain(n,e)&&!siren(c)&&c.w<16) return false;   // round the kerb also at red, giving way to everybody
  let want = pickLane(c,c.i+1,lanesOf(edge(abs(r2)))), out = -1;
  // Side by side at the line and straight on into the same road: beside somebody who has waited long everybody keeps to the own lane, or those who change over would take every gap for ever
  const by = lanesOf(edge(e))>1&&lanesOf(edge(abs(r2)))>1&&want!==c.l&&c.k!=="bus"&&!ROADS[edge(abs(r2)).k].bus?D.lanes.get(laneKey(r,1-c.l))?.[0]:null; if(by&&by!==c&&by.w>300&&!by.go&&!by.p&&by.r[by.i+1]===r2&&lineAt(r)-by.s<=LOOK*.8&&!turnOf(r,c.l,r2,c.l).side&&!turnOf(r,c.l,r2,c.l).back) want = c.l;
  for(const l of lanesOf(edge(abs(r2)))>1?ROADS[edge(abs(r2)).k].bus&&c.k!=="bus"&&!siren(c)?[want]:[want,1-want]:[0]) if(roomOn(r2,l)>=long(c)+GAP){ out = l; break; } if(out<0) return false;
  let t = turnOf(r,c.l,r2,out); const inside = D.inside.get(id), hit = t => { if(inside) for(const o of inside){ if(o.r[o.i]===r&&o.l===c.l) continue; const m = turnOf(o.r[o.i],o.l,o.r[o.i+1],o.out), z = meet(m,t); if(z>=0&&(o.u<0||o.u-long(o)/2<z+.2)) return true; } return false; }; if(D.walkers?.get(id)&&blockedByWalkers(id,e,abs(r2))) return false;
  // Somebody is on the lane it would like: the other lane of the same road will do, rather than to hold up everybody behind
  if(hit(t)){ if(lanesOf(edge(abs(r2)))<2||ROADS[edge(abs(r2)).k].bus||roomOn(r2,1-out)<long(c)+GAP) return false; t = turnOf(r,c.l,r2,1-out); if(hit(t)) return false; out = 1-out; }
  // Where a full road lets in one car at a time, those who come from the other sides would take every gap for ever. Whoever has waited longest here, and very long, gives way to nobody, and the gap is kept for it
  const first = J.list.length>2?eldest(id,J):null; if(first&&first!==c&&!siren(c)&&first.w>c.w+500&&first.r[first.i+1]===r2) return false;
  // Give way to those who rank higher and want the same ground: main road before side road, straight on before turning, then whoever has waited longer
  if(J.list.length>2&&first!==c) for(const a of J.list){ const q = a.e*(edge(a.e).b===id?1:-1); if(q===r&&lanesOf(edge(a.e))<2) continue; for(let l=0;l<lanesOf(edge(a.e));l++){ const o = D.lanes.get(laneKey(q,l))?.[0]; if(!o||o===c||o.go||o.i+1>=o.r.length||o.p||lineAt(q)-o.s>LOOK*.8) continue; if(kind==="light"&&!greenFor(id,a.e)) continue; const w = pickLane(o,o.i+1,lanesOf(edge(abs(o.r[o.i+1])))), m = turnOf(q,l,o.r[o.i+1],w); if(meet(m,t)<0||rankOf(o,m,kind)<=rankOf(c,t,kind)) continue; if(roomOn(o.r[o.i+1],w)<long(o)+GAP) continue; return false; } }
  c.out = out; return true;
}
// Roads that are full and wait for each other in a ring would stand for ever: nobody in it can move before the next one does. If all of them drive on at once each finds the place the next one leaves.
// So whoever has stood at the line for long looks along the ring, and if it closes all of it gets its way in the same moment
const RING_ = 600;
function openRings(){
  const L = []; for(const l of D.lanes.values()){ const c = l[0]; if(waits(c)&&c.w>=RING_) L.push(c); } L.sort((a,b) => b.w-a.w||a.id-b.id); for(const c0 of L){ if(c0.go) continue; const way = [], seen = new Map(); let c = c0; while(c&&!seen.has(c.id)&&way.length<60){ seen.set(c.id,way.length); const r2 = c.r[c.i+1], n = lanesOf(edge(abs(r2))), want = pickLane(c,c.i+1,n); let on_ = null; for(const l of n>1?[want,1-want]:[0]){ if(roomOn(r2,l)>=long(c)+GAP) break; const f = D.lanes.get(laneKey(r2,l))?.[0]; if(f&&waits(f)){ on_ = [f,l]; break; } } way.push([c,on_?.[1]]); c = on_?.[0]; }
    if(!c||!seen.has(c.id)) continue; const ring = way.slice(seen.get(c.id)); if(ring.some(([c]) => D.inside.get(endOf(c.r[c.i]))?.size)) continue; for(const [c,l] of ring){ c.out = l; c.go = 1; hold(c,1); const id = endOf(c.r[c.i]); let I = D.inside.get(id); if(!I) D.inside.set(id,I = new Set()); I.add(c); } D.rings = (D.rings||0)+1; }
}
const waits = c => c&&!c.go&&!c.p&&!(c.dw>0)&&c.i+1<c.r.length&&c.w>60&&lineAt(c.r[c.i])-long(c)/2-c.s<.6;
const rankOf = (c,t,kind) => (kind==="light"?0:node(t.n).main?isMain(node(t.n),abs(c.r[c.i]))?300:0:(ROADS[edge(abs(c.r[c.i])).k].rank??(isBig(edge(abs(c.r[c.i])).k)?260:edge(abs(c.r[c.i])).k==="lane"?0:60)))+(t.side===0?90:t.side>0?45:0)+min(c.w,900)*(kind==="light"?.7:1)+(c.id%7)*.1+(siren(c)?2000:0)-(kind==="light"&&!greenFor(t.n,abs(c.r[c.i]))?900:0);
function driveCars(){
  if(!S.cars.size) return; if(S.tick%30===7) openRings(); const now = S.move.now; for(const c of S.cars.values()){
    if(c.u>=0){ const t = turnOf(c.r[c.i],c.l,c.r[c.i+1],c.out), r2 = c.r[c.i+1], L = D.lanes.get(laneKey(r2,c.out)), b = L?.at(-1), s0 = backOf(edge(abs(r2)),startOf(r2)); let lim = b?b.s-long(b)/2-long(c)/2-GAP*.6-s0+t.len-c.u:1e9; for(const o of D.inside.get(t.n)) if(o!==c&&o.u>c.u&&o.r[o.i]===c.r[c.i]&&o.r[o.i+1]===r2&&o.l===c.l) lim = min(lim,o.u-long(o)/2-long(c)/2-GAP*.6-c.u);
      const v = min(topSpeed(edge(abs(r2)))*1,t.v*(1),c.v+.024,max(0,lim*.5)); c.v = max(0,v); c.u += c.v; now.ran += c.v; if(c.v<.02){ c.w++; now.stood++; }
      if(c.u>=t.len){ hold(c,-1); D.inside.get(t.n).delete(c); passed(c); c.i++; c.s = s0+c.u-t.len; c.l = c.out; c.u = -1; c.go = 0; c.w = 0; c.at = S.tick; if(!L) D.lanes.set(laneKey(r2,c.l),[c]); else L.push(c); } continue; }
    const r = c.r[c.i], e = edge(abs(r)), L = D.lanes.get(laneKey(r,c.l)), k = L.indexOf(c), f = L[k-1], half = long(c)/2; if(c.p>0){ c.p--; c.v = 0; continue; } if(c.p<0){ if(++c.p===0) arrive(c); continue; }
    if(c.dw>0){ c.v = 0; if(--c.dw===0&&!nextLeg(c)){ D.lanes.get(laneKey(r,c.l)).splice(k,1); S.cars.delete(c.id); S.move.now.lost += c.load.length; } continue; }
    const last_ = c.i===c.r.length-1, to = target_(c)&&(c.k!=="bus"||last_)&&target_(c); let stop = 1e9; if(to&&to.e===e.id) stop = (r>0?to.s:e.len-to.s); else if(last_) stop = c.to||c.stop?e.len*.5:e.len-1; let lim = stop-c.s, line = 1e9; if(f) lim = min(lim,f.s-long(f)/2-half-GAP-c.s);
    if(!last_&&!(to&&to.e===e.id)){ line = lineAt(r)-half-c.s; if(!c.go&&(!f||f.go)&&line<LOOK&&ask_(c)){     // the next one follows as soon as the first has its way
       c.go = 1; hold(c,1); const id = endOf(r); let I = D.inside.get(id); if(!I) D.inside.set(id,I = new Set()); I.add(c); } if(!c.go) lim = min(lim,max(line,0)); } lim = min(lim,barrier(r,c.s+half,long(c),f?f.s-long(f)/2:c.go?1e9:lineAt(r),f?f.v<.06:!c.go));
    const top = (c.k==="plough"?freeSpeed(e):topSpeed(e))*(siren(c)?1.25:.93+.14*hash(c.id,71)), v = min(top,c.v+.024,lim<=0?0:Math.sqrt(2*.024*lim)+.004); c.v = max(0,v); c.s += min(c.v,max(0,lim)); now.ran += c.v; if(c.v<.02){ c.w++; now.stood++; }
    if(stop-c.s<.12){ if(c.k==="bus"&&c.stop){ passed(c); c.at = S.tick; c.v = 0; atStop(c); c.dw = 34+min(40,c.load.length*2); } else if(!c.to) { D.lanes.get(laneKey(r,c.l)).splice(k,1); finish(c); } else { c.p = -PULL; c.v = 0; } continue; }
    if(c.go&&c.s>=e.len-backOf(e,endOf(r))){ c.u = c.s-(e.len-backOf(e,endOf(r))); L.splice(k,1); continue; }
    if(c.w>=200&&c.w%200===0) reroute(c); }
}
function passed(c){ const e = edge(abs(c.r[c.i])), d = c.r[c.i]>0?0:1, T = e.tr ||= {t:[0,0],n:[0,0],m:[0,0]}, x = S.tick-c.at; T.t[d] = rint((T.t[d]||e.len/topSpeed(e))*8.4+x*1.6)/10; T.n[d]++; }
function arrive(c){ const L = D.lanes.get(laneKey(c.r[c.i],c.l)); L.splice(L.indexOf(c),1); passed(c); finish(c); }
// Where cars stand, see more/parking.js. cost(B): time lost looking for a place at B, spot(A,B,k): the car park a car goes to instead, from(A): the one it stands on, ride: over a car park to a bus, arrive(c): true if it has to look on
// A car that goes to a car park: c.goal is where its people go, c.src where they came from
const PARK = {};
function finish(c){ S.cars.delete(c.id); if(!vanDone(c)&&!PARK.arrive?.(c)) arrived(c); }
// People are where they wanted to be: {from,to,n,k,t,id}
function arrived(c){ const now = S.move.now; now.done++; now.time.push(S.tick-c.t+(c.was||0)); const t = c.goal||c.src!==undefined?{...c,t:c.t-(c.was||0),to:c.goal||c.to,from:c.src??c.from}:c; event("trip",t); if((t.k==="shop"||t.k==="park")&&t.to){ const h = rint(HOUR*(.5+1.2*hash(t.id,72))); insertPlan([S.tick+h,t.to,t.from,t.n,"home"]); } }
// Further ways to get about that systems add: (A,B,n,errand,time by car) => true if somebody was taken care of. Asked after walking and buses
const WHEELS = [];
function insertPlan(p){ let i = 0; while(i<S.plan.length&&S.plan[i][0]<=p[0]) i++; S.plan.splice(i,0,p); }
// A car that has stood for long looks for another way from the end of its road
function reroute(c){ if(c.go||c.u>=0||c.i>=c.r.length-1) return; const n = endOf(c.r[c.i]), B = target_(c); const r = routeFrom(n,B,c.id+S.tick,abs(c.r[c.i]),wayKind(c)); if(r&&r[0]!==c.r[c.i+1]) c.r = [c.r[c.i],...r], c.i = 0; }
function routeFrom(n,B,salt,not,goods){ const e = [...arms(n)].map(edge).find(e => e.id===not); if(!e) return null; const s = {e:e.id,s:e.a===n?0:e.len}, r = route(s,B,salt,goods); if(!r) return null; while(r.length&&abs(r[0])===not) r.shift(); return r.length&&startOf(r[0])===n?r:null; }

// ── Orders of the player and the traffic that is on its way
function startTraffic(same){ levels(); if(!same) mendTrains(); D.turns = new Map(); D.meets = new Map(); D.phase = new Map(); D.lanes = new Map(); D.held = new Map(); D.inside = new Map(); D.shops = D.greens = D.lights = null; D.ext = [...S.nodes.values()].filter(n => n.ext).map(n => n.id);
  for(const c of [...S.cars.values()]){ if(!mendRoute(c)){ S.cars.delete(c.id); S.move.now.lost++; if(c.k==="goods") event("spilt",c); continue; } forget(c); if(c.u>=0||c.go){ hold(c,1); const id = endOf(c.r[c.i]); if(!D.inside.has(id)) D.inside.set(id,new Set()); D.inside.get(id).add(c); } if(c.u<0){ const k = laneKey(c.r[c.i],c.l); if(!D.lanes.has(k)) D.lanes.set(k,[]); D.lanes.get(k).push(c); } } S.queue = S.queue.filter(c => { if(c.r.every((r,i) => edge(abs(r))&&(!i||edge(abs(c.r[i-1]))&&startOf(r)===endOf(c.r[i-1])&&!barred(startOf(r),c.r[i-1],r)))) return true; if(c.s0!==undefined) return false; const r = route(c.from?lot(c.from):0,target_(c),c.id,c.tram?"tram":false); if(!r?.length||c.from&&!lot(c.from)?.b||c.to&&!lot(c.to)?.b){ S.move.now.none++; return false; } c.r = r; c.i = 0; return true; });
  mendWalks(same); for(const c of S.walks.values()) forget(c); for(const L of D.lanes.values()) L.sort((a,b) => b.s-a.s||a.id-b.id); }
// Roads behind somebody that are gone would make a saved journey look damaged
const forget = c => { if(c.i&&c.r.slice(0,c.i).some(r => !edge(abs(r)))){ c.r = c.r.slice(c.i); c.i = 0; } };
// After a change of the roads: is the rest of the way still there? If not, look for another one
function mendRoute(c){
  const good = i => { const r = c.r[i], e = edge(abs(r)); return e&&lanesOf(e)&&may(e,sign_(r))&&(!i||i<=c.i||edge(abs(c.r[i-1]))&&startOf(r)===endOf(c.r[i-1])&&!barred(startOf(r),c.r[i-1],r)); }; if(!good(c.i)) return false; const e = edge(abs(c.r[c.i])); if(c.l>=lanesOf(e)) c.l = 0; if(c.to&&!lot(c.to)?.b||c.k==="bus"&&c.stop&&!stopPlace(c.stop)) return false;
  let ok = true; for(let i=c.i+1;i<c.r.length;i++) if(!good(i)) ok = false; const B = target_(c); if(ok&&B&&!c.r.slice(c.i).some(r => abs(r)===B.e)) ok = false; if(!ok){ if(c.u>=0||c.go){ c.u = -1; c.go = 0; c.s = min(c.s,lineAt(c.r[c.i])-long(c)/2); } const r = routeFrom(endOf(c.r[c.i]),B,c.id,abs(c.r[c.i]),wayKind(c)); if(!r) return false; c.r = [c.r[c.i],...r]; c.i = 0; }
  if(c.u>=0){ const n = endOf(c.r[c.i]); if(startOf(c.r[c.i+1])!==n) return false; c.u = min(c.u,turnOf(c.r[c.i],c.l,c.r[c.i+1],min(c.out,lanesOf(edge(abs(c.r[c.i+1])))-1)).len); c.out = min(c.out,lanesOf(edge(abs(c.r[c.i+1])))-1); } else c.s = clamp(c.s,0,e.len); return true;
}
function carsSplit(id,s,id2,len){ for(const c of [...S.cars.values(),...S.queue]) if(c.r.some(r => abs(r)===id)) splitWay(c,id,s,id2,len); walksSplit(id,s,id2,len); }
function splitWay(c,id,s,id2,len){ const R_ = []; let i = c.i, at = c.s; c.r.forEach((r,j) => { if(abs(r)!==id){ if(j===c.i) i = R_.length; R_.push(r); return; } const first = r>0?s:len-s, k = R_.length; R_.push(...(r>0?[id,id2]:[-id2,-id])); if(j===c.i){ i = k; if(c.s>first){ i = k+1; at = c.s-first; } } }); c.r = R_; c.i = i; c.s = at; }
const trafficTick = () => { if(S.tick%6===0) changeLights(); while(S.plan.length&&S.plan[0][0]<=S.tick) setOut(S.plan.shift()); busTick(); if(S.queue.length) release(); trainTick(); walkTick(); driveCars(); };
// What the day was like: share that arrived, middle and slow journeys in minutes, share of the time spent standing. The clock runs a whole month in a day; journeys are told in the minutes they would take
const journeys = m => { if(!m) return null; const t = [...m.time].sort((a,b) => a-b), q = f => t.length?t[min(t.length-1,floor(t.length*f))]/12:0; return {foot:m.foot,made:m.made,done:m.done,lost:m.lost,none:m.none,mid:q(.5),slow:q(.95)}; };
// The second half q of a road goes back into the first half e: everybody on it goes on from the same place
function joinWays(e,q){
  for(const c of [...S.cars.values(),...S.walks.values(),...S.queue]){ if(!c.r.some(r => abs(r)===q.id)) continue; const r = [], cur = c.r[c.i]; let at = 0; c.r.forEach((w,j) => { const v = abs(w)===q.id?w>0?e.id:-e.id:w; if(r.at(-1)!==v) r.push(v); if(j===c.i) at = r.length-1; }); if(c.u===undefined||c.u<0){ if(cur===q.id) c.s += e.len; if(cur===-e.id) c.s += q.len; } else { c.s = cur===e.id?e.len:cur===-q.id?q.len:c.s; c.u = -1; } delete c.go; delete c.legs; c.r = r; c.i = at; }
}
