// Lays out and draws every town without a browser, with the real three.js maths. Needs the three package (only its files, no other packages).
// Usage: node towns.mjs <repo folder> <three folder> [width] [town ...]
import {boot} from "./host.mjs"; import {join} from "node:path";
const [repo, three, width = "1280", ...only] = process.argv.slice(2), X = await boot({html: join(repo, "dist/index.html"), three, width: +width}); let bad = 0; const t0 = performance.now();
X("globalThis.lost=new Map(); { const P=Inst.prototype.put; Inst.prototype.put=function(...a){ if(this.n>=this.cap) lost.set(this,(lost.get(this)||0)+1); return P.apply(this,a); }; }");
for(const k of only.length ? only : X("Object.keys(cityMeta)")) for(const f of [.1, 1]){
  X(`lost.clear(); openCity(${JSON.stringify(k)},4242,0); town.at(${f}); setHour(21); for(let i=0;i<20;i++) drive(i*.5,.1)`);
  const r = X("(()=>{let nan=0,n=0;W.root.traverse(o=>{if(o.isInstancedMesh){const a=o.instanceMatrix.array;for(let i=0;i<o.count*16;i++){n++;if(!Number.isFinite(a[i]))nan++}}else if(o.geometry?.attributes.position){for(const v of o.geometry.attributes.position.array)if(!Number.isFinite(v))nan++}});return {nan,n:n/16,lost:[...lost.values()].reduce((a,b)=>a+b,0),pop,built,open:W.edges.filter(e=>e.at<=shown).length}})()");
  if(r.nan || r.lost || !(r.pop > 0) || !r.built || !r.open){ bad++; console.error(`${k} at ${f}: ${JSON.stringify(r)}`); }
}
console.log(`${bad} problems, ${((performance.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
