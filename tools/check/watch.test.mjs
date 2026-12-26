// Crime and the police: want and empty houses make it, patrols and solved cases keep it down
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.base = (o={}) => { newTown({map:"river",seed:1,...o}); S.money = 9e8; S.grace = 1e9; const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }; R(0,0,130,0); R(20,0,20,-60); R(45,0,45,-60); R(70,0,70,-60); R(20,-60,45,-60); R(45,-60,70,-60); R(20,-30,45,-30);
  const side = (f,use) => zone([...S.edges.values()].filter(e => !e.lock&&f(on(e,e.len/2)[0]-x,on(e,e.len/2)[1]-z)).flatMap(e => [1,-1].map(q => ({e:e.id,q,s0:0,s1:e.len}))),use); side((a,b) => b<-8&&a<40,"flats"); side((a,b) => b<-8&&a>=40&&a<60,"shops"); side((a,b) => b<-8&&a>=60,"flats"); side((a,b) => b>=-8&&a<78,"works"); }`);
G(`globalThis.put = (k,q=1) => { for(let s=80;s<125;s+=2){ const [x,z] = S.start, p = snap(x+s,z,3); if(!p.e) continue; const r = placeLot({use:"civic",k,v:2,look:1,size:"L",w:13,d:9.2,on:{e:p.e,q,s:nearest(edge(p.e),x+s,z).s}}); if(r.ok&&lot(r.id).e){ lot(r.id).b.done = S.tick-1; hourly(); return r.id; } } throw Error("no room for "+k); }`);
G("base()"); run(DAY * 7); G("globalThis.saved = packed(); globalThis.again = () => unpack(JSON.parse(saved)); globalThis.risk = () => sum([...S.lots.values()],riskOf)"); const pop = G("D.sum.pop");
test("the town of the tests is large enough", () => assert.ok(pop > 300, "" + pop));
test("want makes crime, a station and its patrols keep it down, free building has none", () => {
  G("again()"); const a = G("risk()"); G("for(const l of lived()) if(l.b.w) l.b.w.m = 15; D.watch = null"); const b = G("risk()"); assert.ok(b > a * 1.1, [a, b].join()); G("again()"); G("put('police station')"); G("D.watch = null"); const c = G("risk()"); assert.ok(c < a, [a, c].join()); run(DAY * 2); assert.ok(G("its('watch').seen.length") > 4); assert.ok(G("risk()") < a * .8);
  G("base({mode:'free'})"); run(DAY * 2); assert.equal(G("S.x.watch?.list.length||0"), 0);
});
test("a call is answered by a car that is near, cases are opened, solved or given up, and people notice", () => {
  G("again(); put('police station')"); run(DAY); const id = G("[...S.lots.values()].filter(l => l.use==='shops'&&up(l))[0].id"); const before = J(`bizOf(lot(${id})).s`); G(`S.calls = []; S.soon = [[S.tick+1,"guard",${id}]]`); run(60); assert.equal(G("its('watch').list.at(-1)[1]"), id); const now = J(`bizOf(lot(${id})).s`); assert.ok(now[0] + now[1] < before[0] + before[1] + 1);
  assert.ok(G("S.calls.some(c => c.k==='guard'&&c.st>0)||S.care.guard.length>0")); run(1500); assert.equal(G(`S.calls.some(c => c.k==='guard'&&c.lot===${id}&&S.tick-c.t>1400)`), false); assert.ok(G("S.care.guard.length") > 0);
  const fear = G("sum(lived(),fearAt)"); assert.ok(fear > 0); G("for(const c of its('watch').list) c[5] = 1"); assert.ok(G("sum(lived(),fearAt)") < fear);
});
test("detectives work at open cases; without them they go cold", () => {
  const go = n => { G("again()"); G(`globalThis.P_ = put('police station')`); if(n) G(`addAnnex(P_,"Detective office"); for(const l of S.lots.values()) if(l.of) l.b.done = S.tick-1`); G("S.opts.calm = false; its('watch').list = Array.from({length:12},(_,i) => { const l = lived()[i]; return [S.tick-i,l.id,l.x,l.z,0,0,2]; }); its('watch').now = {n:12,caught:0}"); run(DAY * 5); return J("its('watch').list.slice(0,12).map(q => q[5])"); };
  const a = go(0), b = go(1), n = l => l.filter(v => v === 2).length; assert.ok(n(b) >= n(a) + 2, [n(a), n(b)].join()); assert.ok(a.includes(3));
});
test("cars on patrol come home again, nobody drives for ever, and a jam does not follow", () => { G("again(); put('police station')"); let most = 0; for(let i = 0; i < 48; i++){ run(120); most = Math.max(most, G("[...S.cars.values(),...S.queue].filter(c => c.k==='guard').length")); } assert.ok(most >= 1 && most <= 5, "" + most); assert.ok(G("[...S.cars.values()].filter(c => c.k==='guard').every(c => S.tick-c.t<DAY)")); });
test("saved in the middle, the same goes on; a broken file does no harm", () => {
  G("again(); put('police station')"); run(1700); const a = G("packed()"); run(DAY); const b = J("[S.x.watch,S.money,S.rng]"); G(`unpack(verify(${a}).d)`); run(DAY); assert.deepEqual(J("[S.x.watch,S.money,S.rng]"), b);
  for(const w of ["d.x.watch = 1", "d.x.watch.list = [[1,2]]", "d.x.watch.seen = [['a',1,2]]", "d.x.watch.now = null", "d.calls.push({id:1,k:'guard',lot:-4})", "d.x.watch.hist = [null]"]) assert.ok(G(`(() => { const d = ${a}; ${w}; const r = verify(d); if(!r.ok) return false; unpack(r.d); for(let i=0;i<900;i++) tick(); return true; })()`), w);
});
