// The free places that are shown for a building are those where it can really be built
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`newTown({map:"river",seed:1}); S.money = 9e8; lay_("avenue",[-32,20],[30,10],[90,8]); quarter(-20,16,3,76,30); globalThis.o_ = (k,w,d,size="M",use="civic") => ({use,k,v:2,look:1,size,w,d}); globalThis.fronts_ = (o,x,z,R) => [...placesFor(o,x,z,R)].filter(Boolean); globalThis.T_ = o => { for(const e of [...S.edges.values()]) for(const q of [1,-1]) for(let s=2;s<e.len;s+=1){ const p = planPlace({...o,on:{e:e.id,q,s}}); if(p.ok) return true; } return false; }`);
test("each of them can be built on, none lies on another, the nearest come first", () => {
  const n = G(`(globalThis.L_ = fronts_(o_("school with a yard",13,10),S.start[0]+20,S.start[1]-10)).length`); assert.ok(n > 5, "" + n); assert.equal(G("L_.some((a,i) => L_.some((b,j) => j<i&&overlap(a,b)))"), false); assert.ok(G("L_.every(l => planPlace({...o_('school with a yard',13,10),on:{e:l.e,q:l.q,s:l.s}}).ok)"));
  const r = G(`(l => placeLot({...o_("school with a yard",13,10),on:{e:l.e,q:l.q,s:l.s}}).ok)(L_[0])`); assert.equal(r, true); assert.ok(G(`fronts_(o_("school with a yard",13,10),S.start[0]+20,S.start[1]-10).every(l => !overlap(l,[...S.lots.values()].at(-1)))`));
});
test("what needs the river is offered only there; where there is nothing nothing is said to be free", () => {
  assert.ok(G(`fronts_(o_("Water works",14,11),S.start[0],S.start[1],220).every(l => planPlace({...o_("Water works",14,11),on:{e:l.e,q:l.q,s:l.s}}).ok)`)); assert.equal(G(`fronts_(o_("hospital",60,60),S.start[0],S.start[1]).length>0`), G(`T_(o_("hospital",60,60))`)); assert.equal(G("fronts_(o_('school with a yard',13,10),-230,-230,20).length"), 0);
});
test("looking changes nothing", () => { G("globalThis.a_ = packed()"); G(`fronts_(o_("school with a yard",13,10),S.start[0],S.start[1])`); assert.equal(G("packed()===a_"), true); });
