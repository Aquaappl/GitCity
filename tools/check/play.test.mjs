// The rules of the town building game, on small maps that can be worked out by hand and on long random series of orders.
// Usage: GITCITY=<repo folder> node --test play.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs";
const G = await rules();
// A flat dry field without the first road, so that every length is known
G(`globalThis.field = () => { newTown({map:"river",seed:1,mode:"free"}); S.nodes.clear(); S.edges.clear(); S.next = 1; const d = D.base; derive(); D.base = d.fill(0); D.high = () => 0; }`);
G(`globalThis.at = (x,z,r=2) => snap(x,z,r); globalThis.road = (x0,z0,x1,z1,k="street",c=null,lift) => buildRoad({a:at(x0,z0),b:at(x1,z1),c,k,lift}); globalThis.look = (x0,z0,x1,z1,k="street",c=null,lift) => planRoad({a:at(x0,z0),b:at(x1,z1),c,k,lift})`);
// Everything the graph promises. Returns what is wrong
G(`globalThis.faults = () => { const o = []; for(const e of S.edges.values()){ for(const k of [e.a,e.b]) if(!S.nodes.has(k)) o.push("edge "+e.id+" without node "+k); else if(arms(k).filter(x => x===e.id).length!==1) o.push("edge "+e.id+" is not an arm of "+k); if(e.a===e.b) o.push("loop "+e.id); if(!(e.len>4)) o.push("short "+e.id+" "+e.len); if(e.h.some(v => !Number.isFinite(v))) o.push("height "+e.id);
    const a = node(e.a), b = node(e.b); if(a&&hypot(e.p[0][0]-a.x,e.p[0][1]-a.z)>.05||b&&hypot(e.p.at(-1)[0]-b.x,e.p.at(-1)[1]-b.z)>.05) o.push("ends of "+e.id); if(a&&abs(e.h[0]-a.y)>.02||b&&abs(e.h.at(-1)-b.y)>.02) o.push("height at an end of "+e.id); }
  for(const n of S.nodes.values()){ if(!arms(n.id)?.length) o.push("lonely node "+n.id); for(const id of arms(n.id)||[]) if(!S.edges.has(id)) o.push("arm "+id+" is gone"); }
  const E = [...S.edges.values()]; for(let i=0;i<E.length;i++) for(let j=0;j<i;j++){ const a = E[i], b = E[j]; for(const h of meetings({p:a.p,L:a.L},b)){ const y = on(a,h.s)[4]; if(abs(y-h.y)>=CLEAR-.25) continue; if([a.a,a.b].some(k => (k===b.a||k===b.b)&&hypot(node(k).x-h.x,node(k).z-h.z)<1)) continue; o.push("roads "+a.id+" and "+b.id+" cross without a junction at "+[h.x,h.z].map(rint)); } } return o; }`);
const count = () => JSON.parse(G("JSON.stringify([S.nodes.size,S.edges.size])")), sound = () => assert.deepEqual(G("faults()"), []);

test("a straight road has its length and its price", () => { G("field()"); const r = G("road(0,0,100,0)"); assert.ok(r.ok); assert.equal(r.cost, 1400); assert.deepEqual(count(), [2, 1]); assert.ok(Math.abs(G("[...S.edges.values()][0].len") - 100) < .01); sound(); });
test("a crossing in one go makes one junction, two crossings two", () => {
  G("field(); road(0,-50,0,50); road(40,-50,40,50)"); const r = G("road(-40,0,90,0)"); assert.ok(r.ok, r.err); assert.deepEqual(count(), [8, 7]); assert.equal(r.cost, 130 * 14); sound();
  const mid = G("snap(0,0,1).n"); assert.equal(G(`arms(${mid}).length`), 4);
});
test("a road from the middle of another one makes a T, from its end none", () => { G("field(); road(-50,0,50,0); road(0,0,0,60)"); assert.deepEqual(count(), [4, 3]); G("road(50,0,50,40)"); assert.deepEqual(count(), [5, 4]); sound(); });
test("the preview and the road are the same", () => { G("field(); road(0,-50,0,50)"); const p = G("look(-60,-20,60,30,'street',[0,-60])"), r = G("road(-60,-20,60,30,'street',[0,-60])"); assert.ok(p.ok, p.err); assert.equal(p.cost, r.cost); assert.equal(p.pieces.length, r.edges.length); p.pieces.forEach((w, i) => assert.ok(Math.abs(w.l.len - G(`edge(${r.edges[i]}).len`)) < .1)); sound(); });
test("what cannot be built says why and changes nothing", () => {
  G("field(); road(-50,0,50,0)"); const before = G("JSON.stringify([S.next,S.money,S.rng,[...S.edges.values()].map(pickEdge)])");
  for(const [q, err] of [["0,20,3,20", "short"], ["-50,3.72,50,3.72", "beside"], ["-50,0,50,8", "angle"], ["0,0,240,0,'street'", "edge"], ["0,30,40,30,'avenue',[20,90]", "bend"]]){ assert.equal(G(`look(${q})`).err, err, q); assert.equal(G(`road(${q})`).err, err); }
  assert.equal(G("JSON.stringify([S.next,S.money,S.rng,[...S.edges.values()].map(pickEdge)])"), before);
});
test("a road that is high enough passes over, one in between is refused", () => {
  G("field(); road(0,-60,0,60)"); assert.equal(G("look(-50,0,50,0,'street',null,[2,2])").err, "clear"); const r = G("road(-50,0,50,0,'street',null,[4,4])"); assert.ok(r.ok, r.err); assert.deepEqual(count(), [4, 2]); sound(); assert.ok(r.cost > 1400 * 1.5);
});
test("taking a road away leaves no loose ends", () => { G("field(); road(-50,0,50,0); road(0,-40,0,40)"); const id = G("snap(25,0,1).e"); assert.ok(G(`removeRoad(${id})`).ok); assert.deepEqual(count(), [4, 3]); sound(); });
test("too steep, too poor", () => {
  G("field()"); assert.equal(G("look(0,0,20,0,'avenue',null,[0,5])").err, "steep"); G("newTown({seed:3}); S.money = 50"); const [x, z] = G("S.start"), s = G("JSON.stringify([...S.nodes])"); assert.equal(G(`road(${x},${z},${x},${z + 40})`).err, "money"); assert.equal(G("S.money"), 50); assert.equal(G("JSON.stringify([...S.nodes])"), s);
});
test("a thousand random orders on every map keep the graph sound", () => {
  for(const map of ["river", "meet", "coast", "hills"]){ let made = 0, r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, P = () => Math.round((R() * 2 - 1) * 110);
    G(`newTown({map:"${map}",seed:5,mode:"free"})`); for(let i = 0; i < 250; i++){ const k = ["lane", "street", "avenue", "oneway", "path"][Math.floor(R() * 5)], [a, b, c, d] = [P(), P(), P(), P()], bend = R() < .4 ? `[${P()},${P()}]` : "null";
      if(R() < .2) G(`(e => e&&removeRoad(e))(snap(${a},${b},14).e)`); else if(G(`road(${a},${b},${c},${d},"${k}",${bend},[${R() < .2 ? 4 : 0},${R() < .2 ? 4 : 0}])`).ok) made++; if(i % 25 === 0) sound(); }
    sound(); assert.ok(made > 25, map + " " + made); }
});

// ── People, work and money
G(`globalThis.town = (o={}) => { newTown({map:"river",seed:1,...o}); const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }; R(0,0,60,0); R(20,0,20,-50); R(45,0,45,-50); R(20,-50,45,-50); R(20,-25,45,-25); }`);
G(`globalThis.sides = (f,use) => { const l = []; for(const e of S.edges.values()) if(!e.lock) for(const q of [1,-1]) if(f(e,q)) l.push({e:e.id,q,s0:0,s1:e.len}); return zone(l,use); }`);
G(`globalThis.mixed = o => { town(o); const [x,z] = S.start; sides((e,q) => on(e,e.len/2)[1]<z-6&&!(on(e,e.len/2)[0]>x+43),"low"); sides(e => abs(on(e,e.len/2)[1]-z)<6,"works"); sides(e => on(e,e.len/2)[1]<z-6&&on(e,e.len/2)[0]>x+43,"shops"); }`);
// Every sum of the town by a second way
G(`globalThis.sums = () => { const o = [], n = new Map(); let out = 0; for(const l of S.lots.values()){ if(!l.b) continue; if(!(Number.isInteger(l.b.r)&&l.b.r>=0&&l.b.r<=roomFor(l.use,l.size,l.b.v))) o.push("residents of "+l.id+": "+l.b.r); const g = sum(l.b.to,t => t[1]); if(g>workers(l.b.r)) o.push("more at work than live in "+l.id); for(const [w,k] of l.b.to){ if(!(k>0)) o.push("empty job of "+l.id); if(w){ if(!lot(w)?.b) o.push("work at a place that is gone: "+w); n.set(w,(n.get(w)||0)+k); } else out += k; } }
  for(const l of S.lots.values()) if(l.b){ const k = n.get(l.id)||0; if(k!==l.b.n) o.push("staff of "+l.id+": "+l.b.n+" is "+k); if(l.b.n>jobsIn(l.use,l.size,l.b.v)) o.push("too many staff at "+l.id); } if(out>OUTSIDE.jobs+2) o.push("outside: "+out); if(!Number.isInteger(S.money)) o.push("money "+S.money); let m = START_MONEY*100; for(const b of S.books){ if(b.open!==m) o.push("month "+b.t+" opens with "+b.open+", not "+m); m = b.close; if(b.open+sum(BOOKS,k => b[k]||0)!==b.close) o.push("month "+b.t+" does not add up"); } if(S.month.open+sum(BOOKS,k => S.month[k]||0)!==S.money) o.push("this month does not add up");
  const L = [...S.lots.values()]; for(let i=0;i<L.length;i++) for(let j=0;j<i;j++) if(overlap(L[i],L[j],.15)) o.push("plots "+L[i].id+" and "+L[j].id+" overlap"); for(const l of L) for(const [x,z] of corners(l,-.1)) for(const id of D.roads.near(x,z,1)){ const e = edge(id); if(nearest(e,x,z).d<e.hw+ROADS[e.k].side-.1) o.push("plot "+l.id+" on road "+id); } return o; }`);
const run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY");

test("plots line a street, never overlap and keep off the roads", () => { G("town(); sides(() => true,'low')"); assert.ok(G("S.lots.size") > 28, G("S.lots.size")); assert.deepEqual(G("sums()"), []); });
test("a town starts by itself: homes, work, taxes, and the books add up", () => {
  G("mixed()"); run(DAY * 4); const s = JSON.parse(G("JSON.stringify({pop:D.sum.pop,busy:D.sum.busy,books:S.books})")); assert.deepEqual(G("sums()"), []); assert.ok(s.pop > 30, "population " + s.pop); assert.ok(s.busy > 12); const b = s.books.at(-1); assert.ok(b.home > 0 && b.trade > 0 && b.close > b.open, JSON.stringify(b));
});
test("homes alone find work outside, so that nobody has to begin with a factory", () => { G("town(); sides(() => true,'low')"); run(DAY * 2); assert.ok(G("D.sum.pop") > 20); assert.ok(G("D.sum.out") > 8); assert.deepEqual(G("sums()"), []); });
test("a cut road empties the houses behind it slowly, and mending it heals", () => {
  G("mixed()"); run(DAY * 3); const id = G("(() => { const [x,z] = S.start; return snap(x+8,z,2).e; })()"), pop = G("D.sum.pop"); assert.ok(id); G(`removeRoad(${id})`); run(130); assert.ok(G("[...S.lots.values()].some(l => l.b?.bad.road)")); assert.equal(G("D.sum.out"), 0); run(DAY); assert.ok(G("D.sum.pop") < pop); assert.deepEqual(G("sums()"), []);
  G("(() => { const [x,z] = S.start; return buildRoad({a:snap(x,z,3),b:snap(x+20,z,3),c:null,k:'street'}); })()"); run(HOURS(2)); assert.ok(!G("[...S.lots.values()].some(l => l.b?.bad.road)")); run(DAY); assert.deepEqual(G("sums()"), []);
});
function HOURS(n){ return n * G("HOUR"); }
test("a new road does not touch plots elsewhere; a road through houses says so first", () => {
  G("mixed()"); run(DAY * 2); const far = G("JSON.stringify([...S.lots.values()].filter(l => l.z<S.start[1]-30).map(l => [l.id,l.use,l.b?.k]))"); const p = JSON.parse(G("(() => { const [x,z] = S.start, p = planRoad({a:snap(x+20,z-12,3),b:snap(x+45,z-12,3),c:null,k:'lane'}); return JSON.stringify([p.ok,p.homes,p.cost,p.err]); })()")); assert.ok(p[0], p[3]); assert.ok(p[1] > 0); const n = G("[...S.lots.values()].filter(l => l.b).length");
  G("(() => { const [x,z] = S.start; return buildRoad({a:snap(x+20,z-12,3),b:snap(x+45,z-12,3),c:null,k:'lane'}); })()"); assert.equal(G("[...S.lots.values()].filter(l => l.b).length"), n - p[1]); assert.equal(G("JSON.stringify([...S.lots.values()].filter(l => l.z<S.start[1]-30).map(l => [l.id,l.use,l.b?.k]))"), far); assert.deepEqual(G("sums()"), []); sound();
});
test("the same seed and the same orders give the same town, also through a saved copy", () => {
  G("mixed({seed:9})"); run(DAY + 700); const a = G("JSON.stringify(pack())"); G("mixed({seed:9})"); run(DAY + 700); assert.equal(G("JSON.stringify(pack())"), a); run(900); const b = G("JSON.stringify(pack())"); G(`unpack(JSON.parse(${JSON.stringify(a)}))`); run(900); assert.equal(G("JSON.stringify(pack())"), b);
});
test("undo gives everything back, but not after the clock has moved", () => { G("mixed()"); run(500); const a = G("JSON.stringify(pack())"), r = "(() => { const [x,z] = S.start; return order(() => buildRoad({a:snap(x+20,z-12,3),b:snap(x+45,z-12,3),c:null,k:'lane'})); })()"; assert.ok(G(r).ok); assert.notEqual(G("JSON.stringify(pack())"), a); assert.ok(G("undo()").ok); assert.equal(G("JSON.stringify(pack())"), a); G(r); run(1); assert.equal(G("undo()").err, "late"); });
test("a random mayor for a year: roads, zones, clearing, and every sum still holds", () => {
  for(const map of ["river", "coast"]){ let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, uses = ["low", "flats", "mixed", "shops", "works", "office", "towers", "depot"]; G(`mixed({map:"${map}",seed:4,mode:"free"})`);
    for(let i = 0; i < 240; i++){ const q = R(), a = Math.round((R() - .3) * 90), b = Math.round((R() - .6) * 90), c = Math.round((R() - .3) * 90), d = Math.round((R() - .6) * 90); if(q < .3) G(`(() => { const [x,z] = S.start; return buildRoad({a:snap(x+${a},z+${b},6),b:snap(x+${c},z+${d},6),c:${R() < .3 ? `[x+${b},z+${a}]` : "null"},k:"${R() < .2 ? "avenue" : "street"}"}); })()`); else if(q < .75) G(`(() => { const E = [...S.edges.values()], e = E[floor(${R()}*E.length)]; return zone([{e:e.id,q:${R() < .5 ? 1 : -1},s0:0,s1:e.len*${R()}}],"${uses[Math.floor(R() * 8)]}",${R() < .3}); })()`); else if(q < .85) G(`(() => { const L = [...S.lots.keys()]; return clearLot(L[floor(${R()}*L.length)]); })()`); else if(q < .9) G(`(e => e&&edge(e).k!=="avenue"&&removeRoad(e))(snap(S.start[0]+${a},S.start[1]+${b},14).e)`); run(144);
      if(i % 30 === 0){ sound(); const f = G("sums()").filter(t => !/month|money/.test(t)); assert.deepEqual(f, [], map + " step " + i); } } assert.ok(G("D.sum.pop") > 60, map + " " + G("D.sum.pop")); }
});
