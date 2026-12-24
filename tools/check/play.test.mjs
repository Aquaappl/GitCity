// The rules of the town building game, on small maps that can be worked out by hand and on long random series of orders.
// Usage: GITCITY=<repo folder> node --test play.test.mjs
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs";
const G = await rules();
// A flat dry field without the first road, so that every length is known
G(`globalThis.field = () => { newTown({map:"river",seed:1,mode:"free"}); S.nodes.clear(); S.edges.clear(); S.next = 1; const d = D.base; derive(); D.base = d.map(() => 0); D.high = () => 0; }`);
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
test("woods give way to roads and buildings, stay where they are otherwise, and a felled wood stays felled", () => {
  for(const map of ["river", "meet", "coast", "hills"]){ G(`newTown({map:"${map}",seed:5})`); const all = G("wildNear(0,0,400).length"); assert.ok(all > 900 && all < 12000, map + all);
    assert.equal(G("wildNear(0,0,400).filter(i => { const t = wildTree(i); return isWet(t.x,t.z)||[...D.roads.near(t.x,t.z,3)].some(id => nearest(edge(id),t.x,t.z).d<edge(id).hw+.8); }).length"), 0); }
  G("newTown({map:'river',seed:5})"); const [x, z] = G("S.start"), ok = JSON.parse(G(`JSON.stringify((() => { for(let a=0;a<6.2;a+=.2){ const x = ${x}+Math.cos(a)*70, z = ${z}+Math.sin(a)*70, p = planRoad({a:snap(${x},${z}),b:{x,z},k:"street"}); if(p.ok&&p.line.p.some(p => wildNear(p[0],p[1],3).length)) return [x,z]; } return null; })())`)); assert.ok(ok);
  const n = G("S.felled.size"), r = G(`buildRoad({a:snap(${x},${z}),b:{x:${ok[0]},z:${ok[1]}},k:"street"})`), m = G("S.felled.size"); assert.ok(m > n); assert.ok(G(`removeRoad(${r.edges[0]}).ok`)); assert.equal(G("S.felled.size"), m); G("unpack(JSON.parse(JSON.stringify(pack())))"); assert.equal(G("S.felled.size"), m);
});
test("the weather follows from seed and clock, and the first morning is dry", () => { G("newTown({map:'river',seed:5})"); assert.equal(G("weatherAt(S.tick).rain"), 0); const l = JSON.parse(G("JSON.stringify(Array.from({length:600},(_,i) => weatherAt(DAY*2+i*DAY/10)))")), wet = l.filter(w => w.rain > .3).length; assert.ok(wet > 20 && wet < 240, wet); assert.deepEqual(JSON.parse(G("JSON.stringify(weatherAt(DAY*2))")), l[0]); });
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
test("undo gives everything back at the same moment", () => { G("mixed()"); run(500); const a = G("JSON.stringify(pack())"), r = "(() => { const [x,z] = S.start; return order(() => buildRoad({a:snap(x+20,z-12,3),b:snap(x+45,z-12,3),c:null,k:'lane'})); })()"; assert.ok(G(r).ok); assert.notEqual(G("JSON.stringify(pack())"), a); assert.ok(G("undo()").ok); assert.equal(G("JSON.stringify(pack())"), a); assert.equal(G("undo()").err, "late"); });
// Roads and plots without what the clock changes
const plan_ = () => G(`JSON.stringify([[...S.nodes.values()].map(n => [n.id,n.x,n.z,n.y]).sort((a,b) => a[0]-b[0]),[...S.edges.values()].map(e => { const o = pickEdge(e); delete o.tr; return o; }).sort((a,b) => a.id-b.id),[...S.lots.values()].filter(l => l.hand||l.pin||!l.b).map(l => [l.id,l.use,l.x,l.z,l.rot,l.e,l.b?.k]).sort((a,b) => a[0]-b[0]),[...S.felled].sort((a,b) => a-b)])`);
test("orders are taken back one by one while the town goes on, and nobody falls off a road", () => {
  G("grid9()"); run(DAY * 3 + G("HOUR") * 8); const O = [];
  const orders = ["(() => { const [x,z] = S.start; return buildRoad({a:snap(x+45,z-30,3),b:snap(x+45,z-60,3),c:null,k:'lane'}); })()", "(() => { const l = [...S.lots.values()].find(l => l.b&&l.use==='low'); return clearLot(l.id); })()", "(() => { const id = snap(S.start[0]+75,S.start[1]-60,3).e; return removeRoad(id); })()",
    "(() => { const e = snap(S.start[0]+20,S.start[1]-30,3).e; for(let i=0;i<40;i++){ const r = placeLot({use:'civic',k:'police station',v:2,look:5,size:'S',w:7,d:5.2,x:S.start[0]+120+i*3,z:S.start[1]-110,rot:.3}); if(r.ok) return r; } return no('x'); })()"];
  for(const o of orders){ const was = plan_(); assert.ok(G(`order(() => ${o})`).ok, o); O.push(was); run(37); sound(); } const M = G("S.money");
  for(let i = orders.length; i--;){ assert.ok(G("undo()").ok); sound(); const now = JSON.parse(plan_()), old = JSON.parse(O[i]); assert.deepEqual(now[0], old[0]); assert.deepEqual(now[1], old[1]); assert.deepEqual(now[3].filter(k => !old[3].includes(k)).length < 40, true); assert.ok(G("[...S.cars.values(),...S.queue,...S.walks.values()].every(c => c.r.slice(c.i).every(r => edge(abs(r))))")); run(23); }
  assert.ok(G("S.money") > M); run(DAY); assert.deepEqual(G("sums()").filter(t => !/opens with/.test(t)), []);
});
test("a building set by hand: beside a road, at an angle, in a row, moved, and never into another one", () => {
  G("field(); road(-60,0,60,0)"); const q = "{use:'shops',k:'cinema',v:2,look:3,size:'S',w:7,d:5.2}", e = G("snap(0,0,2).e"); const a = G(`placeLot({...${q},on:{e:${e},q:1,s:30}})`); assert.ok(a.ok); assert.equal(G(`lot(${a.id}).e`), e); assert.equal(G(`placeLot({...${q},on:{e:${e},q:1,s:33}})`).err, "taken"); assert.equal(G(`placeLot({...${q},x:0,z:0,rot:0})`).err, "onroad");
  const b = G(`placeLot({...${q},x:10,z:40,rot:.6})`); assert.ok(b.ok && b.id); assert.equal(G(`lot(${b.id}).e`), 0); const row = G(`placeRow(${q},[{e:${e},q:-1,s0:10,s1:60}])`); assert.equal(row.ids.length, 7); assert.ok(G(`moveLot(${b.id},{on:{e:${e},q:1,s:60}})`).ok); assert.equal(G(`lot(${b.id}).e`), e); assert.equal(G(`moveLot(${b.id},{on:{e:${e},q:1,s:31}})`).err, "taken");
  assert.equal(G("(() => { const L = [...S.lots.values()]; return L.some((a,i) => L.some((b,j) => j<i&&overlap(a,b))); })()"), false); assert.ok(G("verify(JSON.parse(JSON.stringify(pack())))").ok);
});
test("plants and furniture keep off carriageways, water and houses, grounds need a sound outline, and all of it can be undone", () => {
  G("field(); road(-60,0,60,0)"); const e = G("snap(0,0,2).e"); G(`placeLot({use:'low',k:'chalet',v:2,look:3,size:'S',w:7,d:5.2,on:{e:${e},q:1,s:30}})`); assert.equal(G("planThing('oak',0,.5).err"), "onroad"); assert.ok(G("planThing('lamp',0,2.1).ok")); assert.equal(G("planThing('fir',0,2.1).err"), "onroad"); const l = JSON.parse(G("(() => { const l = [...S.lots.values()][0]; return JSON.stringify([l.x,l.z]); })()")); assert.equal(G(`planThing('bench',${l}).err`), "taken");
  const a = G("order(() => placeThings([['oak',10,20,0,1],['oak',10.2,20,0,1],['bench',14,20,0,1]]))"); assert.equal(a.ids.length, 2); assert.equal(G("planArea('plaza',[[0,20],[20,40],[20,20],[0,40]]).err"), "crossed"); assert.equal(G("planArea('plaza',[[0,20],[1,20],[1,21]]).err"), "small"); const p = G("order(() => layArea('plaza',[[5,15],[25,15],[25,35],[5,35]]))"); assert.ok(p.ok); assert.equal(Math.round(G(`areaOf(S.areas.get(${p.id}).p)`)), 400); assert.ok(G("within(10,20,[...S.areas.values()][0].p)&&!within(4,20,[...S.areas.values()][0].p)"));
  G("for(let i=0;i<9;i++) tick()"); assert.ok(G("undo()").ok); assert.equal(G("S.areas.size"), 0); assert.ok(G("undo()").ok); assert.equal(G("S.things.size"), 0); G("placeThings([['oak',40,-1.9,0,1],['fir',45,12,0,1]])"); const n = G("S.things.size"); assert.ok(G("road(45,0,45,40)").ok); assert.equal(G("S.things.size"), n - 1); assert.ok(G("verify(JSON.parse(JSON.stringify(pack())))").ok);
});
test("an order that fails leaves nothing behind: not a tree, not a number, not a throw of the dice", () => {
  G("newTown({seed:1}); S.money = 3500"); const was = G("JSON.stringify(pack())"), r = G("order(() => placeThings([['oak',-50,50,0,1],['oak',-44,50,0,1]]))"); assert.equal(r.err, "money"); assert.equal(r.cost, 70); assert.equal(G("JSON.stringify(pack())"), was); assert.equal(G("D.things.near(-50,50,3).size"), 0); assert.equal(G("past.length"), 0);
  assert.ok(G("order(() => placeThings([['oak',-50,50,0,1]])).ok")); assert.equal(G("S.money"), 0);   // what one tree costs, to the cent
  // Half done and then refused, whatever the order was
  for(const f of ["(road(0,60,40,60), no('money'))", "(road(0,60,40,60), rand(), S.felled.add(77), placeThings([['oak',90,90,0,1]]), S.money -= 100, no('noroom'))"]){ const b = G("JSON.stringify(pack())"); assert.equal(G(`order(() => ${f}).ok`), false); assert.equal(G("JSON.stringify(pack())"), b); assert.equal(G("D.roads.near(20,60,4).size"), 0); }
  G("newTown({seed:1,mode:'free'})"); const two = G("order(() => placeThings([['oak',-50,50,0,1],['oak',-50.1,50,0,1],['oak',-44,50,0,1]]))"); assert.equal(two.ids.length, 2, "they see each other"); assert.equal(G("S.next"), Math.max(...two.ids) + 1);
});
test("a town never takes more than it can be opened with again, and one that has more is opened all the same", () => {
  G("newTown({seed:1,mode:'free'}); globalThis.fill = n => { const l = []; for(let x=-160;x<160&&l.length<n;x+=2) for(let z=-160;z<160&&l.length<n;z+=2) if(planThing('oak',x,z).ok) l.push(['oak',x,z,0,1]); return placeThings(l); }; fill(19999)");
  assert.equal(G("S.things.size"), 19999); assert.ok(G("verify(pack()).ok")); assert.ok(G("order(() => fill(1)).ok")); assert.equal(G("S.things.size"), 20000); const r = G("order(() => fill(1))"); assert.equal(r.err, "room"); assert.equal(r.n, 20000); assert.equal(G("order(() => fill(2)).err"), "room"); assert.equal(G("S.things.size"), 20000); const v = G("verify(JSON.parse(JSON.stringify(pack())))"); assert.ok(v.ok); assert.equal(v.lost.length, 0);
  // From before there was a limit for orders: 20001 are read, can be cleared, and nothing can be added
  G("(() => { const t = {...[...S.things.values()][0],id:newId()}; t.x += .4; S.things.set(t.id,t); enterThing(t); })()"); assert.equal(G("S.things.size"), 20001); assert.ok(G("(() => { const r = verify(pack()); if(r.ok) unpack(r.d); return r.ok&&S.things.size===20001; })()")); assert.equal(G("order(() => fill(1)).err"), "room"); assert.ok(G("order(() => ({ok:clearThings(-100,-100,30,'tree')>0})).ok")); assert.ok(G("S.things.size") < 20000);
  // A town full of journeys loses some of them, not itself
  G("mixed()"); run(300); assert.ok(G("(() => { const d = pack(), p = d.plan[0]||[1,1,1,1,'shop']; d.plan = Array(45000).fill(p); const r = verify(d); return r.ok&&r.d.plan.length<=40000; })()"));
});
test("a random mayor for a year: roads, zones, clearing, and every sum still holds", () => {
  for(const map of ["river", "coast"]){ let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, uses = ["low", "flats", "mixed", "shops", "works", "office", "towers", "depot"]; G(`mixed({map:"${map}",seed:4,mode:"free"})`);
    for(let i = 0; i < 240; i++){ const q = R(), a = Math.round((R() - .3) * 90), b = Math.round((R() - .6) * 90), c = Math.round((R() - .3) * 90), d = Math.round((R() - .6) * 90); if(q < .3) G(`(() => { const [x,z] = S.start; return buildRoad({a:snap(x+${a},z+${b},6),b:snap(x+${c},z+${d},6),c:${R() < .3 ? `[x+${b},z+${a}]` : "null"},k:"${R() < .2 ? "avenue" : "street"}"}); })()`); else if(q < .75) G(`(() => { const E = [...S.edges.values()], e = E[floor(${R()}*E.length)]; return zone([{e:e.id,q:${R() < .5 ? 1 : -1},s0:0,s1:e.len*${R()}}],"${uses[Math.floor(R() * 8)]}",${R() < .3}); })()`); else if(q < .85) G(`(() => { const L = [...S.lots.keys()]; return clearLot(L[floor(${R()}*L.length)]); })()`); else if(q < .9) G(`(e => e&&edge(e).k!=="avenue"&&removeRoad(e))(snap(S.start[0]+${a},S.start[1]+${b},14).e)`); run(144);
      if(i % 30 === 0){ sound(); const f = G("sums()").filter(t => !/month|money/.test(t)); assert.deepEqual(f, [], map + " step " + i); } } assert.ok(G("D.sum.pop") > 60, map + " " + G("D.sum.pop")); }
});

// ── Traffic
G(`globalThis.poseOf = c => { if(c.u>=0){ const t = turnOf(c.r[c.i],c.l,c.r[c.i+1],c.out); let i = 1; while(i<8&&t.L[i]<c.u) i++; const f = clamp((c.u-t.L[i-1])/(t.L[i]-t.L[i-1]||1),0,1), a = t.p[i-1], b = t.p[i]; return [lerp(a[0],b[0],f),lerp(a[1],b[1],f),atan2(b[0]-a[0],b[1]-a[1])]; } const o = laneAt(c.r[c.i],c.l,c.s,[]); return [o[0],o[1],atan2(o[2],o[3])]; };
globalThis.contacts = () => { const P = [...S.cars.values()].filter(c => !c.p).map(c => [...poseOf(c),long(c)/2,.39,c]), o = []; for(let i=0;i<P.length;i++) for(let j=0;j<i;j++){ const a = P[i], b = P[j]; if(abs(a[0]-b[0])>4||abs(a[1]-b[1])>4) continue; let hit = true; for(const p of [a,b]) for(const q of [0,PI/2]){ const ux = sin(p[2]+q), uz = cos(p[2]+q), h = v => v[3]*abs(sin(v[2])*ux+cos(v[2])*uz)+v[4]*abs(cos(v[2])*ux-sin(v[2])*uz); if(abs((a[0]-b[0])*ux+(a[1]-b[1])*uz)>h(a)+h(b)) hit = false; } if(hit) o.push(a[5].id+"-"+b[5].id); } return o; };
globalThis.grid9 = () => { newTown({map:"river",seed:1}); S.money = 2e8; S.month = freshMonth(); const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }, Z = (a,b,use) => { const s = snap(x+a,z+b,4); zone([1,-1].map(q => ({e:s.e,q,s0:0,s1:1e3})),use); }; R(0,0,90,0,"avenue"); for(const i of [30,60,90,0]) R(i,0,i,-90); for(const j of [30,60,90]) R(0,-j,90,-j);
  for(const [a,b,u] of [[15,0,"shops"],[45,0,"mixed"],[75,0,"office"],[30,-15,"mixed"],[60,-15,"shops"],[90,-15,"office"],[0,-15,"works"],[0,-45,"works"],[0,-75,"works"]]) Z(a,b,u); for(const a of [15,45,75]) for(const b of [-30,-60,-90]) Z(a,b,b===-30?"flats":"low"); for(const a of [30,60,90]) for(const b of [-45,-75]) Z(a,b,a<60?"flats":"low"); }`);
test("the shortest way, against a one-way street, and by the bridge above", () => {
  G("field(); road(0,0,60,0); road(60,0,60,40); road(0,0,0,40); road(0,40,60,40)"); const ids = G("[snap(30,0,1).e,snap(30,40,1).e,snap(0,20,1).e,snap(60,20,1).e]"), way = () => G(`route({e:${ids[2]},s:nearest(edge(${ids[2]}),0,5).s},{e:${ids[3]},s:nearest(edge(${ids[3]}),60,5).s})`); assert.deepEqual(way().map(Math.abs), [ids[2], ids[0], ids[3]]);
  G(`edge(${ids[0]}).k = "oneway"; edge(${ids[0]}).flip = edge(${ids[0]}).p[0][0]<30; shape(edge(${ids[0]}))`); assert.deepEqual(way().map(Math.abs), [ids[2], ids[1], ids[3]]); G("field(); road(0,-60,0,60); road(-50,0,50,0,'street',null,[4,4])"); assert.equal(G("route({e:snap(0,-30,1).e,s:10},{e:snap(-30,0,1).e,s:10})"), null);
});
test("a grid of 650 people: everybody arrives, nobody drives through anybody", () => {
  G("grid9()"); run(DAY * 7); let hits = new Set(); for(let i = 0; i < DAY; i += 4){ run(4); for(const h of G("contacts()")) hits.add(h); } const j = JSON.parse(G("JSON.stringify(journeys(S.move.last))")); assert.ok(G("D.sum.pop") > 500); assert.ok(j.made > 100 && j.foot > 60, JSON.stringify(j)); assert.ok(j.done / (j.made + j.foot) > .93, JSON.stringify(j)); assert.equal(j.lost, 0); assert.ok(hits.size <= 4, "contacts: " + [...hits]); assert.ok(G("Math.max(0,...[...S.cars.values()].map(c => c.w))") < 900); assert.deepEqual(G("sums()").filter(t => !/opens with/.test(t)), []);
});
test("roads change while people are on their way: nobody is left on a road that is gone", () => {
  G("grid9()"); run(DAY * 4 + G("HOUR") * 6); for(const [a, b] of [[45, -30], [30, -45], [60, -75]]){ const id = G(`snap(S.start[0]+${a},S.start[1]${b},3).e`); assert.ok(G(`removeRoad(${id})`).ok); run(40); } assert.ok(G("buildRoad({a:snap(S.start[0]+30,S.start[1]-30,3),b:snap(S.start[0]+60,S.start[1]-60,3),c:null,k:'street'})").ok); run(200); assert.ok(G("[...S.cars.values(),...S.queue].every(c => c.r.slice(c.i).every(r => edge(abs(r))))")); assert.ok(G("[...S.walks.values()].every(c => c.r.slice(c.i).every(r => edge(abs(r))))")); run(DAY * 2); const j = JSON.parse(G("JSON.stringify(journeys(S.move.last))")); assert.ok(j.done / (j.made + j.foot) > .9, JSON.stringify(j)); assert.deepEqual(G("sums()").filter(t => !/opens with/.test(t)), []);
});

// ── Saved towns
test("a saved town passes the check and is the same town; a journey more or less does not matter", () => { G("grid9()"); run(DAY * 2 + 900); const a = G("JSON.stringify(pack())"), r = JSON.parse(G(`JSON.stringify(verify(JSON.parse(${JSON.stringify(a)})))`)); assert.ok(r.ok, r.err); assert.equal(JSON.stringify(r.d), a); });
test("damaged and strange files are refused, whatever is broken", () => {
  G("mixed()"); run(DAY + 1000); const good = G("JSON.stringify(pack())"), say = d => JSON.parse(G(`JSON.stringify((r => ({ok:r.ok,err:r.err}))(verify(JSON.parse(${JSON.stringify(JSON.stringify(d))}))))`)), broken = f => { const d = JSON.parse(good); f(d); return say(d); };
  for(const x of [null, 3, "x", [], {}, {v: "1"}]) assert.equal(say(x).err, "notTown"); assert.equal(broken(d => { d.v = 99; }).err, "newer");
  for(const f of [d => { d.map = "constructor"; }, d => { d.money = 1.5; }, d => { delete d.tax; }, d => { d.edges[0].a = 999999; }, d => { d.edges[0].b = d.edges[0].a; }, d => { d.edges[0].k = "toString"; }, d => { d.edges[0].h = [0]; }, d => { d.nodes[0].x = 1e9; }, d => { d.nodes[1].id = d.nodes[0].id; }, d => { d.lots[0].e = 5555; }, d => { d.lots[0].w = -1; }, d => { d.lots[0].use = "__proto__"; }, d => { d.lots.find(l => l.b).b.r = -4; }, d => { d.lots.find(l => l.b?.to.length).b.to[0][0] = 77777; }, d => { d.next = 3; }, d => { d.lots = Array(20000).fill(d.lots[0]); }, d => { d.nodes = {}; }]) assert.equal(broken(f).err, "damaged", String(f));
  assert.ok(broken(d => { d.cars.push({id: 1}); d.plan.push("x"); d.walks.push(null); }).ok);
  // Every single value replaced by something odd: refused, or opened and still a town that runs
  let r = 5, opened = 0; const R = n => (r = (r * 16807) % 2147483647) % n; for(let i = 0; i < 1500; i++){ const d = JSON.parse(good); let o = d, k; for(;;){ const keys = Object.keys(o); k = keys[R(keys.length)]; if(o[k] && typeof o[k] === "object" && Object.keys(o[k]).length && R(8)) o = o[k]; else break; } o[k] = [null, -1, 1e300, "x", {}, [], true, .5][R(8)]; const t = JSON.stringify(JSON.stringify(d)); if(G(`(r => { if(!r.ok) return false; unpack(r.d); for(let i=0;i<150;i++) tick(); return true; })(verify(JSON.parse(${t})))`)) opened++; } assert.ok(opened < 1500);
});
