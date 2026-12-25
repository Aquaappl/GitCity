// ───────── Water, soil, wind, warmth ─────────
// S.x.earth = {v,from: tick when it began,river: dirt in the water by cell in thousandths,soil: the same in the ground,tap: dirt in what people drink 0 to 1,tank: water in the towers,sell: {power,water}}
// Cells are those of environ.js. The river carries its dirt down, the sea along the shore; the ground forgets over years
Object.assign(GEAR,{"Town water tower":{does:"water",cap:0,store:2400,run:0,price:3600},"Advanced sewage works":{does:"sewage",cap:2200,run:23,price:21500,air:6},"Transformer station":{does:"power",cap:0,run:0,price:2600}});
const RAW = 1, LEFT_IN = {"Sewage works":.13,"Small treatment plant":.24,"Advanced sewage works":.015}, SOILS = {works:.55,farm:.14,depot:.12}, SOIL_OF = {"recycling yard":.6,"Gas power station":.42,"Road depot":.28,"Goods yard":.3,"Cargo harbour":.22,"Tram depot":.2,"Bus depot":.24};
const earth = () => its("earth"), newCells = () => Array(EN*EN).fill(0);
// Everything here grows in over the first three months, so that an old town is not hit at once
const eased = () => S.x?.earth?clamp((S.tick-S.x.earth.from)/(DAY*3),0,1):0;
// ── Wind. It comes mostly from one side, a little different every month
const windTo = () => { const a = hash(S.seed,191)*2*PI+(vnoise(month()/2.7+S.seed%31,9)-.5)*1.9; return [cos(a),sin(a)]; };
WIND.now = () => free()?null:windTo();
// ── Warmth outside, in degrees: the climate, the month, the hour, the days
const HEAT = [];                          // what systems add to it
function warmth(){ const [lo,hi] = S.climate||MAPS[S.map].clim, s = .5-.5*cos(2*PI*(seasonDay()-17)/365), h = S.tick%DAY/HOUR; return lerp(lo,hi,s)+(vnoise(S.tick/DAY*1.7+S.seed%43,11)-.5)*7-3.2*cos((h-3)/24*2*PI)*(.4+.6*s)+sum(HEAT,f => f()); }
const heating = () => clamp((8-warmth())/22,0,1), cooling = () => clamp((warmth()-25)/12,0,1);
onGain("need",k => k==="power"?1+(heating()*.3+cooling()*.32)*eased():k==="water"?1+cooling()*.12*eased():1);
// Wells give less when many stand together and when it has been hot
onGain("yield",(l,g) => { if(l.b.k!=="Well house") return 1; let n = 0; for(const q of S.lots.values()) if(q!==l&&q.b?.k==="Well house"&&up(q)&&hypot(q.x-l.x,q.z-l.z)<40) n++; return 1-(1-1/(1+max(0,n-1)*.3))*eased()-.12*cooling()*eased(); });
// ── Power on the way: beyond 200 units of road from a source or a transformer more and more is lost
const LINES_ = 200; LOSS = (l,far) => { const e = eased(); if(!e||free()) return 0; const T_ = [...S.lots.values()].filter(q => q.b?.k==="Transformer station"&&runs(q)), key = D.ver+","+T_.map(q => q.id).join(); if(D.voltKey!==key){ D.voltKey = key; D.volt = T_.length?farFrom(T_.map(l => ({l}))):null; } let d = far; if(D.volt){ const q = edge(l.e); d = min(d,(D.volt.get(q.a)??1e9)+l.s,(D.volt.get(q.b)??1e9)+q.len-l.s); } return .3*ramp(d,LINES_,LINES_+320)*e; };
STORES.water = {get:() => S.x?.earth?.tank||0,set:v => { if(S.x?.earth||v) earth().tank = r2(v); }};
const PAYS = {power:44,water:25}; SELLS_.now = k => S.x?.earth?.sell[k]?PAYS[k]||0:0; const setSell = (k,v) => { if(!PAYS[k]) return no("gone"); earth().sell[k] = !!v; hourly(); return {ok:true}; };
// ── The water: which cells are wet, and which way it goes there
function stream(){
  const key = D.ver+(S.land?"l":"")+S.map; if(D.streamKey===key) return D.stream; D.streamKey = key; const wet = new Uint8Array(EN*EN), to = new Float32Array(EN*EN*2), M = MAPS[S.map], L = M.lines?M.lines(S.seed):[]; const c_ = i => [(i%EN+.5)*ENV-SIZE,(floor(i/EN)+.5)*ENV-SIZE];
  for(let i=0;i<EN*EN;i++){ const [x,z] = c_(i); for(const [a,b] of [[0,0],[3.4,3.4],[-3.4,3.4],[3.4,-3.4],[-3.4,-3.4]]) if(isWet(x+a,z+b)){ wet[i] = 1; break; } if(!wet[i]) continue; let best = null; for(const l of L) for(let k=1;k<l.p.length;k++){ const [ax,az] = l.p[k-1], [bx,bz] = l.p[k], d = hypot((ax+bx)/2-x,(az+bz)/2-z); if(!best||d<best.d) best = {d,v:[bx-ax,bz-az]}; } const v = best?best.v:[1,.12*(hash(S.seed,192)-.5)], n = hypot(...v)||1, f = best?1:.34; to[i*2] = v[0]/n*f; to[i*2+1] = v[1]/n*f; }
  return D.stream = {wet,to,any:wet.some(v => v)};
}
const wetCell = (x,z,far) => { const W_ = stream(); let best = null; const r = ceil(far/ENV), i0 = floor((x+SIZE)/ENV), j0 = floor((z+SIZE)/ENV); for(let j=max(0,j0-r);j<=min(EN-1,j0+r);j++) for(let i=max(0,i0-r);i<=min(EN-1,i0+r);i++){ if(!W_.wet[j*EN+i]) continue; const d = hypot((i+.5)*ENV-SIZE-x,(j+.5)*ENV-SIZE-z); if(d<=far+ENV&&(!best||d<best.d)) best = {d,i:j*EN+i}; } return best?best.i:-1; };
// What reaches the water now: [cell,how much]. Sewage of houses without a drain, what the works leave in it, workshops and fields near by
function dumps(){
  const o = [], add = (x,z,v,far) => { const i = v>.002?wetCell(x,z,far):-1; if(i>=0) o.push([i,v*gain("dirt")]); return i>=0; }, G_ = D.grid?.sewage; for(const [id,q] of G_?.by||[]){ const l = id&&lot(id), k = l?.b&&LEFT_IN[l.b.k]; if(k) add(l.x,l.z,q/520*k,SIZE); }
  for(const id of G_?.out||[]){ const l = lot(id); if(l) add(l.x,l.z,needOf(l,"sewage")/520*RAW,70); } for(const l of S.lots.values()){ if(!up(l)||!l.b.n) continue; if(l.use==="works") add(l.x,l.z,l.b.n*.0022,38); else if(l.use==="farm") add(l.x,l.z,.05,46); } return o;
}
const cleanEnough = .02;
function earthSix(){
  if(free()) return; const X = earth(), W_ = stream(), H = dumps(); if(H.length&&W_.any||X.river.length){ if(!X.river.length) X.river = newCells(); const Q = X.river, N_ = new Float32Array(EN*EN), read = (x,z,self) => { const i = cellOf(clamp(x,-SIZE+1,SIZE-1),clamp(z,-SIZE+1,SIZE-1)); return abs(x)>SIZE||abs(z)>SIZE?0:W_.wet[i]?Q[i]:self; }; for(let i=0;i<EN*EN;i++){ if(!W_.wet[i]) continue; const x = (i%EN+.5)*ENV-SIZE, z = (floor(i/EN)+.5)*ENV-SIZE, a = read(x-W_.to[i*2]*13,z-W_.to[i*2+1]*13,Q[i]); let n = 0, m = 0; for(const d of [1,-1,EN,-EN]) if(W_.wet[i+d]){ n += Q[i+d]; m++; } N_[i] = (a*.8+(m?n/m:a)*.2)*.955; } for(const [i,v] of H){ N_[i] += v*1000*eased(); } let any = false; for(let i=0;i<EN*EN;i++){ const v = rint(min(1000,N_[i])); Q[i] = v<4?0:v; if(Q[i]) any = true; } if(!any) X.river = []; }
  // What people drink is a mixture of what comes from the intakes and the wells
  let n = 0, v = 0; for(const [id,q] of D.grid?.water?.by||[]){ n += q; if(id) v += q*intake(lot(id)); } X.tap = r2((X.tap||0)*.4+(n?v/n:0)*.6);
}
// How dirty the water is that a building takes in, after it has been treated
function intake(l){ if(!l?.b) return 0; if(l.b.k==="Water works"){ const i = wetCell(l.x,l.z,40); return i<0?0:riverAt(i)*.42; } if(l.b.k==="Well house") return soilAt(l.x,l.z)*.8; return 0; }
const riverAt = i => (S.x?.earth?.river[i]||0)/1000, soilAt = (x,z) => { const s = S.x?.earth?.soil; return s?.length?readAt(s,x,z)/1000:0; };
// ── The ground: yards spoil it in a few years, green helps it, digging it out helps at once
function earthDay(){
  if(free()) return; const X = earth(), want = new Float32Array(EN*EN); let any = X.soil.length>0; const add = (x,z,v) => { const i = cellOf(x,z); want[i] = max(want[i],v); any = true; }; for(const l of S.lots.values()){ if(!up(l)||l.b.off) continue; const v = SOIL_OF[l.b.k]??(l.use==="works"?SOILS.works*min(1,l.b.n/14):SOILS[l.use]||0); if(v) for(const [a,b] of [[0,0],[l.w/2,0],[-l.w/2,0],[0,l.d/2],[0,-l.d/2]]) add(l.x+a*cos(l.rot)+b*sin(l.rot),l.z-a*sin(l.rot)+b*cos(l.rot),v); if(l.b.bad.sewage&&S.tick-l.b.bad.sewage>DAY/3) add(l.x,l.z,.5); }
  if(!any) return; if(!X.soil.length) X.soil = newCells(); any = false; const G_ = D.env?.green; for(let i=0;i<EN*EN;i++){ const v = X.soil[i], w = want[i]*1000*eased(); X.soil[i] = rint(w>v?v+max(1,(w-v)*.035):max(0,v-max(1,v*(.009+.02*min(1,G_?G_[i]:0))))); if(X.soil[i]) any = true; } if(!any) X.soil = [];
}
const SPADE = 17; function planDig(id){ const l = lot(id), X = S.x?.earth; if(!l||!X?.soil.length) return no("cleansoil"); let n = 0; const L = []; for(let i=0;i<EN*EN;i++){ const x = (i%EN+.5)*ENV-SIZE, z = (floor(i/EN)+.5)*ENV-SIZE; if(X.soil[i]>90&&hypot(x-l.x,z-l.z)<SPADE){ L.push(i); n += X.soil[i]; } } return L.length?{ok:true,L,cost:rint(600+n*1.9)}:no("cleansoil"); }
function cleanSoil(id){ const p = planDig(id); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); for(const i of p.L) S.x.earth.soil[i] = rint(S.x.earth.soil[i]*.12); pay(p.cost,"build"); return {ok:true,cost:p.cost,final:true}; }
// ── What it does to people and to the worth of a place
FEELS.push((l,add) => { if(free()||!l.b.r||!S.x?.earth) return; const t = S.x.earth.tap, s = soilAt(l.x,l.z), drinks = needOf(l,"water")>0&&!l.b.bad.water; if(t>cleanEnough&&drinks) add("h","tap",-1-32*ramp(t,.02,.42),rint(t*100),"%"); if(s>.1) add("h","soil",-1-19*ramp(s,.1,.6),rint(s*100),"%"); const i = wetCell(l.x,l.z,30), q = i<0?0:riverAt(i); if(q>.14) add("m","stink",-1-9*ramp(q,.14,.7),rint(q*100),"%"); const c = cooling(), h = heating(); if(h>.25&&l.b.bad.power) add("h","cold",-8*h,rint(warmth()),"degrees"); if(c>.35) add("h","hot",-7*c*(1-.55*min(1,greenAt(l.x,l.z)*1.6))*(l.b.bad.power?1.6:1),rint(warmth()),"degrees"); });
onGain("ill",l => S.x?.earth?1+1.6*ramp(S.x.earth.tap,.05,.45):1);
WORTHS.push(l => { const s = soilAt(l.x,l.z); return s>.08?["v_soil",-s*32]:null; }); WORTHS.push(l => { if(!S.x?.earth?.river.length) return null; const i = wetCell(l.x,l.z,36), q = i<0?0:riverAt(i); return q>.12?["v_river",-q*22]:null; });
system({k:"earth",own:["sell"],talk:["tap","soil","stink","hot","cold"],fresh:() => ({v:1,from:S.tick,river:[],soil:[],tap:0,tank:0,sell:{power:false,water:false}}),six:earthSix,day:earthDay,hour(){ if(!free()) earth(); },
  sum(o){ if(!free()&&S.x?.earth) o.tapdirt = S.x.earth.tap*100; },
  mend(d){ const X = d.x.earth; if(X===undefined) return; const ok = v => typeof v==="number"&&Number.isFinite(v)&&v>=0, cells = a => Array.isArray(a)&&(a.length===0||a.length===EN*EN&&a.every(v => Number.isInteger(v)&&v>=0&&v<=1000)); if(!X||!ok(X.from)||!cells(X.river)||!cells(X.soil)||!ok(X.tap)||X.tap>1||!ok(X.tank)||!X.sell||typeof X.sell!=="object") return void delete d.x.earth; X.sell = {power:X.sell.power===true,water:X.sell.water===true}; }});
