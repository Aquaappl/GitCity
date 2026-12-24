// Street traffic: how often vehicles run into each other, and how long they stand still.
// Bodies are rectangles with a direction; one contact counts from the first touch to the last.
// Usage: node traffic.mjs <repo folder> <three folder> [town:seed,...] [seconds]
import {boot} from "./host.mjs";
const [repo, three, list = "tokyo:4242,harbor:4242,london:77,plains:77", secs = "120"] = process.argv.slice(2);
const X = await boot({width: 1280, height: 720, html: repo + "/dist/index.html", three}); let bad = 0;
for(const item of list.split(",")){
  const [town, seed] = item.split(":"); X("{ let q = 7; Math.random = () => (q = (q*1664525+1013904223)>>>0)/4294967296; }");   // the same choices every time
  X(`openCity(${JSON.stringify(town)},${seed},0); town.at(1); setFleet(target(),60); 0`);
  const r = JSON.parse(X(`(()=>{
    const len = c => c.big?1.66:W.life&&c.k%16===0?1.7:.82, wide = c => c.big?.55:W.life&&c.k%16===0?.45:.4, streets = fleet.filter(c => !c.p), out = {junction:0,other:0,still:0,far:0};
    const touch = (a,b) => { for(const p of [a,b]) for(const o of [0,PI/2]){ const x = sin(p.r+o), z = cos(p.r+o), h = v => len(v)*abs(sin(v.r)*x+cos(v.r)*z)+wide(v)*abs(cos(v.r)*x-sin(v.r)*z); if(abs((a.x-b.x)*x+(a.z-b.z)*z)>h(a)+h(b)-.04) return false; } return true; };
    const last = new Map(), place = new Map(); let t = 1000, n = 0;
    for(let i=0;i<${secs}*10+50;i++){ t += .1; drive(t,.1); if(i<50) continue; const g = new Grid(5);
      for(const c of streets){ if(c.e.up||c.x===null) continue; for(const b of g.at(c.x,c.z)) if(touch(c,b)){ const k = min(c.k,b.k)*1000+max(c.k,b.k); if(!(t-last.get(k)<.65)) out[c.e.way||b.e.way?"junction":"other"]++; last.set(k,t); } g.add(c.x,c.z,3,c);
        const p = place.get(c); if(!p||p[0]!==c.e||abs(p[1]-c.s)>.02) place.set(c,[c.e,c.s,t]); else out.still = max(out.still,t-p[2]); } }
    return JSON.stringify(out); })()`));
  const per = r.junction/secs*60, ok = per<35&&r.still<100; if(!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${item}: ${per.toFixed(1)} contacts a minute at junctions, ${(r.other/secs*60).toFixed(1)} elsewhere, longest standstill ${r.still.toFixed(0)} s`);
}
console.log(`${bad} problems`); process.exit(bad ? 1 : 0);
