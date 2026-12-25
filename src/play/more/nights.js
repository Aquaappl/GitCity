// ───────── The evening: restaurants, cinemas, halls and festivals after work ─────────
// S.x.nights = {v,was: {n: people who were out,far: [plot,people] of the fullest places,loud: residents beside them},hist: people out, one number a month}. b.eve: people since noon, b.eved: those of the last evening, b.early: it closes at ten
// How much a place draws in the evening
const EVE = {"restaurant with a terrace":1.4,"cinema":2.6,"covered market hall":.7,"row of shops":.22,"Concert hall":4,"Market hall":1.1,"Festival ground":0,"Exhibition hall":.3}, EVE_FAR = 230;
// What a guest leaves at a place in the evening besides goods, dollars. One evening stands for a month of them
const TICKET = {"cinema":60,"restaurant with a terrace":22};
const drawOf = l => { if(!openFor(l)) return 0; const k = l.b.k, party = S.x?.guests?.event&&eventOn()&&eventPlace()===l; const v = party?6:EVE[k]??(l.use==="mixed"?.16:0); return v&&jobs(l)&&!party?v*min(1,.25+l.b.n/jobs(l)):v; };
const earlyAt = l => !!(l.b.early||S.parts.size&&partOf(l.x,l.z)?.rules.early);
function nightSpots(){ const key = [D.count,D.ver,S.tick].join(); if(D.eveAt===key) return D.eveL; const L = []; for(const l of S.lots.values()){ const v = drawOf(l); if(v) L.push({l,v:v*(earlyAt(l)?.72:1)*gain("eve",l)}); } D.eveAt = key; return D.eveL = L; }
const pull_ = (x,z,q) => { const d = hypot(q.l.x-x,q.l.z-z); return d>EVE_FAR?0:q.v*60/(45+d); };
// One of the places near, the livelier and nearer the more often
function nightPlace(x,z,salt){ const L = nightSpots(); let best = null; for(const q of L){ const v = pull_(x,z,q)*(.3+hash(q.l.id*5+salt,241)); if(v&&(!best||v>best.v)) best = {v,l:q.l}; } return best?.l; }
const eveSky = () => { const w = weatherAt(S.tick); return (1-.45*w.rain)*(hazOn("storm")||hazOn("flood")?.2:1)*(S.x?.hazards?.snow>4?.6:1); };
// The share of a home that goes out on an evening
const eveShare = l => { let v = 0; for(const q of nightSpots()) v += pull_(l.x,l.z,q); if(!v) return 0; const money = l.b.f&&!free()?clamp(.75+purse(l).head/50,.5,1.25):1, fear = S.x?.watch&&!free()?1-.4*min(1,fearAt(l)/2):1; return .19*v/(v+2.4)*money*fear; };
TRIPS.push((l,add,some,day,PER) => { if(!l.b.r||!isHome(l)) return; const p = eveShare(l)*eveSky()*(weekend_(day)?1.35:1); if(!p) return; const n = max(2,PER); for(let i=0,k=some(l.b.r*p/n,l.id,242);i<k;i++){ const t = nightPlace(l.x,l.z,l.id*7+i*31+day); if(t) add(17.8+3*hash(l.id*5+i+day,243),l.id,t.id,min(l.b.r,n),"night"); } });
EVENTS.push((what,c) => { if(what!=="trip"||c?.k!=="night"||!S) return; const l = lot(c.to), from = lot(c.from); if(!l?.b) return; l.b.eve = (l.b.eve||0)+c.n; const h = S.tick%DAY/HOUR, till = earlyAt(l)?22:23.4; insertPlan([S.tick+rint(clamp(1.1+1.4*hash(c.id||S.tick,244),.3,max(.3,till-h))*HOUR),c.to,c.from,c.n,"home"]); if(from?.b&&isHome(from)) keep_(from,"fun",100);
  if(free()) return; if(USES[l.use]?.of==="shop"){ const b = bizOf(l), n = min(b.s[0],c.n*.55); b.s[0] = r2(b.s[0]-n); b.m.in += n*PRICE.sale; b.m.buy += n*b.q[0]; b.m.sold += n; its("firms").flow.home += n; b.m.in += c.n*(TICKET[l.b.k]||0); } else if(l.use==="civic"&&SIGHT[l.b.k]?.fee) book("guests",rint(c.n*SIGHT[l.b.k].fee*40)); });
// How loud it is at a home for those who want to sleep: people at the places beside it
const eveNoise = l => { let v = 0; for(const q of nightSpots()){ const n = q.l.b.eved||0; if(n) v += n/55*(earlyAt(q.l)?.35:1)*(1-ramp(hypot(q.l.x-l.x,q.l.z-l.z),12,46)); } return min(1.5,v); };
FEELS.push((l,add) => { if(!l.b.r) return; const L = nightSpots(); if(!L.length) return; const s = eveShare(l), v = eveNoise(l); if(s>.03) add("m","evening",4*ramp(s,.02,.1),rint(s*1000)/10,"%"); if(v>.15) add("m","nightnoise",-6*min(1,v),v,""); });
const setEarly = (id,on_) => { const l = lot(id); if(!l?.b||!drawOf(l)) return no("gone"); on_?l.b.early = true:delete l.b.early; D.eveAt = ""; return {ok:true}; };
const disturbed = () => sum(lived(),l => eveNoise(l)>.35?l.b.r:0);
// At noon the last evening is counted
function nightsDay(){ if(S.tick%DAY!==12*HOUR) return; const L = [...S.lots.values()].filter(l => l.b&&(l.b.eve||l.b.eved)); if(!L.length&&!S.x?.nights) return; const X = its("nights"); let n = 0; for(const l of L){ const v = l.b.eve||0; if(v) l.b.eved = v; else delete l.b.eved; delete l.b.eve; n += v; } X.was = {n,far:L.filter(l => l.b.eved).sort((a,b) => b.b.eved-a.b.eved||a.id-b.id).slice(0,3).map(l => [l.id,l.b.eved]),loud:disturbed()}; X.hist.push(n); if(X.hist.length>24) X.hist.shift(); }
MINE_B.push("early"); system({k:"nights",talk:["evening","nightnoise"],fresh:() => ({v:1,was:null,hist:[]}),hour:nightsDay,
  mend(d){ const ok = v => typeof v==="number"&&Number.isFinite(v)&&v>=0; for(const l of d.lots) if(l.b){ for(const k of ["eve","eved"]) if(l.b[k]!==undefined&&!ok(l.b[k])) delete l.b[k]; if(l.b.early!==undefined&&l.b.early!==true) delete l.b.early; } const X = d.x.nights; if(X===undefined) return; if(!X||!Array.isArray(X.hist)) return void delete d.x.nights; X.hist = X.hist.filter(ok).slice(-24); const w = X.was; if(w!==null&&!(w&&ok(w.n)&&ok(w.loud)&&Array.isArray(w.far)&&w.far.every(q => Array.isArray(q)&&ok(q[0])&&ok(q[1])))) X.was = null; }});
