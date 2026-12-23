// Every town that people have grown stands on its layout: the same seed has to give the same lots, in the same order, on the same streets.
// Compares all towns with the fingerprints in layouts.json. A town that differs would change under its visitors.
// Usage: node layout.mjs <repo folder> <three folder> [--write]   (--write stores new fingerprints; only for a change that is meant to rebuild the towns)
import {boot} from "./host.mjs"; import {createHash} from "node:crypto"; import {existsSync, readFileSync, writeFileSync} from "node:fs"; import {join} from "node:path"; import {fileURLToPath} from "node:url";
const [repo, three, flag] = process.argv.slice(2), file = fileURLToPath(new URL("./layouts.json", import.meta.url)), old = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, now = {};
const short = v => createHash("sha1").update(JSON.stringify(v)).digest("hex").slice(0, 10); let bad = 0;
const X = await boot({html: join(repo, "dist/index.html"), three, width: 1280});
for(const [width, seed] of [[1280, 4242], [1280, 77], [390, 4242]]){ X(`innerWidth=${width}`);
  for(const k of X("Object.keys(cityMeta)")){ X(`openCity(${JSON.stringify(k)},${seed},0)`);
    // Streets that were added later (stubs beside a landmark) stand at the end of the list and do not count
    const t = X(`(()=>{ const f=v=>Math.round(v*100)/100, at=new Map(W.lots.map((l,i)=>[l,i])); return {
      lots:W.lots.map(l=>[l.id,f(l.x),f(l.z),f(l.rot),f(l.w),f(l.d),l.size,!!l.com,!!l.park,!!l.ind]), steps:W.events.map(e=>at.get(e[1])*16+e[2]),
      marks:W.marks.map(m=>[m.name,m.at]), streets:W.edges.filter(e=>!e.stub).map(e=>[f(e.len),e.w,f(e.p[0][0]),f(e.p[0][1])])}; })()`);
    const key = `${k} ${seed} ${width}`; now[key] = [X("W.CAP"), short(t.lots), short(t.steps), short(t.marks), short(t.streets)].join(" ");
    if(flag !== "--write" && now[key] !== old[key]){ bad++; const a = (old[key] || "").split(" "), b = now[key].split(" "); console.error(`${key}: ${["number of steps", "lots", "order of building", "landmarks", "streets"].filter((_, i) => a[i] !== b[i]).join(", ")} changed`); }
  } }
if(flag === "--write") writeFileSync(file, JSON.stringify(now, null, 1) + "\n"); console.log(`${Object.keys(now).length} layouts, ${bad} changed`); process.exit(bad ? 1 : 0);
