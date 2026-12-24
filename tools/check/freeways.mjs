// Where the freeways of real cities end: every end is built as something, and cars can drive there.
// Usage: node freeways.mjs <repo folder> <three folder> [seeds] [towns]
import {boot} from "./host.mjs";
const [repo, three, seeds = "4242,77", towns] = process.argv.slice(2);
const X = await boot({width: 1280, height: 720, html: repo + "/dist/index.html", three});
const kinds = {}; let bad = 0, steep = 0;
for(const seed of seeds.split(",")) for(const k of towns ? towns.split(",") : X("Object.keys(cityMeta).filter(k=>CITY[k]().real)")){
  X(`openCity(${JSON.stringify(k)},${seed},0);0`);
  const r = JSON.parse(X(`(()=>{
    const no = [], C = W.C, T = [0,0,0,0], ends = W.ends, streets = W.edges.filter(e => e.at<Infinity), name = e => C.hw.indexOf(e.h)+"-"+e.q+" "+e.how;
    const under = (x,z) => { let d = 9; for(const e of streets){ if(abs(e.p[0][0]-x)>e.len+20||abs(e.p[0][1]-z)>e.len+20) continue; d = min(d,lineD(x,z,e.p)-e.hw); } return d; };
    const home = (x,z,r) => W.lots.find(l => { const a = x-l.x, b = z-l.z, c = cos(l.rot), s = sin(l.rot); return hypot(max(0,abs(a*c-b*s)-l.w/2),max(0,abs(a*s+b*c)-l.d/2))<r; });
    // every line that stops inside the scene has an end
    for(const h of C.hw) if(!h.closed) for(const q of [0,1]){ const p = h.p[q?h.p.length-1:0]; if(hypot(p[0],p[1])<640&&!ends.some(e => e.h===h&&e.q===q)) no.push("freeway "+C.hw.indexOf(h)+" stops at "+p.map(Math.round)); }
    for(const e of ends){ if(e.how==="wall") no.push(name(e)+": no way on");
      if(e.how==="street"){ if(e.grade>.205) no.push(name(e)+": "+(e.grade*100).toFixed(0)+"% steep"); if(e.at!==max(e.inn.e.at,e.out.e.at)) no.push(name(e)+": opens at "+e.at+", its street at "+e.inn.e.at);
        e.line.forEach(([x,z,y,w],i) => { if(i>2&&y<3.3&&under(x,z)<w-.4&&hypot(x-e.hub[0],z-e.hub[1])>8) no.push(name(e)+": "+y.toFixed(1)+" above a street"); if(home(x,z,w-.1)) no.push(name(e)+": a house on the way down"); });
        if(!W.ramps.some(r => r.at>=e.at&&r.to.e===e.out.e)) no.push(name(e)+": nobody comes down"); if(!(e.inn.e.exits||[]).some(x => x.r.at>=e.at)) no.push(name(e)+": nobody goes up"); }
      if(e.how==="join"&&e.sides.some(s => s.edge.some(([x,z]) => home(x,z,.1)))||e.how==="bend"&&e.line.some(([x,z]) => home(x,z,min(e.h.h,e.to.h.h)-.1))) no.push(name(e)+": a house in the way"); }
    // no freeway comes closer to a landmark than it was laid out
    const laid = CITY[${JSON.stringify(k)}]().hw; for(const m of W.marks){ const d = l => min(...l.map(h => lineD(m.x,m.z,h.p)-(h.h||5.5))), now = d(C.hw); if(now<min((m.r||18)+6,d(laid)-3)) no.push(m.name.split("|")[0]+": a freeway at "+now.toFixed(0)+", laid out at "+d(laid).toFixed(0)); }
    // lanes: no gap except for the one jump beyond the horizon, always on a freeway
    const on = (x,z) => C.hw.some(h => lineD(x,z,h.p)<h.h)||ends.some(e => e.line&&lineD(x,z,e.line)<6||e.sides&&hypot(e.sides[0].edge[6][0]-x,e.sides[0].edge[6][1]-z)<34);
    W.paths.forEach(([p],n) => { let far = 0; for(let i=1;i<p.p.length;i++){ const a = p.p[i-1], b = p.p[i], c = p.p[i+1], d = hypot(b[0]-a[0],b[2]-a[2]); if(d>45){ if(far++||hypot(a[0],a[2])<600) no.push("lane "+n+" jumps "+d.toFixed(0)+" at "+[a[0],a[2]].map(Math.round)); continue; }
      if(c&&d>.05&&hypot(c[0]-b[0],c[2]-b[2])<45&&hypot(c[0]-b[0],c[2]-b[2])>.05){ const t = ((b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2]))/d/hypot(c[0]-b[0],c[2]-b[2]); if(t<-.2&&!C.hw.some(h => h.p.some((p,i) => i&&i<h.p.length-1&&hypot(p[0]-b[0],p[1]-b[2])<12&&(p[0]-h.p[i-1][0])*(h.p[i+1][0]-p[0])+(p[1]-h.p[i-1][1])*(h.p[i+1][1]-p[1])<.8*hypot(p[0]-h.p[i-1][0],p[1]-h.p[i-1][1])*hypot(p[0]-h.p[i+1][0],p[1]-h.p[i+1][1])))&&ends.some(e => e.how!=="on"&&hypot(e.h.p[e.q?e.h.p.length-1:0][0]-b[0],e.h.p[e.q?e.h.p.length-1:0][1]-b[2])<30)) no.push("lane "+n+" turns back at "+[b[0],b[2]].map(Math.round)); } if(hypot(b[0],b[2])<330&&!on(b[0],b[2])) no.push("lane "+n+" leaves the road at "+[b[0],b[2]].map(Math.round)); } });
    // before a way down opens nobody is on it
    for(const r of W.ramps) if(r.at>0){ rebuild(r.at-1,1,r.at-1); setFleet(r.at-1,40); for(let i=0;i<3;i++) drive(i,.1); if(fleet.some(c => c.e===r&&c.x!==null)) no.push("cars on a closed way down at step "+(r.at-1)); }
    return JSON.stringify({no:[...new Set(no)],how:ends.map(e => e.how),grade:max(0,...ends.map(e => e.grade||0))}); })()`));
  r.how.forEach(h => { if(h!=="bent") kinds[h] = (kinds[h]||0)+1; }); steep = Math.max(steep,r.grade); bad += r.no.length;
  for(const t of r.no) console.log(`${k} ${seed}: ${t}`);
}
console.log(`ends: ${Object.entries(kinds).map(([k,n]) => `${n} ${k}`).join(", ")}; steepest ${(steep*100).toFixed(1)}%; ${bad} problems`); process.exit(bad?1:0);
