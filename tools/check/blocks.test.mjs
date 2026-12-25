import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.field = () => { newTown({map:"river",seed:1,mode:"free"}); S.nodes.clear(); S.edges.clear(); S.next = 1; const d = D.base; derive(); D.base = d.map(() => 0); D.high = () => 0; }`);
test("a grid from three points: so many blocks, every crossing a junction", () => {
  G("field()"); const r = J("order(() => layGrid({a:{x:-60,z:-40},b:{x:60,z:-40},c:{x:10,z:35},k:'avenue',in:'street',u:30,v:25}))"); assert.ok(r.ok, r.err); assert.deepEqual([r.nu, r.nv], [4, 3]); assert.equal(r.left.length, 0); assert.equal(G("S.nodes.size"), 20); assert.equal(G("S.edges.size"), 31); assert.equal(G("[...S.edges.values()].filter(e => e.k==='avenue').length"), 14);
  assert.ok(G("[...S.nodes.values()].every(n => arms(n.id).length>=2)")); assert.ok(G("verify(pack()).ok")); assert.ok(G("undo().ok")); assert.equal(G("S.edges.size"), 0);
});
test("one side of the grid may be a road that is there; the price is what the roads cost, and too little money builds nothing", () => {
  const base = () => G("field(); buildRoad({a:{x:-80,z:0},b:{x:80,z:0},c:null,k:'avenue'})"); base(); const q = "{a:{x:-40,z:0},b:{x:40,z:0},c:{x:0,z:50},k:'street',u:40,v:25}", p = J(`dry(() => layGrid(${q}))`); base(); const r = J(`order(() => layGrid(${q}))`); assert.ok(r.ok, r.err); assert.equal(p.cost, r.cost); assert.equal(r.kept, 1); assert.equal(r.left.length, 0); assert.equal(r.made, 5);
  G("field(); S.mode = 'city'; S.money = 200000"); const b = G("JSON.stringify(pack())"); assert.equal(G(`order(() => layGrid(${q})).err`), "money"); assert.equal(G("JSON.stringify(pack())"), b);
});
test("a second road beside the first, straight and bent, at the same distance all along", () => {
  for(const c of ["null", "[0,-50]"]){ G("field()"); const r = J(`order(() => layTwin({a:{x:-50,z:0},b:{x:50,z:0},c:${c},k:'street',gap:16,sides:[1]}))`); assert.ok(r.ok, r.err); assert.equal(r.made, 2); const d = J("(() => { const [a,b] = [...S.edges.values()]; return [.2,.4,.6,.8].map(t => { const o = on(a,a.len*t); return nearest(b,o[0],o[1]).d; }); })()"); for(const v of d) assert.ok(Math.abs(v - 16) < 1.6, c + " " + d); }
});
test("lines in the water are left out and named, the rest stands", () => {
  G("newTown({map:'coast',seed:3,mode:'free'})"); const r = J("(() => { for(let i=0;i<60;i++){ const x = -150+(i%10)*30, z = -150+floor(i/10)*50; const q = {a:{x,z},b:{x:x+80,z},c:{x,z:z+70},k:'street',u:27,v:24}, r = dry(() => layGrid(q)); if(r.ok&&r.left.length) return r; } return null; })()"); if(r){ assert.ok(r.made > 0); assert.ok(r.left.every(l => typeof l[1].err === "string")); }
});
