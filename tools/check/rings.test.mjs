// Full roads that wait for each other in a ring: they must not stand for ever
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.ring = (gap) => { newTown({map:"river",seed:1}); S.money = 9e8; S.opts.calm = true; const [X,Z] = S.start, C = [[60,-60],[95,-60],[95,-25],[60,-25]].map(([a,b]) => [X+a,Z+b]); lay_("street",...C.slice(0,2)); lay_("street",C[1],C[2]); lay_("street",C[2],C[3]); lay_("street",C[3],C[0]);
  const at = (x,z) => [...S.nodes.values()].reduce((a,b) => hypot(a.x-x,a.z-z)<hypot(b.x-x,b.z-z)?a:b).id, N = C.map(c => at(...c)), R = N.map((n,i) => { const m = N[(i+1)%4], e = [...S.edges.values()].find(e => e.a===n&&e.b===m||e.a===m&&e.b===n); return e.a===n?e.id:-e.id; });
  // Every lane as full as it can be, everybody goes round and round and then stops half way along a road
  let id = 9e5; R.forEach((r,i) => { const e = edge(abs(r)), way = Array.from({length:9+i},(_,k) => R[(i+k)%4]); let s = lineAt(r); while(s-1>backOf(e,startOf(r))-1.2){ const c = {id:id++,k:"visit",r:way,i:0,s:s-1.05,l:0,u:-1,v:0,w:0,p:0,go:0,n:1,from:0,to:0,t:S.tick,at:S.tick,out:0}; c.s = s-long(c)/2; if(c.s<backOf(e,startOf(r))) break; S.cars.set(c.id,c); s -= long(c)+gap; } }); startTraffic(); };`);
test("a closed ring of full roads begins to move, one place at a time, and empties", () => {
  G("ring(GAP)"); const n = G("S.cars.size"); assert.ok(n > 24, "" + n); G("globalThis.was = new Map([...S.cars.values()].map(c => [c.id,c.r[c.i]])); globalThis.gone_ = () => [...was].filter(([id,r]) => S.cars.get(id)?.r[S.cars.get(id).i]!==r).length"); run(500); assert.equal(G("gone_()"), 0, "it does stand"); const x = G("[...S.cars.values()].every(c => c.v<.02)"); assert.ok(x); run(2500); assert.ok(G("D.rings") > 0); assert.ok(G("gone_()") >= 4); run(18000); assert.ok(G("S.cars.size") < n / 3, "still there: " + G("S.cars.size"));
});
test("nobody drives through anybody while it opens", () => {
  G("ring(GAP)"); for(let i = 0; i < 160; i++){ run(25); const bad = J(`(() => { const o = []; for(const L of D.lanes.values()) for(let i=1;i<L.length;i++) if(L[i-1].s-long(L[i-1])/2-L[i].s-long(L[i])/2<-.12) o.push([L[i].id,L[i-1].s-L[i].s]); return o; })()`); assert.deepEqual(bad, []); }
});
test("saved in the middle of it, the same happens again", () => { G("ring(GAP)"); run(640); G("globalThis.at = packed()"); run(900); const a = G("packed()"); G("unpack(JSON.parse(at))"); run(900); assert.equal(G("packed()"), a); });
test("a road that is only busy is left alone", () => { G("ring(GAP+1.6)"); run(4000); assert.equal(G("D.rings||0"), 0); });
