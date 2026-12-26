// Districts: what their rules do, borders that move, whole blocks, row houses
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), HOUR = G("HOUR"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.base = (use = "flats") => { newTown({map:"river",seed:1}); S.money = 9e8; S.grace = 1e9; S.opts.calm = true; lay_("avenue",[-32,20],[30,10],[90,8]); quarter(-20,16,3,76,30); lay_("street",[-20,-22],[70,-22]); if(use) zone_(use,[-20,-3],[10,-3],[40,-3],[70,-3],[-5,-22],[25,-22]); };
  globalThis.quart = (o = {},rules = {}) => { const r = setPart([[-40,30],[100,30],[100,-90],[-40,-90]],"All"); if(!r.ok) throw Error(r.err); for(const k in rules) setRule(r.id,k,true); for(const k in o) setOpt(r.id,k,o[k]); return r.id; };`);
test("floors: nothing higher is built than a district allows, and what cannot be lower is not built", () => {
  G("base('flats'); quart({floors:5}); S.x; D.sum.pop"); run(DAY * 9); assert.ok(G("[...S.lots.values()].filter(l => l.b).length") > 5); assert.ok(G("[...S.lots.values()].filter(l => l.b).every(l => FLOORS_[l.b.v]<=5)"));
  assert.equal(G("highest({rules:{},o:{floors:3}})"), 2); assert.equal(G("highest({rules:{low:true},o:{floors:12}})"), 2); assert.equal(G("highest(null)"), 10); G("base('towers'); quart({floors:8})"); run(DAY * 4); assert.equal(G("[...S.lots.values()].filter(l => l.b).length"), 0);
});
test("style: new houses are of the style of the district, the town around keeps its own", () => {
  G("base('flats'); quart({kind:'j'})"); run(DAY * 6); const k = J("[...S.lots.values()].filter(l => l.b).map(l => KINDS.flats.find(q => q[0]===l.b.k)?.[5]||'')"); assert.ok(k.length > 5 && k.every(s => s.includes("j")), k.join()); assert.equal(G("partStyle"), null);
});
test("people before cars: half speed inside, not outside; quieter; taken back it is as before", () => {
  G("base('low')"); const e = G("[...S.edges.values()].find(e => !e.lock&&e.k==='street').id"), a = G(`topSpeed(edge(${e}))`); G("globalThis.id_ = order(() => ({ok:true,id:quart()})).id"); assert.equal(G(`topSpeed(edge(${e}))`), a); G("order(() => setRule(id_,'foot',true))"); assert.ok(Math.abs(G(`topSpeed(edge(${e}))`) - a / 2) < 1e-9); assert.equal(G(`gain("hush",edge(${e}))`), .6); assert.equal(G("[...footRoads()].some(id => edge(id).lock)"), false); G("undo()"); assert.equal(G(`topSpeed(edge(${e}))`), a);
});
test("heritage: nothing is rebuilt, old houses are worth a visit, the upkeep is paid", () => {
  G("base('low')"); run(DAY * 5); G("globalThis.id_ = quart({},{heritage:true})"); assert.equal(G("oldHouses().length"), 0); G("for(const l of S.lots.values()) if(l.b) l.b.done = S.tick-DAY*20"); const n = G("oldHouses().length"); assert.ok(n > 5); G("sights()"); assert.ok(G("D.pull") > 4); assert.ok(G("kept_(partOf(0,0))")); const o = G("(() => { const o = {}; BILLS.forEach(f => f(o)); return o.quarters; })()"); assert.ok(o <= -600 * n, "" + o); G("setRule(id_,'heritage',false)"); assert.equal(G("oldHouses().length"), 0);
});
test("early, half fares and the price of parking hold inside only", () => {
  G("base('low'); quart({park:3},{early:true,fare:true}); its('parking').fee.bay = 1"); assert.equal(G("feeAt('bay',{x:0,z:0})"), 3); assert.equal(G("feeAt('bay',{x:-150,z:0})"), 1); assert.equal(G("earlyAt({b:{},x:0,z:0})"), true); assert.equal(G("earlyAt({b:{},x:-150,z:0})"), false); assert.equal(G("gain('fare',{x:0,z:0})"), .5); assert.equal(G("gain('fare',{x:-150,z:0})"), 1);
});
test("a border can be moved and gets a new corner; one that crosses itself is refused and changes nothing", () => {
  G("base('low'); globalThis.id_ = quart()"); assert.ok(J("order(() => movePart(id_,[[-40,30],[30,60],[100,30],[100,-90],[-40,-90]]))").ok); assert.equal(G("S.parts.get(id_).p.length"), 5); assert.ok(G("partOf(30,50)")); const was = G("JSON.stringify(S.parts.get(id_))"); assert.equal(J("order(() => movePart(id_,[[-40,30],[100,-90],[100,30],[-40,-90]]))").err, "crossed"); assert.equal(G("JSON.stringify(S.parts.get(id_))"), was); G("undo()"); assert.equal(G("S.parts.get(id_).p.length"), 4);
});
test("the sides around a block are found from any of its streets; outside there is no block", () => {
  G("base(null)"); const at = (x, z) => J(`(() => { const a = [...S.edges.values()].filter(e => !e.lock).map(e => ({e,n:nearest(e,${x},${z})})).sort((p,q) => p.n.d-q.n.d)[0], m = on(a.e,a.n.s), q = (${x}-m[0])*-m[3]+(${z}-m[1])*m[2]>0?1:-1, b = blockSides(a.e,q); return b&&b.map(t => t.e+":"+t.q).sort(); })()`);
  const a = at(-5, 10), b = at(-15, -5), c = at(5, -5); assert.equal(a.length, 4); assert.deepEqual(a, b); assert.deepEqual(a, c); assert.notDeepEqual(at(25, -5), a); assert.equal(at(-30, -5), null); assert.equal(at(80, 0), null);
});
test("row houses stand wall to wall and look alike along a stretch of street", () => {
  G("base('rows')"); run(DAY * 7); const r = J("(() => { const m = new Map(); for(const l of S.lots.values()) if(l.use==='rows'&&l.b){ const k = l.e+':'+l.q+':'+floor(l.s/26); (m.get(k)||m.set(k,[]).get(k)).push([l.b.k,l.b.v,l.w,l.s]); } return [...m.values()]; })()"); assert.ok(r.length > 4); for(const g of r) assert.equal(new Set(g.map(q => q[0] + q[1])).size, 1, JSON.stringify(g)); let gaps = 0, n = 0; for(const g of r){ g.sort((a, b) => a[3] - b[3]); for(let i = 1; i < g.length; i++){ n++; if(g[i][3] - g[i - 1][3] - (g[i][2] + g[i - 1][2]) / 2 < .1) gaps++; } } assert.ok(gaps > n * .5, gaps + " of " + n); assert.ok(G("lived().some(l => l.use==='rows'&&l.b.r>2)"));
});
test("saved and continued it is the same; wishes a file made up are dropped", () => {
  G("base('low'); quart({floors:5,pal:'brick',kind:'e',park:2},{foot:true,heritage:true,fare:true}); setTownLook('white')"); run(DAY * 3); G("globalThis.at = packed()"); run(HOUR * 9); const a = G("packed()"); G("unpack(verify(JSON.parse(at)).d)"); assert.equal(G("[...S.parts.values()][0].o.pal"), "brick"); run(HOUR * 9); assert.equal(G("packed()"), a);
  G("globalThis.b_ = JSON.parse(at); b_.parts[0].o = {floors:99,pal:'constructor',kind:'x',park:-3,evil:1}; b_.parts[0].rules.constructor = true; b_.x.quarters = {pal:'<b>'}; { const r = verify(b_); if(!r.ok) throw Error(r.err); unpack(r.d); }"); assert.equal(G("[...S.parts.values()][0].o"), undefined); assert.equal(G("S.x.quarters.pal"), null); run(HOUR);
});
