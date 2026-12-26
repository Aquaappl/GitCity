// Growing: squares of land, milestones, skills, buildings there is only one of
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), HOUR = G("HOUR"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.base = (land = true) => { newTown({map:"river",seed:1}); S.money = 9e7; S.grace = 1e9; S.opts.calm = true; const [x,z] = S.start, R = (a,b,c,d) => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k:"street"}); if(!r.ok) throw Error(r.err); }; if(land) growth().tiles = firstTiles(); R(0,0,90,0); R(45,0,45,-60); R(0,-45,90,-45); };
  globalThis.homes = () => zone([...S.edges.values()].filter(e => !e.lock).flatMap(e => [1,-1].map(q => ({e:e.id,q,s0:0,s1:e.len}))),"flats");
  globalThis.spot = (k,w=20,d=13) => { for(const e of [...S.edges.values()].filter(e => !e.lock)) for(let s=0;s<e.len;s+=2) for(const q of [1,-1]){ const r = order(() => placeLot({use:"civic",k,v:1,look:1,size:"M",w,d,on:{e:e.id,q,s}})); if(r.ok||r.err==="notyet"||r.err==="onlyone") return r; } return {err:"room"}; };`);
test("a town without squares may build everywhere; one with squares only on its own", () => {
  G("base(false)"); assert.equal(G("S.x?.growth?.tiles??null"), null); assert.ok(G("PERMIT.of(-230,-230)"));
  G("base()"); const T = J("growth().tiles"); assert.ok(T.length >= 9 && T.length < 20, "" + T.length); assert.ok(G("[...S.edges.values()].every(e => e.p.every(p => PERMIT.of(p[0],p[1])))"));
  const out = J("[...Array(25).keys()].filter(t => !growth().tiles.includes(t)).map(t => [t,(t%5+.5)*96-SIZE,(floor(t/5)+.5)*96-SIZE])"); const [, x, z] = out[0];
  const r = J(`order(() => buildRoad({a:snap(${x - 20},${z},3),b:snap(${x + 20},${z},3),c:null,k:"street"}))`); assert.equal(r.err, "edge"); assert.equal(G("S.money"), G("(verify(S),S.money)"));
});
test("squares are bought one beside the other, each dearer than the last; a refused one costs nothing; undo gives the money back", () => {
  G("base()"); const n = G("growth().tiles.length"), far = J("[...Array(25).keys()].filter(t => !growth().tiles.includes(t)&&!nextTo(t,growth().tiles))"), near = J("[...Array(25).keys()].filter(t => !growth().tiles.includes(t)&&nextTo(t,growth().tiles))"), m = G("S.money");
  if(far.length) assert.equal(J(`order(() => buyLand(${far[0]}))`).err, "farland"); assert.equal(J("order(() => buyLand(growth().tiles[0]))").err, "ownland"); assert.equal(J("order(() => buyLand(99))").err, "ownland"); assert.equal(G("S.money"), m);
  const a = G("landPrice()"); assert.ok(J(`order(() => buyLand(${near[0]}))`).ok); assert.equal(G("S.money"), m - a * 100); assert.ok(G("landPrice()") > a); assert.ok(G(`PERMIT.of((${near[0]}%5+.5)*96-SIZE,(floor(${near[0]}/5)+.5)*96-SIZE)`));
  G("undo()"); assert.equal(G("growth().tiles.length"), n); assert.equal(G("S.money"), m); assert.ok(!G(`PERMIT.of((${near[0]}%5+.5)*96-SIZE,(floor(${near[0]}/5)+.5)*96-SIZE)`));
  G("S.money = 100"); assert.equal(J(`order(() => buyLand(${near[0]}))`).err, "money"); G("S.money = 9e9"); for(let i = 0; i < 25; i++) G("(() => { const t = [...Array(25).keys()].find(t => !growth().tiles?.includes(t)&&growth().tiles&&nextTo(t,growth().tiles)); if(t!==undefined) order(() => buyLand(t)); })()"); assert.equal(G("growth().tiles"), null); assert.equal(J("order(() => buyLand(3))").err, "allland");
});
test("a milestone needs its months in a row, gives a point and money once", () => {
  G("base(); growth(); D.sum.pop = 320; globalThis.m0 = S.money; milesMonth()"); assert.deepEqual(J("growth().got.map(q => q[0])"), ["people1"]); assert.equal(G("growth().points"), 1); assert.ok(G("S.money > m0")); G("milesMonth()"); assert.equal(G("growth().points"), 1);
  G("S.books.push({m:1,open:0,close:200000}); milesMonth(); milesMonth()"); assert.equal(G("growth().streak.purse1"), 2); G("S.books.push({m:2,open:0,close:0}); milesMonth()"); assert.equal(G("growth().streak.purse1"), undefined);
  G("S.books.push({m:3,open:0,close:200000}); milesMonth(); milesMonth(); milesMonth()"); assert.ok(J("growth().got.map(q => q[0])").includes("purse1"));
});
test("a point buys a step, the second costs two, and each step does what it says", () => {
  G("base(); growth().points = 3"); const was = G(`GAINS.ill.find(f => String(f).includes("nurses"))()`); assert.ok(J(`order(() => learn("nurses"))`).ok); const one = G(`GAINS.ill.find(f => String(f).includes("nurses"))()`); assert.ok(one < was); assert.ok(J(`order(() => learn("nurses"))`).ok); assert.ok(G(`GAINS.ill.find(f => String(f).includes("nurses"))()`) < one); assert.equal(G("growth().points"), 0); assert.equal(J(`order(() => learn("nurses"))`).err, "gone"); assert.equal(J(`order(() => learn("repair"))`).err, "points"); assert.equal(J(`order(() => learn("constructor"))`).err, "gone");
});
test("a signature building has to be earned and stands once; what it does ends when it is gone", () => {
  G("base(false)"); assert.equal(J(`spot("Town hall")`).err, "notyet"); G("D.sum.pop = 900"); const r = J(`spot("Town hall")`); assert.ok(r.ok, r.err); G("D.sum.pop = 900"); assert.equal(J(`spot("Town hall")`).err, "onlyone");
  G("homes()"); run(DAY * 4); const id = G(`theOne("Town hall").id`); assert.ok(G("S.lots.get(" + id + ").b.done < S.tick")); assert.ok(G(`upOne("Town hall")||shut(theOne("Town hall"))`)); assert.ok(J(`order(() => clearLot(${id}))`).ok); assert.equal(G(`theOne("Town hall")`), undefined);
});
test("continuing from a save is the same as playing on; an old save has all its land; damaged growth is put right", () => {
  G("base(); homes(); growth().points = 2; learn('bicycles')"); run(DAY * 2); G("globalThis.at = packed()"); run(HOUR * 12); const a = G("packed()"); G("unpack(JSON.parse(at))"); run(HOUR * 12); assert.equal(G("packed()"), a);
  G("globalThis.old = JSON.parse(at); delete old.x.growth; unpack(verify(old).d)"); assert.ok(G("PERMIT.of(-230,-230)")); run(HOUR);
  for(const bad of ["5", "null", "{tiles:'x'}", "{tiles:[99],got:[],points:1,skills:{},streak:{}}", "{tiles:null,got:[['constructor',3],['people1',5]],points:1e9,skills:{constructor:1,nurses:7,repair:1},streak:{x:1}}"]){ G(`globalThis.b_ = JSON.parse(at); b_.x.growth = ${bad}; { const r = verify(b_); if(!r.ok) throw Error("refused"); unpack(r.d); }`); run(HOUR); assert.ok(G("growth().points <= 60")); assert.ok(J("growth().got").every(q => q[0] !== "constructor")); assert.ok(!("constructor" in Object.fromEntries(Object.entries(J("growth().skills"))) && Object.hasOwn(J("growth().skills"), "constructor"))); }
});
// The case of the review: a square bought, the clock moves on, the order is taken back
const town = () => { G("newTown({seed:1}); past = []; growth().tiles = firstTiles()"); const t = G("[...Array(25).keys()].find(t => !growth().tiles.includes(t)&&nextTo(t,growth().tiles))"); return {t, own:J("growth().tiles"), cost:G("landPrice()")}; }, owns = t => G(`PERMIT.of((${t}%5+.5)*96-SIZE,(floor(${t}/5)+.5)*96-SIZE)`);
test("a square taken back later is sold: money, heading and ground go together", () => {
  const {t, own, cost} = town(), m = G("S.money"); assert.ok(J(`order(() => buyLand(${t}))`).ok); G("tick()"); assert.ok(owns(t)); assert.equal(G("S.money"), m - cost * 100); assert.equal(G("S.month.land"), -cost * 100); assert.ok(J("undo()").ok);
  assert.equal(G("S.money"), m); assert.deepEqual(J("growth().tiles"), own); assert.ok(!owns(t)); assert.equal(G("S.month.land||0"), 0); assert.equal(G("S.month.build||0"), 0); assert.equal(G("landPrice()"), cost); assert.equal(J(`(([x,z]) => buildRoad({a:snap(x-20,z,3),b:snap(x+20,z,3),c:null,k:"street"}))([(${t}%5+.5)*96-SIZE,(floor(${t}/5)+.5)*96-SIZE])`).ok, false, "no building there any more");
});
test("what stands on a new square goes first, then the square", () => {
  G("base()"); const own = J("growth().tiles"), m = G("S.money"), near = J("[...Array(25).keys()].filter(t => !growth().tiles.includes(t)&&nextTo(t,growth().tiles))")[0]; assert.ok(J(`order(() => buyLand(${near}))`).ok); G("tick()");
  const r = J(`(() => { const x = (${near}%5+.5)*96-SIZE, z = (floor(${near}/5)+.5)*96-SIZE; for(let a=-40;a<40;a+=8) for(let b=-40;b<40;b+=8){ const r = order(() => placeThings([["oak",x+a,z+b,0,1]])); if(r.ok) return r; } return {err:"none"}; })()`); assert.ok(r.ok, r.err); G("tick()"); const n = G("S.things.size");
  assert.ok(J("undo()").ok); assert.equal(G("S.things.size"), n - 1); assert.ok(owns(near)); assert.ok(J("undo()").ok); assert.deepEqual(J("growth().tiles"), own); assert.equal(G("S.money"), m);
});
test("the last square opens the whole map; taken back later it closes again", () => {
  G("newTown({seed:1}); past = []; S.money = 9e9; growth().tiles = [...Array(24).keys()]"); const m = G("S.money"); assert.ok(J("order(() => buyLand(24))").ok); assert.equal(G("growth().tiles"), null); G("tick()"); assert.ok(J("undo()").ok); assert.equal(G("growth().tiles.length"), 24); assert.ok(!owns(24)); assert.equal(G("S.money"), m);
});
test("over the end of a month, and through a save", () => {
  const {t, own, cost} = town(); run(DAY - G("S.tick%DAY") - 1); const m = G("S.money"); G(`order(() => buyLand(${t}))`); run(3); assert.equal(G("S.books.at(-1).land"), -cost * 100); const b = J("S.books"), m1 = G("S.money"); assert.ok(J("undo()").ok); assert.deepEqual(J("S.books"), b); assert.equal(G("S.money") - m1, cost * 100); assert.equal(G("S.month.land"), cost * 100); assert.deepEqual(J("growth().tiles"), own);
  G(`order(() => buyLand(${t})); tick(); unpack(verify(JSON.parse(packed())).d); past = []`); const a = G("packed()"); assert.equal(J("undo()").ok, false); assert.equal(G("packed()"), a); assert.ok(owns(t), "bought is bought once the town was opened anew");
  G(`order(() => buyLand([...Array(25).keys()].find(t => !growth().tiles.includes(t)&&nextTo(t,growth().tiles)))); tick(); undo(); unpack(verify(JSON.parse(packed())).d)`); assert.deepEqual(J("growth().tiles"), J(`${JSON.stringify([...own, t])}`));
});
test("points: what was spent comes back, what was won since stays", () => {
  G("base(); past = []; growth().points = 3; order(() => learn('nurses')); tick(); growth().points += 1"); assert.deepEqual(J("[growth().points,growth().skills]"), [3, {nurses:1}]); assert.ok(J("undo()").ok); assert.deepEqual(J("[growth().points,growth().skills]"), [4, {}]);
});
test("money lent, given or paid back is no income: no milestone for it", () => {
  G("base(); S.books.push({open:0,close:5e6,loan:4e6,build:9e5,home:1e5})"); assert.equal(G("mileState('purse1').v"), 1000); G("S.books.push({open:0,close:1e5,repay:-2e5,home:4e5,build:-1e5})"); assert.equal(G("mileState('purse1').v"), 3000);
});
