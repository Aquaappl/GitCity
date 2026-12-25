// ───────── Plots along the roads ─────────
// A plot keeps its number for life, so that a new road or a new district never deals the rest of the town again.
// {id,use,x,z,y,rot,w,d,size,e: road,s: place along it,q: side, b: building or null}. The street lies at +z of a plot
const USES = {   // size: share of narrow, small and large plots, lv: from the first building to the largest
  low:   {of:"home",size:{N:.2,S:.8},       lv:[1,2],color:"#7fbf6a"},
  rows:  {of:"home",size:{N:1},            lv:[1,3],color:"#a3c95a"},
  flats: {of:"home",size:{N:.15,S:.5,L:.35},lv:[2,6],color:"#3f9e63"},
  towers:{of:"home",size:{S:.35,L:.65},     lv:[6,9],color:"#1f7a5c"},
  mixed: {of:"home",size:{N:.35,S:.65},     lv:[2,5],color:"#d9a441"},
  shops: {of:"shop",size:{N:.1,S:.6,L:.3},  lv:[1,4],color:"#4f8fe0"},
  office:{of:"office",size:{N:.1,S:.4,L:.5},lv:[3,9],color:"#58bcd6"},
  works: {of:"work",size:{N:.15,S:.45,L:.4},lv:[1,4],color:"#d97b4a"},
  depot: {of:"work",size:{L:1},             lv:[1,4],color:"#a9764f"},
  // Only set by hand: homes of other times, public buildings, open space, landmarks
  old:   {of:"home",  hand:1,color:"#b08d5a"},
  civic: {of:"civic", hand:1,color:"#c9c2ae"},
  green: {of:"green", hand:1,color:"#5f9a4c"},
  mark:  {of:"mark",  hand:1,color:"#c98fb0"}
};
const ZONES = Object.keys(USES).filter(k => !USES[k].hand);
// The buildings of the catalogue (src/eras/modern.js) that suit a use: name, sizes, from and to level, share, and where the style belongs: e Europe, j Japan, u America
const KINDS = {
  low:[["house with a street gable","S",1,2,3,"eu"],["L-shaped house","S",1,2,3,"eu"],["bungalow with a veranda","S",1,1,2,"u"],["modern flat-roofed house","S",1,2,2,"euj"],["smallholding with a shed and beds","S",1,1,1,"eu"],["hipped villa","S",1,2,1.5,"eu"],["pair of semi-detached houses","S",2,2,2,"e"],["painted timber house","S",1,2,1.5,"e"],["tiled suburban house","S",1,2,5,"j"],["three-storey city house","SN",1,2,3,"j"],["narrow gabled house","N",1,2,3,"eu"],["slim townhouse with a garage","SN",1,2,2,"euj"],["terrace with bay windows","SN",1,2,2,"e"]],
  rows:[["terrace with bay windows","N",1,3,3,"e"],["narrow gabled house","N",1,2,3,"eu"],["slim townhouse with a garage","N",1,2,2,"euj"],["three-storey city house","N",1,2,3,"j"],["brownstones with stoops","N",2,3,2.5,"u"],["infill flats of today","N",2,3,1.5,"e"],["wooden apartments with an outside stair","S",2,2,1,"j"]],
  flats:[["walk-up with balconies","SL",2,4,3,"euj"],["narrow walk-up flats","SN",2,6,3,"euj"],["slab with deep loggias","SNL",3,6,2.5,"euj"],["courtyard walk-up","SL",2,5,2.5,"eu"],["housing estate","L",3,6,2,"e"],["stepped terrace flats","SL",3,6,2,"euj"],["tiled flats with open corridors","SNL",3,6,5,"j"],["wooden apartments with an outside stair","S",2,2,3,"j"],["brick mansion flats","SNL",2,6,2.5,"e"],["courtyard block","L",2,6,2.5,"e"],["infill flats of today","SN",2,5,2,"e"],["mansard apartment house","SN",2,5,1.5,"e"],["tenement with fire stairs","SN",2,5,2.5,"u"],["brownstones with stoops","SN",2,4,2.5,"u"],["point block","SNL",4,6,2,"euj"]],
  towers:[["residential tower with balconies","SNL",6,9,3,"euj"],["slim glazed apartment tower","SN",6,9,2,"euj"],["point block","SNL",5,8,1.5,"euj"],["cruciform estate tower","SNL",6,9,1,"j"],["pre-war apartment house","SL",5,8,3,"u"]],
  mixed:[["corner shop with a flat above","SN",1,3,3,"eu"],["old shop with a false front","SN",1,2,2,"ju"],["pencil building with stacked tenants","SN",2,5,5,"j"],["iron-balcony block of the grid","SN",2,5,2,"e"],["steep-roofed merchant house","SN",2,4,1.5,"e"],["corner house with a rotunda","S",2,5,.8,"e"],["shuttered palazzo","SN",2,4,1.5,"e"],["brick loft","SNL",2,5,2,"u"]],
  shops:[["row of shops","S",1,3,4,"euj"],["convenience store","SL",1,2,1.5,"ju"],["supermarket","L",1,4,3,"euj"],["restaurant with a terrace","S",1,3,2.5,"euj"],["covered market hall","L",1,4,1.5,"e"],["corner shop with a flat above","SN",1,3,2,"eu"],["old shop with a false front","N",1,2,2,"euj"],["strip mall","L",1,2,1.5,"u"],["petrol station","S",1,3,.5,"euj"],["cinema","L",2,4,.8,"euj"],["department store","L",3,4,1.5,"euj"]],
  office:[["strip-window office","SNL",3,7,2,"euj"],["raised slab of the sixties","L",4,8,1.5,"euj"],["deep concrete grid","SNL",3,8,2,"euj"],["office of vertical fins","SNL",4,9,2,"euj"],["glass office box","SL",4,8,2,"euj"],["atrium offices","L",3,7,1.5,"euj"],["stepped office block","SL",4,8,1.5,"euj"],["L-shaped offices round a court","L",3,8,1.5,"euj"],["brick loft","SN",3,6,1.5,"eu"],["notched tower","SNL",6,9,2,"euj"],["rounded tower","SL",6,9,1.5,"euj"],["chamfered tower","SL",7,9,1.5,"euj"],["podium with a tower","L",6,9,2,"euj"],["set-back tower with a crown","SL",7,9,1.5,"u"]],
  works:[["workshops with roller doors","SN",1,3,4,"euj"],["yard with sheds","SN",1,3,2,"euj"],["sawtooth factory","L",1,4,3,"euj"],["works building of several storeys","SNL",2,4,2,"euj"],["concrete works","L",2,4,1,"euj"]],
  depot:[["warehouse with docks","L",1,4,3,"euj"],["container depot","L",1,4,1,"euj"],["tank yard","L",1,4,.6,"euj"]]
};
const FLOORS_ = [0,2,3,5,8,12,17,23,30,38,46];
const BIG = {N:.7,S:1,L:2.4,M:8};       // M: the size of a landmark
// People and jobs in a finished building
const roomFor = (use,size,v) => use==="low"?(v<2?4:6)-(size==="N"?1:0):use==="rows"?[0,4,6,9][min(v,3)]:use==="flats"?rint(FLOORS_[v]*4.2*BIG[size]):use==="towers"?rint(FLOORS_[v]*4.6*BIG[size]):use==="mixed"?rint(FLOORS_[v]*2.6*BIG[size]):use==="old"?rint((1.5+v*2)*BIG[size]):0;
const jobsIn = (use,size,v) => use==="mixed"?rint(3*BIG[size]):use==="shops"?rint((2+3*v)*BIG[size]):use==="office"?rint(FLOORS_[v]*3.4*BIG[size]):use==="works"?rint((4+3*v)*BIG[size]):use==="depot"?rint((2+1.5*v)*BIG[size]):use==="civic"?rint((3+2*v)*BIG[size]):use==="mark"?20:JOBS_[use]?rint(JOBS_[use]*(.6+.4*v)):0, JOBS_ = {};   // JOBS_: uses that systems add

const HANDS_OF = {};                      // people who work in a building, by the name of its kind, where the size of the plot says nothing about it
const lot = id => S.lots.get(id);
const corners = (l,m=0) => { const c = cos(l.rot), s = sin(l.rot), a = l.w/2+m, b = l.d/2+m; return [[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v]) => [l.x+c*u+s*v,l.z-s*u+c*v]); };
function enter(l){ const P = corners(l,.2); D.lots.set(l.id,[[min(...P.map(p => p[0])),min(...P.map(p => p[1])),max(...P.map(p => p[0])),max(...P.map(p => p[1]))]]); }
const overlap = (p,q,gap=.08) => { for(const r of [p.rot,q.rot]) for(const o of [0,PI/2]){ const ax = cos(r+o), az = -sin(r+o), h = l => l.w/2*abs(cos(l.rot)*ax-sin(l.rot)*az)+l.d/2*abs(sin(l.rot)*ax+cos(l.rot)*az); if(abs((p.x-q.x)*ax+(p.z-q.z)*az)>h(p)+h(q)-gap) return false; } return true; };
const hitsLot = (l,not) => { for(const id of D.lots.near(l.x,l.z,hypot(l.w,l.d)/2+.3)) if(id!==not&&overlap(l,lot(id))) return id; return 0; };
// Whether a plot has room: dry, level enough, inside the building land, clear of every road and of other plots
const CHECK = [[-.5,.5],[-.25,.5],[0,.5],[.25,.5],[.5,.5],[-.5,0],[.5,0],[-.5,-.5],[0,-.5],[.5,-.5],[0,0]];
function fits(l,not){
  const c = cos(l.rot), s = sin(l.rot), R = hypot(l.w,l.d)/2+1, near = [...D.roads.near(l.x,l.z,R)].map(edge); for(const [u,v] of CHECK){ const a = u*l.w, b = v*l.d, x = l.x+c*a+s*b, z = l.z-s*a+c*b; if(!inside(x,z,2)||isWet(x,z)||abs(height(x,z)-l.y)>2.4) return false; for(const e of near) { const m = nearest(e,x,z); if(m.d<e.hw+ROADS[e.k].side+.05&&!inTunnel(e,m.s)) return false; } }
  for(const e of near) for(let i=0;i<e.p.length;i++){ if(buriedAt(e.p[i][0],e.p[i][1],e.y[i])) continue; const x = e.p[i][0]-l.x, z = e.p[i][1]-l.z; if(abs(c*x-s*z)<l.w/2+e.hw&&abs(s*x+c*z)<l.d/2+e.hw) return false; }
  return !hitsLot(l,not);
}
const DEPTH = {N:5.2,S:5.2,L:9.2}, WIDTH = {N:[3.3,1],S:[5.4,2.6],L:[10,4]};
// A plot of this size with its front from length s on, on side q of road e
function plotAt(e,q,s,size,w,d=DEPTH[size]){ const o = on(e,s+w/2), off = e.hw+ROADS[e.k].side+.12+d/2; return {x:o[0]-o[3]*off*q,z:o[1]+o[2]*off*q,y:rint((o[4]+.1)*100)/100,rot:atan2(o[3]*q,-o[2]*q),w,d,size,e:e.id,s:s+w/2,q}; }
const frontage = (e,q) => ROADS[e.k].lanes&&!e.lock?[cornerOf(e,e.a,q)+.5,e.len-cornerOf(e,e.b,q)-.5]:null;
const onGround = (e,s) => { const o = on(e,s); return abs(o[4]-height(o[0],o[1]))<1.7&&!isWet(o[0],o[1]); };
// New plots for a use along part of a road. Plots that are there already keep their place; empty ones change their use. With `redo` what stands there comes down first, its people look for another home
function planLots(e,q,s0,s1,use,redo){
  const F = frontage(e,q), U_ = USES[use], add = [], turn = []; if(!F) return {add,turn}; const taken = [...S.lots.values()].filter(l => l.e===e.id&&l.q===q&&!l.gone).sort((a,b) => a.s-b.s); for(const l of taken) if(l.s>=s0-l.w/2&&l.s<=s1+l.w/2&&l.use!==use&&!l.pin&&!USES[l.use].hand&&(!l.b||redo&&!l.hand)) turn.push(l.id);
  let s = max(F[0],s0), k = 0; const end = min(F[1],s1), extra = []; while(s<end-1.5&&k++<400){ const t = taken.find(l => l.s+l.w/2>s+.05&&l.s-l.w/2<s+3.2); if(t){ s = t.s+t.w/2+.02; continue; }
    const next = taken.find(l => l.s-l.w/2>s)?.s, room = min(F[1],next?next-taken.find(l => l.s===next).w/2:1e9)-s, r = hash(e.id*131+rint(s*3),q>0?31:32), r2 = hash(e.id*131+rint(s*3),33); let size = "S", n = 0; for(const c in U_.size){ n += U_.size[c]; if(r<n){ size = c; break; } } let made = null;
    for(const c of size==="L"?["L","S","N"]:size==="S"?["S","N"]:["N"]){ if(!U_.size[c]) continue; const [w0,w1] = WIDTH[c], w1_ = w0+r2*w1, rest = room-w1_, w = floor((rest<WIDTH.N[0]?min(room,w1_+1.8):w1_)*10)/10; if(w<w0-.01) continue;   // no strip is left over that is too narrow for a house
      const l = {...plotAt(e,q,s,c,w),use}; if(!onGround(e,l.s)||!fits(l)||extra.some(o => overlap(l,o))) continue; made = l; break; }
    if(made){ extra.push(made); add.push(made); s += made.w+.02; } else s += .8; }
  return {add,turn};
}
// strokes: [{e,q,s0,s1}]
function planZone(strokes,use,redo){ const add = [], turn = new Set(); for(const t of strokes){ const e = edge(t.e); if(!e) continue; const p = planLots(e,t.q,t.s0,t.s1,use,redo); for(const l of p.add) if(!add.some(o => overlap(l,o))) add.push(l); p.turn.forEach(i => turn.add(i)); } const homes = [...turn].filter(id => lot(id).b); return {ok:add.length+turn.size>0,err:"noplot",add,turn:[...turn],homes:homes.length,people:sum(homes,id => lot(id).b.r),cost:rint(sum(homes,id => clearing(lot(id))))}; }
function zone(strokes,use,redo){
  const p = planZone(strokes,use,redo); if(!p.ok) return no("noplot"); if(!canPay(p.cost)) return no("money",{cost:p.cost}); for(const l of p.add){ const n = {id:newId(),...l,b:null}; S.lots.set(n.id,n); enter(n); touch("l",n.x,n.z,n.w); }
  for(const id of p.turn){ const l = lot(id); if(l.b){ S.waiting = (S.waiting||0)+l.b.r; if(l.b.r) event("torn",l.b.r); empty(l); l.b = null; delete l.hand; delete l.look; } l.use = use; touch("l",l.x,l.z,l.w); } D.count++; if(p.homes){ D.homes = D.shops = null; pay(p.cost,"build"); hourly(); startTraffic(); } return {ok:true,n:p.add.length+p.turn.length,cost:p.cost};
}
// Take the use away: empty plots vanish, buildings stay as they are and nothing new follows them
function unzone(strokes){ let n = 0; for(const t of strokes) for(const l of [...S.lots.values()]) if(l.e===t.e&&l.q===t.q&&!l.b&&!l.pin&&l.s>=t.s0-l.w/2&&l.s<=t.s1+l.w/2){ dropLot(l.id); n++; } return n?{ok:true,n}:no("noplot"); }
function dropLot(id){ const l = lot(id); if(!l) return; if(!l.of) for(const q of [...S.lots.values()]) if(q.of===id) dropLot(q.id); if(l.b) empty(l); const st = S.stops.size&&stationAt(id); S.lots.delete(id); D.lots.delete(id); if(st) dropStop(st.id); D.count++; touch("l",l.x,l.z,l.w+4); }
// Buildings and plots on the ground of a planned road
function lotsUnder(l,w,ys){ const o = new Set(), P = l.p.flatMap((p,i) => i?[mix2(l.p[i-1],p,.33),mix2(l.p[i-1],p,.67),p]:[p]); P.forEach(([x,z],j) => { const i = ceil(j/3); for(const id of D.lots.near(x,z,w+1)){ if(o.has(id)) continue; const t = lot(id); if(ys&&(ys(i)-t.y>6||buriedAt(x,z,ys(i)))) continue; const c = cos(t.rot), s = sin(t.rot), a = x-t.x, b = z-t.z, u = max(0,abs(c*a-s*b)-t.w/2), v = max(0,abs(s*a+c*b)-t.d/2); if(hypot(u,v)<w) o.add(id); } }); return [...o]; }
// After a road has changed: every plot looks for its road again. One that finds none keeps its building, but nobody gets there
function findRoad(l){       // far: a plot in the second row, taken over from GitCity, with its way out between the houses in front
  const c = cos(l.rot), s = sin(l.rot), fx = l.x+s*l.d/2, fz = l.z+c*l.d/2; let best = null; for(const id of D.roads.near(fx,fz,l.far?l.far*8+1:4)){ const e = edge(id); if(!ROADS[e.k].lanes||e.lock) continue; const n = nearest(e,fx,fz), g = n.d-e.hw-ROADS[e.k].side; if(l.far) n.s = clamp(n.s,min(3,e.len/2),max(e.len-3,e.len/2)); if(g>(l.far?l.far*7-.4:2.2)||n.s<.3||n.s>e.len-.3) continue; const o = on(e,n.s), q = (l.x-o[0])*-o[3]+(l.z-o[1])*o[2]>0?1:-1; if(abs(o[4]+.1-l.y)>(l.far?3.4:1.2)) continue; if(!best||g<best.g) best = {g,e:id,s:n.s,q}; }
  if(best){ l.e = best.e; l.s = best.s; l.q = best.q; } else l.e = 0; return !!best;
}
let partStyle = null;                      // the style of the district something is built in just now
const kindsFor = (use,size,v) => KINDS[use].filter(k => k[1].includes(size)&&v>=k[2]&&v<=k[3]&&(!(partStyle||S.style)||(partStyle||S.style)==="mix"||k[5].includes(partStyle||S.style)));
function pickKind(use,size,v,r){ let l = kindsFor(use,size,v); if(!l.length) l = KINDS[use].filter(k => k[1].includes(size)&&v>=k[2]&&v<=k[3]); if(!l.length) return null; let q = r*sum(l,k => k[4]); for(const k of l) if((q -= k[4])<0) return k[0]; return l.at(-1)[0]; }
function planClear(id){ const l = lot(id); return !l?no("gone"):!l.b?no("none"):l.pin&&!free()?no("pinned"):{ok:true,cost:l.b?clearing(l):0}; }
// The building goes, its plot stays and may be built on again
function clearLot(id){ const p = planClear(id); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); const l = lot(id); if(l.b.r&&isHome(l)){ S.waiting = (S.waiting||0)+l.b.r; event("torn",l.b.r); } empty(l); l.b = null; touch("l",l.x,l.z,l.w+4); D.count++; if(USES[l.use].hand) dropLot(id); else{ delete l.pin; delete l.hand; delete l.look; } D.homes = D.shops = null; pay(p.cost,"build"); hourly(); startTraffic(); return {ok:true,cost:p.cost}; }
