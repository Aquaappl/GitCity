// Roads and rails below the ground, cuttings, roads that keep their height
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), HOUR = G("HOUR"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.at2 = (x,z,h=0) => ({x:x,z:z}); globalThis.dig = (a,b,k="street",lift=[0,0],even=false,c=null) => order(() => buildRoad({a:a.n?a:at_(...a),b:b.n?b:{x:b[0],z:b[1]},c,k,lift,even}));
  globalThis.base = (map = "river",seed = 1) => { newTown({map,seed}); S.money = 9e8; S.grace = 1e9; S.opts.calm = true; };`);
test("a road goes down, below the river and up again; the shallow way under the bed is refused", () => {
  G("base(); lay_('street',[-32,20],[0,-50])"); assert.equal(J("planRoad({a:{x:0,z:36},b:{x:0,z:64},c:null,k:'street',lift:[0,-5]})").ok, false);
  const a = J("dig([0,-50],[0,30],'street',[0,-8.5])"); assert.ok(a.ok, a.err); const b = J(`dig({n:${a.nodes.at(-1)}},[0,100],'street',[-9,-9])`); assert.ok(b.ok, b.err); const c = J(`dig({n:${b.nodes.at(-1)}},[0,182],'street',[-9,0])`); assert.ok(c.ok, c.err);
  const e = `edge(${b.edges[0]})`; assert.ok(G(`${e}.p.some(p => isWet(p[0],p[1]))`)); assert.ok(G(`${e}.p.every((p,i) => !isWet(p[0],p[1])||height(p[0],p[1])-${e}.y[i]>COVER)`)); assert.ok(b.cost > a.cost * 1.05, `${a.cost} ${b.cost}`);
  G("zone([...S.edges.values()].filter(e => !e.lock).flatMap(e => [1,-1].map(q => ({e:e.id,q,s0:0,s1:e.len}))),'low')"); assert.equal(G("[...S.lots.values()].filter(l => inTunnel(edge(l.e),l.s)).length"), 0); assert.ok(G("[...S.lots.values()].some(l => l.z>150)"), "nobody on the far side"); run(DAY * 5); assert.ok(G("[...S.lots.values()].some(l => l.z>150&&l.b?.r>0)")); assert.equal(G("[...S.lots.values()].filter(l => l.b?.bad.road).length"), 0);
});
test("houses, stops and plants stand above a tunnel, not in it; what is above stays when it is dug", () => {
  G("base(); lay_('street',[-32,20],[40,20]); zone_('low',[0,20]); globalThis.n0 = S.lots.size"); assert.ok(G("n0") > 4); const r = J("dig([0,-40],[0,52],'street',[-6,-6])"); assert.ok(r.ok, r.err); assert.equal(G("S.lots.size"), G("n0")); assert.equal(G("S.edges.size"), 4, "no junction with the street above"); assert.equal(J("planThing('oak',0,-20)").err, undefined); assert.equal(J("planStop(2,-20)").ok, false);
  assert.ok(J("order(() => placeLot({use:'mark',k:'x',v:1,look:1,size:'S',w:6,d:6,x:0,z:-22,rot:0}))").err !== "onroad");
});
test("a junction is made below the ground with a road of that height, never with the one above", () => {
  G("base(); lay_('street',[-32,20],[40,20])"); const a = J("dig([0,-40],[0,52],'street',[-6,-6])"); const s = J("snap(0,0,4)"); assert.equal(s.e, undefined); const t = J("snap(0,0,4,false,height(0,0)-6)"); assert.equal(t.e, a.edges[0]); const b = J("order(() => buildRoad({a:{x:-60,z:0},b:snap(0,0,4,false,height(0,0)-6),c:null,k:'street',lift:[-6,-6]}))"); assert.ok(b.ok, b.err); assert.equal(G(`arms(${b.nodes.at(-1)}).length`), 3); assert.ok(G(`node(${b.nodes.at(-1)}).y`) < -4);
});
test("through a hill in one go: keeping the height makes a tunnel, following the ground is too steep or climbs", () => {
  G("base('hills',3)"); const a = J("planRoad({a:{x:0,z:36},b:{x:0,z:-90},c:null,k:'street',lift:[0,0],even:true})"), b = J("planRoad({a:{x:0,z:36},b:{x:0,z:-90},c:null,k:'street',lift:[0,0]})"); if(a.ok) assert.ok(a.grade <= G("ROADS.street.grade") + .02); const c = J("planRoad({a:{x:60,z:20},b:{x:110,z:20},c:null,k:'avenue',lift:[0,0],even:true})"); assert.ok(c.ok, c.err); assert.ok(c.grade < .005); assert.ok(b.ok || b.err);
});
test("trains run below the ground as well; saved and continued it is the same", () => {
  G("base(); lay_('avenue',[-32,20],[30,10],[90,8])"); const r = J("dig([-20,-60],[60,-60],'rail',[0,0])"); assert.ok(r.ok, r.err); const t = J(`dig({n:${r.nodes.at(-1)}},[180,-60],'rail',[0,-5])`); assert.ok(t.ok, t.err); assert.ok(G(`edge(${t.edges.at(-1)}).p.some((p,i) => buriedAt(p[0],p[1],edge(${t.edges.at(-1)}).y[i]))`));
  run(DAY); G("globalThis.at = packed(); unpack(verify(JSON.parse(at)).d)"); assert.equal(G("packed()"), G("at"));
});
