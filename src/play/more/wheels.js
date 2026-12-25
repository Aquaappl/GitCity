// ───────── Bicycles and taxis ─────────
// Somebody on a bicycle is a walker with c.bike: the same ways, three times as fast. Roads with `cycle` have a lane for them
// S.x.wheels = {v,day: {bike,taxi: rides today},was}
Object.assign(ROADS,{cycle:{hw:2.35,lanes:1,v:.38,r:5,cost:21,care:.27,side:.75,noise:.9,kind:20,grade:.12,rank:60,cycle:1,at:[.78]},bikeway:{hw:.95,lanes:0,v:0,r:2,cost:8,care:.07,side:.12,noise:0,kind:21,grade:.16,cycle:1}});
const BIKE_FAR = 330, TAXIS = {"Taxi office":{n:8,price:3600}}; CARE["Taxi office"] = {does:"taxi",vans:8,price:3600};
// How pleasant a way is on a bicycle, 0 to 1
const rideOn = e => { const R = ROADS[e.k]; return R.cycle||!R.lanes||R.calm?1:R.big?.12:e.k==="lane"?.75:.42; };
const hiresNear = l => { for(const id of D.things.near(l.x,l.z,34)) if(S.things.get(id).k==="hire") return true; return false; };
WHEELS.push({soon:1,go(A,B,n,k,car){
  if(k==="goods"||n>2||B.id<0||hypot(A.x-B.x,A.z-B.z)>BIKE_FAR||hypot(A.x-B.x,A.z-B.z)<26) return false; const H = isHome(A)?A:B, h = hash(H.id*7+(H===A?B.id:A.id),141); if(h>.62) return false; const f = footRoute(A,B); if(!f||f.len>BIKE_FAR*1.35) return false; const good = sum(f.r,r => { const e = edge(abs(r)); return rideOn(e)*e.len; })/max(1,sum(f.r,r => edge(abs(r)).len)), winter = [5,4,2,0,0,0,0,0,0,1,3,5][month()%12]*.045; const has = .06+.4*good**1.6+(hiresNear(A)&&hiresNear(B)?.2:0)-winter*(.5+good*.5)-(climateCold()?.05:0); if(h>has*gain("ride")) return false;
  const t = f.len/(PACE*3.1)+30; if(t>car*1.6+230) return false; setWalk(A,B,n,k,f); [...S.walks.values()].at(-1).bike = 1; S.move.now.foot--; const X = its("wheels"); X.day.bike += n; return true;
}});
const climateCold = () => ["cold","alpine","arctic"].includes(S.climate);
// A taxi comes from its office to the door, takes people without a car of their own where they want to go, and drives home
WHEELS.push({go(A,B,n,k){ if(free()||B.id<0) return false; const H = isHome(A)?A:B; if(!isHome(H)||ownsCar(H)||hypot(A.x-B.x,A.z-B.z)<70||hash(A.id*5+B.id+S.tick%11,142)>.7) return false; const out = vansOut(); let best = null; for(const s of stations("taxi")){ if((out.get("taxi"+s.id)||0)>=capOf(s,"vans")) continue; const d = hypot(s.x-A.x,s.z-A.z); if(!best||d<best.d) best = {d,s}; } if(!best) return false; const ok = sendVan("taxi",best.s.id,A.id,best.s.id,{fare:[A.id,B.id,n,k,S.tick]}); return ok; }});
EVENTS.push((what,c) => { if(what!=="visit"||c.k!=="taxi") return; const back = at => sendVan("taxi",at,lot(c.base)?.b?c.base:0,c.base,{home:1}), q = c.fare; if(!Array.isArray(q)) return void back(c.to); const [from,to,n,k,t] = q; if(c.to===from&&!c.on){ if(!lot(to)?.b||!sendVan("taxi",from,to,c.base,{fare:q,on:1})){ S.move.now.none++; event("none",{from,to,k,n}); back(c.to); } return; } arrived({id:c.id,from,to,n,k,t}); const X = its("wheels"); X.day.taxi += n; book("taxi",95*n); back(c.to); });
BOOKS.push("taxi");
// Getting about without a car: is there anything within reach?
const canRide = l => { for(const s of S.stops.values()) if(!s.out&&hypot(s.x-l.x,s.z-l.z)<(s.rail?95:s.of?TIMED[s.of].reach:FOOT)&&[...S.lines.values()].some(q => q.n>0&&q.stops.includes(s.id))) return true; return false; };
FEELS.push((l,add) => { if(free()||!l.b.r||D.sum.pop<260||ownsCar(l)) return; const bus = canRide(l), taxi = stations("taxi").length>0; add("m","mobile",bus?1.8:taxi?-.6:-3,bus?0:taxi?1:2,"mobile"); });
system({k:"wheels",talk:["mobile"],fresh:() => ({v:1,day:{bike:0,taxi:0},was:{bike:0,taxi:0}}),day(){ const X = its("wheels"); X.was = X.day; X.day = {bike:0,taxi:0}; },
  mend(d){ const ok = v => typeof v==="number"&&Number.isFinite(v)&&v>=0; for(const c of d.walks) if(c.bike) c.bike = 1; for(const c of [...d.cars,...d.queue]) if(c.k==="taxi"&&c.fare!==undefined&&!(Array.isArray(c.fare)&&c.fare.length===5&&Number.isSafeInteger(c.fare[0])&&Number.isSafeInteger(c.fare[1])&&ok(c.fare[2])&&typeof c.fare[3]==="string"&&ok(c.fare[4]))) delete c.fare; const X = d.x.wheels; if(X===undefined) return; if(!X||![X.day,X.was].every(q => q&&ok(q.bike)&&ok(q.taxi))) delete d.x.wheels; }});
