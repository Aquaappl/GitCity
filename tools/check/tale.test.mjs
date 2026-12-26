// What happened, and the views that are kept
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), HOUR = G("HOUR"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.base = () => { newTown({map:"river",seed:1}); S.money = 9e8; S.grace = 1e9; S.opts.calm = true; lay_("avenue",[-32,20],[30,10],[90,8]); quarter(-20,16,2,50,30); zone_("low",[-20,-3],[10,-3]); };`);
test("a public building is told once, on the day it is finished, with its place", () => {
  G("base()"); const id = G(`(() => { const p = snap(-20,-5,8), r = order(() => placeLot({use:"civic",k:"fire station",v:1,look:1,size:"M",w:11,d:9.2,on:{e:p.e,q:1,s:nearest(edge(p.e),p.x,p.z).s}})); if(!r.ok) throw Error(r.err); return r.id; })()`); assert.equal(G("(S.x?.tale?.l||[]).length"), 0); run(DAY * 3);
  const l = J("S.x.tale.l").filter(q => q[1] === "built"); assert.equal(l.length, 1, JSON.stringify(l)); assert.equal(l[0][4], id); assert.equal(l[0][5], "fire station"); assert.ok(Math.abs(l[0][0] - G(`lot(${id}).b.done`)) <= HOUR);
});
test("fires keep their place even when nothing stands there any more; milestones and dangers are told", () => {
  const n = J("S.x.tale.l").length; G(`event("burnt",{id:99999,k:"cinema",x:12,z:-7}); event("mile","people1"); event("hazardEnd",{k:"storm",cost:900})`); const l = J("S.x.tale.l").slice(n); assert.deepEqual(l.map(q => q[1]), ["burnt", "mile", "hazard"]); assert.deepEqual(l[0].slice(2, 4), [12, -7]);
});
test("the list does not grow for ever, and fires go first", () => { G(`for(let i=0;i<300;i++) tale(i%2?"burnt":"mile",0,0,0,"people1")`); assert.equal(G("S.x.tale.l.length"), G("TALE")); assert.ok(G(`S.x.tale.l.filter(q => q[1]==="mile").length`) >= 150); });
test("views are kept, limited and removed", () => { G("base()"); for(let i = 0; i < 30; i++) G(`order(() => keepView({n:"${i}",e:[1,2,3,4,5,6],f:40,h:12,s:""}))`); assert.equal(G("S.x.views.l.length"), G("VIEWS")); assert.equal(J(`order(() => keepView({n:"x",e:[1,2,3,4,5,6],f:40,h:null,s:""}))`).err, "many"); G("order(() => dropView(0))"); assert.equal(G("S.x.views.l[0].n"), "1"); G("setLeg(99)"); assert.equal(G("S.x.views.sec"), 20); });
test("a view or a line that a file made up is dropped, the town stays", () => {
  G("base()"); run(HOUR * 3); G("globalThis.at = packed()"); for(const [k, bad] of [["views", "7"], ["views", "{l:[{n:'a',e:[1,2,3,4,5,1e99],f:40},{n:'b',e:[1,2,3,4,5,6],f:40,h:99,s:'<b>'},null],sec:-4}"], ["tale", "'x'"], ["tale", "{l:[[1,'evil',0,0,0,'x'],[1,'built',0,0,0,{}],[5,'built',0,0,3,'cinema']],lines:'q'}"]]){ G(`globalThis.b_ = JSON.parse(at); b_.x = {...b_.x,${k}:${bad}}; { const r = verify(b_); if(!r.ok) throw Error(r.err); unpack(r.d); }`); run(HOUR * 2); }
  assert.equal(G("S.x.tale.l.length"), 1);
});
