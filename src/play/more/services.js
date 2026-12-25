// ───────── Public services: money, extensions, whom a station looks after ─────────
// S.x.services = {v,fund: percent of the usual money for each service,sold: sorted refuse this month,was: last month's}
// An extension is a building of the use "annex" beside its station: l.of is the station. It has no road and nobody works there by itself
const FUNDED = ["aid","fire","guard","school","waste","mend","green"], ANNEX = {
  "Ambulance garage":{to:"aid",price:3400,w:8,d:6,vans:3,most:2}, "Ward block":{to:"aid",of:"hospital",price:9800,w:10.4,d:7.4,beds:2500,most:3}, "Health centre":{to:"aid",price:5200,w:9,d:6.4,gives:"prevent",most:1},
  "Engine bay":{to:"fire",price:3600,w:7.4,d:6,vans:2,most:2}, "Drill yard":{to:"fire",price:2400,w:8.4,d:7,gives:"drill",most:1},
  "Patrol garage":{to:"guard",price:3300,w:8,d:6,vans:3,most:2}, "Detective office":{to:"guard",price:5800,w:9,d:6.6,gives:"solve",most:2},
  "Classroom wing":{to:"school",price:4600,w:11,d:5.4,places:160,most:3}, "Sports hall":{to:"school",price:5400,w:10.4,d:7.4,gives:"sport",most:1},
  "Lorry shed":{to:"waste",price:3200,w:9,d:6.4,vans:3,most:2}, "Sorting hall":{to:"waste",price:5600,w:12,d:8,gives:"sort",most:1}
};
USES.annex = {of:"civic",hand:1,color:"#b9c2c9"}; for(const k in ANNEX){ PRICE_[k] = ANNEX[k].price; CARE_OF[k] = ANNEX[k].to; }
// Kinds of station that are paid from the money of another service
const PAID = {}, paidAs = k => PAID[k]||k;
const annexes = id => [...S.lots.values()].filter(q => q.of===id&&q.b), annexUp = (l,g) => annexes(l.id).some(q => up(q)&&ANNEX[q.b.k]?.gives===g);
const fund = k => its("services").fund[k]??100;
// What money does: half the money is a little more than half the work, half as much again is a third more
const doing = k => { const v = fund(k)/100; return v<1?.15+.85*v:1+(v-1)*.6; };
onGain("fund",k => S.x?.services?fund(paidAs(k))/100:1); onGain("green",() => clamp(doing("green"),.5,1.25)); onGain("edu",() => clamp(.55+doing("school")*.45,.7,1.12));
CAPS.push((l,what,v) => { const c = care(l); if(!c) return v; for(const q of annexes(l.id)) if(up(q)) v += ANNEX[q.b.k]?.[what]||0; return FUNDED.includes(paidAs(c.does))?v*doing(paidAs(c.does)):v; });
onGain("fight",c => { const s = c.base&&lot(c.base); return s?.b&&annexUp(s,"drill")?.62:1; }); onGain("load",c => { const s = c.base&&lot(c.base); return s?.b&&annexUp(s,"sort")?1.5:1; });
// A health centre finds illness early, for the people around it
const EARLY = 130; onGain("ill",l => { for(const q of S.lots.values()) if(q.of&&up(q)&&ANNEX[q.b.k]?.gives==="prevent"&&hypot(q.x-l.x,q.z-l.z)<EARLY) return 1-.28*min(1,doing("aid")); return 1; });
// Whoever has a district of its own goes nowhere else. If the district is gone, the whole town is its own again
DUTY.push((s,l) => !s.b.part||!S.parts.has(s.b.part)||within(l.x,l.z,S.parts.get(s.b.part).p));
// ── Orders
function setFund(k,v){ if(!FUNDED.includes(k)) return no("gone"); its("services").fund[k] = clamp(rint(v/5)*5,50,150); D.spotsAt = ""; hourly(); return {ok:true}; }
function setDuty(id,part){ const l = lot(id); if(!care(l)) return no("gone"); part&&S.parts.has(part)?l.b.part = part:delete l.b.part; schools(); return {ok:true}; }
// Where an extension fits: behind the station, at its sides, or beside what stands there already
function annexSpot(l,k){
  const A = ANNEX[k], c = cos(l.rot), s = sin(l.rot); let best = null; for(const h of [l,...annexes(l.id)]) for(const turn of [0,PI/2]) for(const [a,b] of [[0,-1],[1,0],[-1,0],[0,1]]) for(const t of [0,1,-1,.5,-.5]){
    const [w,d] = turn?[A.d,A.w]:[A.w,A.d], H = h===l?[l.w,l.d]:abs(sin(h.rot-l.rot))>.5?[h.d,h.w]:[h.w,h.d], dx = h.x-l.x, dz = h.z-l.z, hu = c*dx-s*dz, hv = s*dx+c*dz, u = hu+(a?a*(H[0]+w+.5)/2:t*(H[0]-w)/2), v = hv+(b?b*(H[1]+d+.5)/2:t*(H[1]-d)/2), q = {use:"annex",k,v:2,look:1,size:"M",w:A.w,d:A.d,x:r2(l.x+c*u+s*v),z:r2(l.z-s*u+c*v),rot:l.rot+turn}, p = planPlace(q); if(!p.ok||abs(p.l.y-l.y)>1.6) continue; const far = hypot(u,v)+(turn?3:0)+(b>0?6:0); if(!best||far<best.far-.01) best = {far,q}; } return best?.q;
}
function addAnnex(id,k){
  const l = lot(id), A = ANNEX[k]; if(!l?.b||!A||care(l)?.does!==A.to||A.of&&l.b.k!==A.of||l.of) return no("gone"); if(annexes(id).filter(q => q.b.k===k).length>=A.most) return no("annexmost"); const q = annexSpot(l,k); if(!q) return no("annexroom"); const r = placeLot(q); if(r.ok){ const n = lot(r.id); n.of = id; n.e = 0; delete n.b.bad.road; } return r;
}
// ── Sorted refuse is sold when a lorry comes home
BOOKS.push("recycle"); const SORTED = 9;       // cents for a piece
EVENTS.push((what,c) => { if(what!=="fetched"||c.k!=="waste"||free()) return; const s = c.base&&lot(c.base); if(!s?.b||!annexUp(s,"sort")) return; const v = rint(c.load*SORTED); its("services").sold += v; book("recycle",v); });
// Children of a school with a sports hall
FEELS.push((l,add) => { const s = l.b.sc&&lot(l.b.sc); if(s?.b&&annexUp(s,"sport")) add("h","sport",2.5,0,""); });
// How each service stands: need, what there is, what it costs a month
function service(k){
  const L = stations(k), cost = sum([...S.lots.values()],l => up(l)&&(CARE[l.b.k]?.price&&paidAs(CARE[l.b.k].does)===k?CARE[l.b.k].price:paidAs(CARE_OF[l.b.k]||"")===k?PRICE_[l.b.k]:0))*.045*fund(k)/100, pop = D.sum.pop; if(k==="school"){ const p = D.pupils||{want:0,got:0}; return {n:L.length,cost,need:p.want,has:sum(L,l => capOf(l,"places")),got:p.got}; } if(k==="aid"||k==="fire"||k==="guard"){ const a = S.care[k]; return {n:L.length,cost,need:k==="aid"?pop:0,has:k==="aid"?sum(L,l => capOf(l,"beds")):0,vans:sum(L,l => capOf(l,"vans")),mins:a.length?sum(a,v => v)/a.length:-1}; }
  if(k==="mend") return {n:L.length,cost,vans:sum(L,l => capOf(l,"vans"))}; if(k==="waste") return {n:L.length,cost,vans:sum(L,l => capOf(l,"vans")),left:[...S.lots.values()].filter(l => l.b?.bad.waste).length}; return {n:S.areas.size,cost:(sum([...S.lots.values()],l => up(l)&&l.use==="green"?l.w*l.d*.12:0)+S.things.size*.15+sum([...S.parts.values()],a => a.rules.green?areaOf(a.p)*.012:0)+sum([...S.areas.values()],a => areaOf(a.p)*.01))*fund("green")/100};
}
MINE_B.push("part"); system({k:"services",own:["fund"],fresh:() => ({v:1,fund:Object.fromEntries(FUNDED.map(k => [k,100])),sold:0,was:0}),month(){ const X = its("services"); X.was = X.sold; X.sold = 0; },
  mend(d){ const L = new Map(d.lots.map(l => [l.id,l])); for(const l of d.lots){ if(l.of!==undefined){ const p = L.get(l.of); if(!p?.b||p.of||l.use!=="annex"||!ANNEX[l.b?.k]) l.gone_ = 1; } else if(l.use==="annex") l.gone_ = 1; if(l.b?.part!==undefined&&!Number.isSafeInteger(l.b.part)) delete l.b.part; } if(d.lots.some(l => l.gone_)) d.lots = d.lots.filter(l => !l.gone_);
    const X = d.x.services; if(X===undefined) return; const ok = v => typeof v==="number"&&Number.isFinite(v)&&v>=0; if(!X||typeof X.fund!=="object"||!X.fund||!ok(X.sold)||!ok(X.was)) return void delete d.x.services; for(const k of FUNDED) if(!ok(X.fund[k])||X.fund[k]<50||X.fund[k]>150) X.fund[k] = 100; }});
