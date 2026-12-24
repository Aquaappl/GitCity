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
  G("field()"); assert.equal(G("look(0,0,20,0,'avenue',null,[0,5])").err, "steep"); G("newTown({seed:3}); S.money = 50"); const [x, z] = G("D.start"), s = G("JSON.stringify([...S.nodes])"); assert.equal(G(`road(${x},${z},${x},${z + 40})`).err, "money"); assert.equal(G("S.money"), 50); assert.equal(G("JSON.stringify([...S.nodes])"), s);
});
test("a thousand random orders on every map keep the graph sound", () => {
  for(const map of ["river", "meet", "coast", "hills"]){ let made = 0, r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, P = () => Math.round((R() * 2 - 1) * 110);
    G(`newTown({map:"${map}",seed:5,mode:"free"})`); for(let i = 0; i < 250; i++){ const k = ["lane", "street", "avenue", "oneway", "path"][Math.floor(R() * 5)], [a, b, c, d] = [P(), P(), P(), P()], bend = R() < .4 ? `[${P()},${P()}]` : "null";
      if(R() < .2) G(`(e => e&&removeRoad(e))(snap(${a},${b},14).e)`); else if(G(`road(${a},${b},${c},${d},"${k}",${bend},[${R() < .2 ? 4 : 0},${R() < .2 ? 4 : 0}])`).ok) made++; if(i % 25 === 0) sound(); }
    sound(); assert.ok(made > 25, map + " " + made); }
});
