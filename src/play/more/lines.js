// ───────── Timetables, depots, fares, trams ─────────
// S.x.lines = {v,fare: percent of the usual fare}. S.lines: a, z, rush, tram, see transit.js
Object.assign(ROADS,{
  tramway:  {hw:3.15,lanes:2,v:.5,r:9,cost:58,care:.95,side:.95,noise:1.8,kind:8,grade:.075,big:1,at:[.85,2.28],tram:1},
  tramstreet:{hw:1.65,lanes:1,v:.38,r:5.5,cost:36,care:.6,side:.85,noise:1,kind:1,grade:.075,rank:70,tram:1}
});
const DEPOTS = {"Bus depot":{does:"busdepot",n:14,price:8800},"Tram depot":{does:"tramdepot",n:12,price:12500}}; for(const k in DEPOTS) CARE[k] = {does:DEPOTS[k].does,price:DEPOTS[k].price};
// Which depot each line belongs to: the nearest with room for all its vehicles, in the order of the lines. A tram needs tracks as far as its gate
function depots(){
  const key = [D.ver,D.count,[...S.lines.values()].map(l => [l.id,l.n,l.rush||0,l.stops[0]]).join(";")].join("|"); if(D.depotAt===key) return D.depots; D.depotAt = key; const M = D.depots = new Map(), left = new Map(), L = [...S.lots.values()].filter(l => up(l)&&l.e&&!l.b.off&&DEPOTS[l.b.k]); for(const l of L) left.set(l.id,DEPOTS[l.b.k].n);
  for(const l of [...S.lines.values()].sort((a,b) => a.id-b.id)){ if(l.rail||l.of) continue; const n = l.n+(l.rush||0), s = stopPlace(l.stops[0]), does = l.tram?"tramdepot":"busdepot"; if(!s) continue; let best = null; for(const p of L){ if(DEPOTS[p.b.k].does!==does||left.get(p.id)<min(n,1)) continue; const d = hypot(p.x-s.x,p.z-s.z)+(left.get(p.id)<n?1e4:0); if(best&&d>=best.d) continue; if(l.tram&&!route(p,s,0,"tram")) continue; best = {d,p}; } if(best){ M.set(l.id,best.p.id); left.set(best.p.id,left.get(best.p.id)-n); } } D.depotLeft = left; return M;
}
DEPOT.of = l => { const id = depots().get(l.id), p = id&&lot(id); return p?.b&&up(p)?p:null; };
onGain("linecost",l => l.rail||l.of?1:depots().has(l.id)?.8:1); onGain("fare",() => (S.x?.lines?.fare??100)/100);
const setFare = v => { its("lines").fare = clamp(rint(v/10)*10,0,200); return {ok:true}; };
// First and last hour, further vehicles in the rush hours
const setTimes = (id,o) => { const l = S.lines.get(id); if(!l) return no("gone"); const a = clamp(rint(o.a??firstOf(l)),0,22), z = clamp(rint(o.z??lastOf(l)),a+2,24), rush = clamp(rint(o.rush??(l.rush||0)),0,10); return setLine(id,{a,z,rush}); };
system({k:"lines",own:["fare"],fresh:() => ({v:1,fare:100}),mend(d){ for(const l of d.lines){ for(const [k,a,b] of [["a",0,22],["z",2,24],["rush",0,10]]) if(l[k]!==undefined&&!(Number.isInteger(l[k])&&l[k]>=a&&l[k]<=b)) delete l[k]; if(l.a!==undefined&&(l.z??23)-l.a<2){ delete l.a; delete l.z; } l.tram?l.tram = true:delete l.tram; } for(const c of [...d.cars,...d.queue]) if(c.k==="bus"){ if(c.dep!==undefined&&!Number.isSafeInteger(c.dep)) delete c.dep; if(c.tram) c.tram = 1; } const X = d.x.lines; if(X!==undefined&&!(X&&typeof X.fare==="number"&&X.fare>=0&&X.fare<=200)) delete d.x.lines; const R = d.x.lines?.ride; if(R!==undefined&&!(R&&Number.isSafeInteger(R.at)&&Array.isArray(R.t)&&R.t.length<=400&&R.t.every(q => Array.isArray(q)&&q.length>2&&q.length<130&&q.every(v => typeof v==="number"&&Number.isFinite(v)&&v>=0)&&d.lines.find(l => l.id===q[0])?.stops.length===q.length-3))) delete d.x.lines.ride; }});
