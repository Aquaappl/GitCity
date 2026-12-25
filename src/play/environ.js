// ───────── Noise, air, green, and what a place is worth ─────────
// A coarse grid of cells. Noise and green are worked out anew four times a day; the air (S.air, thousandths) moves slowly towards what the sources make of it, so that a place recovers over months after a works has gone
const ENV = 10, EN = SIZE*2/ENV, cellOf = (x,z) => clamp(floor((z+SIZE)/ENV),0,EN-1)*EN+clamp(floor((x+SIZE)/ENV),0,EN-1);
const spread = (a,x,z,v,r) => { const i0 = (x+SIZE)/ENV-.5, j0 = (z+SIZE)/ENV-.5; for(let j=max(0,ceil(j0-r));j<=min(EN-1,floor(j0+r));j++) for(let i=max(0,ceil(i0-r));i<=min(EN-1,floor(i0+r));i++){ const d = hypot(i-i0,j-j0)/r; if(d<1) a[j*EN+i] += v*(1-d)**2; } };
const readAt = (a,x,z) => { const u = clamp((x+SIZE)/ENV-.5,0,EN-1.001), v = clamp((z+SIZE)/ENV-.5,0,EN-1.001), i = floor(u), j = floor(v), f = u-i, g = v-j; return lerp(lerp(a[j*EN+i],a[j*EN+i+1],f),lerp(a[(j+1)*EN+i],a[(j+1)*EN+i+1],f),g); };
// Dirty air drifts with the wind: half stays around the source, the rest lies in puffs down the wind. WIND.now(): [x,z] of the direction it blows to, or null
const WIND = {}, plume = (a,x,z,v,r) => { const w = WIND.now?.(); if(!w) return spread(a,x,z,v,r); spread(a,x,z,v*.6,r); for(let k=1;k<4;k++) spread(a,x+w[0]*r*ENV*.46*k,z+w[1]*r*ENV*.46*k,v*[.42,.3,.18][k-1],r*(.86+.12*k)); };
// What systems add to the worth of a place: (l) => [key,points] or null
const WORTHS = [];
function environ(look){          // look: only to have the maps after opening a town; nothing that is saved moves
  const N = new Float32Array(EN*EN), A = new Float32Array(EN*EN), G = new Float32Array(EN*EN); for(const e of S.edges.values()){ const R = ROADS[e.k], cars = e.tr?e.tr.m[0]+e.tr.m[1]:0; if(R.rail) for(let s=4;s<e.len;s+=8){ const o = on(e,s); if(abs(o[0])<=SIZE&&abs(o[1])<=SIZE&&S.trains.size) spread(N,o[0],o[1],.13,2.4); } if(!R.lanes) continue; for(let s=4;s<e.len;s+=8){ const o = on(e,s); if(abs(o[0])>SIZE||abs(o[1])>SIZE||buriedAt(o[0],o[1],o[4])) continue; if(R.trees) spread(G,o[0],o[1],.16,1.7); spread(N,o[0],o[1],min(.34,(R.noise*.024+cars*.0014)*gain("hush",e)),2.2); spread(A,o[0],o[1],min(.12,cars*.0004),2.5); } }
  for(const l of S.lots.values()){ if(!up(l)||l.b.off) continue; const g = gear(l), w = USES[l.use].of==="work"?min(1,l.b.n/14):0; if(w){ spread(N,l.x,l.z,.09+.16*w,2.4); plume(A,l.x,l.z,(.03+.13*w)*(l.use==="depot"?.4:1),4.5); } if(g?.noise) spread(N,l.x,l.z,g.noise/55,3); if(g?.air) plume(A,l.x,l.z,g.air/65,7); if(care(l)?.does==="waste") plume(A,l.x,l.z,.35,4); if(l.use==="green") spread(G,l.x,l.z,.7,2.6); if(l.use==="mark") spread(G,l.x,l.z,.5,4); }
  const F = S.felled.size; if(D.wildAt!==F){ D.wildAt = F; D.wood = new Float32Array(EN*EN); for(let i=0;i<WOOD*WOOD;i++){ const t = !S.felled.has(i)&&wildTree(i); if(t) D.wood[cellOf(t.x,t.z)] += .05; } } for(let i=0;i<G.length;i++) G[i] += min(.5,D.wood[i]); for(const t of S.things.values()) if(THINGS[t.k].of==="tree") spread(G,t.x,t.z,.07,1.8); for(const a of S.areas.values()) if(a.k!=="crops"&&a.k!=="earth"){ const [x,z] = middle(a.p); spread(G,x,z,min(1.2,.25+areaOf(a.p)*.0016),2.2+Math.sqrt(areaOf(a.p))/14); }
  const landKey = S.land?D.ver+"l":"0"; if(!D.shore||D.shoreAt!==landKey){ D.shoreAt = landKey; D.shore = new Float32Array(EN*EN); for(let j=0;j<EN;j++) for(let i=0;i<EN;i++){ const x = (i+.5)*ENV-SIZE, z = (j+.5)*ENV-SIZE; if(isWet(x,z)) spread(D.shore,x,z,.22,4); } }
  if(S.air?.length!==EN*EN) S.air = Array(EN*EN).fill(0); for(let i=0;i<A.length&&!look;i++){ const w = clamp(A[i]-min(.18,G[i]*.12),0,1)*1000, v = S.air[i]; S.air[i] = rint(v+(w-v)*(w>v?.16:.09)); if(abs(w-S.air[i])<5) S.air[i] = rint(w); } const E_ = D.env = {noise:N,green:G,good:new Float32Array(EN*EN)}; for(const l of S.lots.values()){ const c = care(l); if(up(l)&&!l.b.off&&c?.reach) spread(E_.good,l.x,l.z,c.does==="guard"?.55:.7,c.reach/ENV); }
  if(!look){ let w = 0, n = 0; for(const l of S.lots.values()) if(up(l)&&l.b.r){ w += l.b.r*valueOf(l); n += l.b.r; } S.worth = n?rint(w/n*10)/10:40; }
}
const airAt = (x,z) => S.air.length?readAt(S.air,x,z)/1000:0, noiseAt = (x,z) => min(1,readAt(D.env.noise,x,z)), greenAt = (x,z) => min(1,readAt(D.env.green,x,z));
// What a place is worth, 0 to 100, and why
const served = id => { for(const l of S.lines.values()) if(l.rail&&l.n&&!l.freight&&l.stops.includes(id)) return true; return false; };
// A station with trains lifts what is around it
const nearRail = l => { let v = 0; for(const s of S.stops.values()) if(s.rail&&served(s.id)) v = max(v,1-hypot(s.x-l.x,s.z-l.z)/75); return v*15; };
function worth(l){ if(!D.env) environ(true); const p = [["v_base",44],["v_green",greenAt(l.x,l.z)*24],["v_shore",min(1,readAt(D.shore,l.x,l.z))*16],["v_town",min(1,readAt(D.env.good,l.x,l.z))*12],["v_station",nearRail(l)],["v_school",l.b?.sc?5:0],["v_care",partOf(l.x,l.z)?.rules.green?6:0],["v_noise",-noiseAt(l.x,l.z)*30],["v_air",-airAt(l.x,l.z)*44],["v_trouble",l.b?-min(24,Object.keys(l.b.bad).filter(k => k!=="job"&&k!=="staff").length*9):0],...WORTHS.map(f => f(l)).filter(Boolean)]; return {v:clamp(rint(sum(p,q => q[1])),0,100),why:p.filter(q => abs(q[1])>=1)}; }
const valueOf = l => worth(l).v;

// ── Districts with rules of their own. S.parts: {id,name,p: outline,rules: {low,keep,quiet,green}}
const PART_OPTS = {floors:[3,5,8,12],kind:["e","j","u"],pal:["plaster","brick","white","stone","harbour","timber"],park:[0,1,2,3,4]};   // what else a district may ask for: floors at most, style of new houses, colours, dollars an hour for a parked car
const highest = a => { let v = a?.rules.low?2:10; const f = a?.o?.floors; if(f) while(v>1&&FLOORS_[v]>f) v--; return v; };   // the highest level that may be built
const RULES = ["low","keep","quiet","green"];      // nothing higher than now allowed for houses, nothing is rebuilt, no lorries passing through, more care for streets and plants
const partOf = (x,z) => { for(const a of S.parts.values()) if(within(x,z,a.p)) return a; return null; };
function setPart(p,name){ if(S.parts.size>=40) return no("few"); const r = planArea("lawn",p.map(q => q)); if(r.err==="crossed"||r.err==="few"||r.err==="small"||r.err==="edge") return r; const id = newId(); S.parts.set(id,{id,name:name.slice(0,40),p:p.map(q => q.map(r2)),rules:{}}); D.quiet = null; return {ok:true,id}; }
const namePart = (id,name) => { const a = S.parts.get(id); if(!a) return no("gone"); S.parts.set(id,{...a,name:name.slice(0,40)}); return {ok:true}; }, dropPart = id => { if(!S.parts.delete(id)) return no("gone"); D.quiet = null; return {ok:true}; };
const setRule = (id,k,v) => { const a = S.parts.get(id); if(!a) return no("gone"); S.parts.set(id,{...a,rules:{...a.rules,[k]:v||undefined}}); D.quiet = D.slowed = null; return {ok:true}; };
const kept_ = a => !!(a?.rules.keep||a?.rules.heritage);
const setOpt = (id,k,v) => { const a = S.parts.get(id); if(!a||!Object.hasOwn(PART_OPTS,k)||v!==null&&!PART_OPTS[k].includes(v)) return no("gone"); const w = {...a.o,[k]:v}, o = Object.fromEntries(Object.keys(PART_OPTS).filter(q => w[q]!==undefined&&w[q]!==null).map(q => [q,w[q]])); const n = {...a,o}; if(!Object.keys(o).length) delete n.o; S.parts.set(id,n); if(k==="pal") partLook(n); return {ok:true}; };
const partLook = a => { const [x,z,m] = middle(a.p); touch("s",x,z,m+8); };
// Roads lorries keep off unless they have business there
const quietRoads = () => { if(D.quiet&&D.quietAt===D.ver) return D.quiet; D.quietAt = D.ver; D.quiet = new Set(); const L = [...S.parts.values()].filter(a => a.rules.quiet); if(L.length) for(const e of S.edges.values()){ const o = on(e,e.len/2); if(L.some(a => within(o[0],o[1],a.p))) D.quiet.add(e.id); } return D.quiet; };
function partSums(a){ const o = {pop:0,jobs:0,empty:0,built:0,value:0,tax:0,noise:0}; for(const l of S.lots.values()){ if(!up(l)||!within(l.x,l.z,a.p)) continue; o.built++; o.pop += l.b.r; o.jobs += l.b.n; if(isHome(l)) o.empty += room(l)-l.b.r; const v = valueOf(l); o.value += v; o.noise += noiseAt(l.x,l.z); o.tax += (gone(l)*WAGE*S.tax.home+l.b.n*PROFIT*S.tax.trade)/1e4; } if(o.built){ o.value /= o.built; o.noise /= o.built; } return o; }

// ── Once a month: good places are built up, bad ones that stand empty come down. Both need several months in a row, at limits that lie apart, so that nothing swings
function renew(){
  if(free()&&S.opts.grow===false) return; const W_ = D.want, able = []; let gone_ = false; for(const l of S.lots.values()){ const b = l.b; if(!up(l)||l.hand||l.pin||!USES[l.use].lv) continue; const q = partOf(l.x,l.z), v = valueOf(l), lv = USES[l.use].lv, of = USES[l.use].of, top = min(highest(q),lv[0]+rint((lv[1]-lv[0])*clamp((v-28)/40,0,1))); const full_ = isHome(l)?b.r>=room(l)*.9:b.n>=jobs(l)*.6;
    if(v>=48-clamp(W_[of]?.n/(D.sum.pop+20)*40,0,12)&&b.v<top&&full_&&(!b.biz||b.biz.good>=2)&&W_[of]?.n>2&&!shut(l)&&!kept_(q)) b.up = (b.up||0)+1; else delete b.up; if(b.up>=3) able.push(l); if(!b.r&&!b.n&&(v<26||b.bad.road)&&!kept_(q)) b.down = (b.down||0)+1; else delete b.down; if(b.down>=5){ empty(l); l.b = null; touch("l",l.x,l.z,l.w+4); D.count++; gone_ = true; } }
  let n = 1+floor(D.sum.built*.025); while(n-->0&&able.length){ const l = able.splice(floor(rand()*able.length),1)[0], v = l.b.v, moved = l.b.r; empty(l); S.waiting = (S.waiting||0)+moved; start(l,v+1+(rand()<.4?1:0)); D.homes = D.shops = null; gone_ = true; } if(gone_) startTraffic(true);
}
// ── Loans. Paid back in equal parts every month
const LOANS = [{sum:12000,n:24,rate:6},{sum:35000,n:36,rate:7},{sum:90000,n:60,rate:8}], RESCUE = {sum:20000,n:60,rate:9};
const partPay = L => { const i = L.rate/1200, c = L.sum*100; return ceil(c*i/(1-(1+i)**-L.n)); };   // cents a month
const mayRescue = () => S.money<0&&!S.loans.some(l => l.rescue);
function takeLoan(k){ const L = k==="rescue"?RESCUE:LOANS[k]; if(!L||free()) return no("gone"); if(k==="rescue"?!mayRescue():S.loans.filter(l => !l.rescue).length>=3) return no("loans"); S.loans.push({left:L.sum*100,pay:partPay(L),rate:L.rate,n:L.n,...(k==="rescue"&&{rescue:true})}); book("loan",L.sum*100); return {ok:true,final:true}; }
function payLoans(){ for(const l of S.loans){ const i = rint(l.left*l.rate/1200), a = min(l.pay-i,l.left); book("interest",-i); book("repay",-a); l.left -= a; l.n--; } S.loans = S.loans.filter(l => l.left>0); }
function endLoan(i){ const l = S.loans[i]; if(!l) return no("gone"); if(S.money<l.left) return no("money",{cost:l.left/100}); book("repay",-l.left); S.loans.splice(i,1); return {ok:true,final:true}; }

// ── The chronicle: what happened when. Goals of different kinds, each with a gift from the region. S.story: [[tick,key,number]]
const blackMonths = () => { let n = 0; for(let i=S.books.length;i--;){ const b = S.books[i]; if(b.close-b.open+(b.build?-b.build:0)-(b.loan||0)>0) n++; else break; } return n; };
const GOALS = {first:[() => D.sum.pop>=1,0],p100:[() => D.sum.pop>=100,3000],p500:[() => D.sum.pop>=500,6000],p1500:[() => D.sum.pop>=1500,12000],p5000:[() => D.sum.pop>=5000,30000],bridge:[() => [...S.edges.values()].some(e => !e.lock&&e.p.some((p,i) => isWet(...p)&&e.y[i]>0)&&D.link.has(e.a)),2500],black:[() => blackMonths()>=6&&D.sum.pop>60,4000],power:[() => D.sum.pop>150&&D.grid&&D.grid.power.need>300&&D.grid.power.bought<1&&!D.grid.power.short,4000],school:[() => D.sum.pop>200&&D.pupils&&D.pupils.got>=D.pupils.want*.95,3500],park:[() => (S.care.visits||0)>=60,2500],green:[() => D.sum.pop>300&&D.env&&meanOf(l => l.b.r?greenAt(l.x,l.z):null)>.45,5000],quiet:[() => S.tick>DAY*12&&D.sum.pop>400&&D.env&&meanOf(l => l.b.r?noiseAt(l.x,l.z):null)<.16,5000],feet:[() => { const j = S.move.last; return j&&j.foot+j.made>120&&j.foot>j.made; },4000]};
const meanOf = f => { let n = 0, s = 0; for(const l of S.lots.values()) if(up(l)){ const v = f(l); if(v!==null){ s += v; n++; } } return n?s/n:0; };
const tell = (k,n=0) => { S.story.push([S.tick,k,rint(n)]); if(S.story.length>400) S.story.splice(1,1); };
function goals(){ for(const k in GOALS) if(!S.goals.includes(k)&&GOALS[k][0]()){ S.goals.push(k); tell(k,D.sum.pop); if(!free()&&GOALS[k][1]) book("gifts",GOALS[k][1]*100); event("goal",k); } }
EVENTS.push((k,l) => { if(k==="burnt") tell("burnt",l.id); });
