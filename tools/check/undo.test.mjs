// Every command of the player, taken back: at once, after the clock has moved, over the end of a month. One table for all of them; the last test finds commands that are missing here
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync, readdirSync} from "node:fs"; import {rules} from "./play.mjs";
const G = await rules(), J = c => JSON.parse(G(`JSON.stringify(${c})`)), run = n => G(`for(let i=0;i<${n};i++) tick()`);
// A small town with people in it. uBack() brings it back as it was
G(`globalThis.uStart = () => { newTown({map:"river",seed:1}); S.money = 2e8; S.month = freshMonth(); const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }, Z = (a,b,use) => { const s = snap(x+a,z+b,4); zone([1,-1].map(q => ({e:s.e,q,s0:0,s1:1e3})),use); };
  R(0,0,90,0,"avenue"); for(const i of [30,60,90,0]) R(i,0,i,-90); for(const j of [-30,-60,-90]) R(0,j,90,j); for(const j of [-30,-60]) for(const i of [15,45,75]) Z(i,j,i===45?"shops":"low"); };
globalThis.uAt = (x,z,r=3) => snap(S.start[0]+x,S.start[1]+z,r); globalThis.uHouse = (use="low") => [...S.lots.values()].find(l => l.b&&l.use===use&&!l.pin); globalThis.uEmpty = () => [...S.lots.values()].find(l => !l.b);
globalThis.uStops = () => [...S.stops.keys()].filter((id,i) => i%2===0); globalThis.uLine = () => { for(const [x,z] of [[15,-30],[45,-30],[75,-30]]) putStop(S.start[0]+x,S.start[1]+z,true); const r = makeLine(uStops(),false); if(!r.ok) throw Error(r.err); };
globalThis.uTrack = () => { const r = buildRoad({a:snap(S.start[0]-25,S.start[1]-107,3,true),b:snap(S.start[0]+268,S.start[1]-107,3,true),c:null,k:"rail"}); if(!r.ok) throw Error(r.err); };
globalThis.uPut = (k,w=13,d=9.2) => { const z = S.start[1]; if(!snap(S.start[0]+150,z,3).e) for(const r of [buildRoad({a:snap(S.start[0]+90,z,3),b:snap(S.start[0]+180,z,3),c:null,k:"street"})]) if(!r.ok) throw Error(r.err); for(const q of [1,-1]) for(let s=8;s<86;s+=2){ const p = snap(S.start[0]+90+s,z,3); if(!p.e) continue; const r = placeLot({use:"civic",k,v:2,look:1,size:"L",w,d,on:{e:p.e,q,s:nearest(edge(p.e),S.start[0]+90+s,z).s}}); if(r.ok&&lot(r.id).e){ lot(r.id).b.done = S.tick-1; D.count++; hourly(); return r.id; } } throw Error("no room for "+k); };
globalThis.uOwn = () => Object.fromEntries(ownNow()); globalThis.uPicture = () => JSON.stringify([...KEEP.map(k => [...S[k]||[]].map(([id,o]) => [id,Object.entries(bare[k](o)).sort((a,b) => a[0]<b[0]?-1:1)]).sort((a,b) => a[0]-b[0])),Object.entries(uOwn()).sort(),[...S.felled].sort((a,b) => a-b),S.land&&[...S.land].some(v => v)?[...S.land]:null]);
globalThis.uLedger = () => Object.fromEntries(Object.entries(S.month).filter(([k,v]) => v)); globalThis.uText = () => JSON.stringify(pack());`);
G("uStart()"); run(2880 * 2 + 1261); G("globalThis.uTown = uText(); globalThis.uBack = () => { unpack(JSON.parse(uTown)); past = []; }");
// name: [what is done, {before: what has to be there first, final: a fact as soon as the clock has moved, pays: the heading it is booked under}]
const site = `{use:'shops',k:'cinema',v:2,look:3,size:'S',w:7,d:5.2}`, CASES = {
  buildRoad:["buildRoad({a:uAt(90,-90),b:uAt(120,-90),c:null,k:'street'})", {pays:"build"}],
  removeRoad:["removeRoad(uAt(45,-90).e)", {pays:"build"}],
  zone:["zone([{e:uAt(45,-90).e,q:1,s0:0,s1:1e3}],'flats')"],
  unzone:["unzone([1,-1].map(q => ({e:uW,q,s0:0,s1:1e3})))", {before:"globalThis.uW = uHouse().e; clearLot(uHouse().id)"}],
  placeLot:[`placeLot({...${site},on:{e:uAt(30,-75).e,q:1,s:15}})`, {pays:"build"}],
  placeRow:[`placeRow(${site},[{e:uAt(30,-75).e,q:1,s0:4,s1:26}])`, {pays:"build"}],
  moveLot:[`moveLot(uW,{on:{e:uAt(60,-75).e,q:1,s:15}})`, {before:`globalThis.uW = placeLot({...${site},on:{e:uAt(30,-75).e,q:1,s:15}}).id`, pays:"build"}],
  clearLot:["clearLot(uHouse().id)", {pays:"build"}],
  setPin:["setPin(uHouse().id,true)"],
  setLook:["setLook(uHouse().id,7)"],
  setTax:["setTax('home',14)"],
  placeThings:["placeThings([['oak',S.start[0]-40,S.start[1]-40,0,1],['oak',S.start[0]-46,S.start[1]-40,0,1]])", {pays:"build"}],
  layArea:["layArea('lawn',[[-60,-60],[-40,-60],[-40,-40],[-60,-40]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]))", {pays:"build"}],
  clearThings:["({ok:clearThings(S.start[0]-40,S.start[1]-40,4)>0})", {before:"placeThings([['oak',S.start[0]-40,S.start[1]-40,0,1]])"}],
  shapeLand:["(() => { const i = rint((S.start[0]-60+HALF)/STEP)+rint((S.start[1]-60+HALF)/STEP)*N1; return shapeLand([i,(S.land?S.land[i]:0)+90]); })()", {pays:"build"}],
  changeRoad:["changeRoad([[uAt(45,-90).e,1]],'oneway',0)", {pays:"build"}],
  flipRoad:["flipRoad([[uAt(45,-90).e,1]])", {before:"changeRoad([[uAt(45,-90).e,1]],'oneway',0)"}],
  clean:["clean([uAt(45,-90).e],[uHouse().id])", {pays:"build"}],
  buildPlan:["buildPlan(uP,S.start[0]+160,S.start[1]-60,0)", {before:"globalThis.uP = takePlan(S.start[0]+20,S.start[1]+8,S.start[0]+70,S.start[1]-68).plan", pays:"build"}],
  setName:["setName('road',uAt(45,-90).e,'Mill Lane')"],
  setOff:["setOff(uW,true)", {before:"globalThis.uW = placeLot({use:'civic',k:'electricity substation',v:1,look:1,size:'S',w:7,d:5.2,on:{e:uAt(30,-75).e,q:1,s:15}}).id"}],
  setPart:["setPart(uRing,'North')", {before:"globalThis.uRing = [[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z])"}],
  namePart:["namePart(uD,'South')", {before:"globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  setRule:["setRule(uD,'low',true)", {before:"globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  dropPart:["dropPart(uD)", {before:"globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  takeLoan:["takeLoan(0)", {final:true, pays:"loan"}],
  endLoan:["endLoan(0)", {before:"takeLoan(0)", final:true, pays:"repay"}],
  setCtl:["setCtl(uAt(60,-60).n,'lights')"],
  setGreen:["setGreen(uAt(60,-60).n,90)", {before:"setCtl(uAt(60,-60).n,'lights')"}],
  setMain:["setMain(uAt(60,-60).n,arms(uAt(60,-60).n)[0])"],
  makeRing:["makeRing(uAt(60,-60).n)", {pays:"build"}],
  putStop:["putStop(S.start[0]+15,S.start[1]-30,true)", {pays:"build"}],
  dropStop:["dropStop(uStops()[0])", {before:"uLine()"}],
  makeLine:["makeLine(uStops(),false)", {before:"uLine(); dropLine([...S.lines.keys()][0])"}],
  setLine:["setLine([...S.lines.keys()][0],{n:4})", {before:"uLine()"}],
  dropLine:["dropLine([...S.lines.keys()][0])", {before:"uLine()"}],
  buildStation:["buildStation(S.start[0]+15,S.start[1]-100,'Town station')", {before:"uTrack()", pays:"build"}],
  buildRegion:["buildRegion(S.start[0]+268,S.start[1]-107)", {before:"uTrack()", pays:"build"}],
  setAid:["setAid(uHouse().id,true)"],
  setKindTax:["setKindTax('shop',14)"],
  setFund:["setFund('aid',55)"],
  setDuty:["setDuty(uW,uD)", {before:"globalThis.uW = uPut('hospital'); globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  addAnnex:["addAnnex(uW,'Ambulance garage')", {before:"globalThis.uW = uPut('hospital')", pays:"build"}],
  layGrid:["layGrid({a:uAt(90,-90),b:uAt(150,-90),c:{x:S.start[0]+150,z:S.start[1]-30},k:'street',u:30,v:30})", {pays:"build"}],
  layTwin:["layTwin({a:uAt(90,-90),b:uAt(140,-90),c:null,k:'street',lift:[0,0],gap:15.7,sides:[1]})", {pays:"build"}],
  setTimes:["setTimes([...S.lines.keys()][0],{a:7,z:20,rush:3})", {before:"uLine()"}],
  setFare:["setFare(150)"],
  digLine:["digLine(uM,false)", {before:"globalThis.uM = [uPut('Metro station',12,9),uPut('Metro station',12,9)].map(id => [...S.stops.values()].find(s => s.lot===id).id)", pays:"build"}],
  setFee:["setFee('bay',2.5)"],
  setRide:["setRide(uW,false)", {before:"globalThis.uW = uPut('Parking lot')"}],
  setShips:["setShips(uW,4)", {before:"globalThis.uW = uPut('hospital'); lot(uW).b.k = 'Cargo harbour'; hourly()"}],
  startGoods:["startGoods(uW)", {before:"uTrack(); buildRegion(S.start[0]+268,S.start[1]-107); globalThis.uW = buildStation(S.start[0]+15,S.start[1]-100,'Goods yard').lot; D.count++; hourly(); dropLine([...S.lines.keys()][0])"}],
  buildOut:["buildOut(236,S.start[1]-60)", {before:"buildRoad({a:uAt(90,-60),b:snap(236,S.start[1]-60,2),c:null,k:'street'})", pays:"build"}],
  closeOut:["closeOut(236,S.start[1]-60)", {before:"buildRoad({a:uAt(90,-60),b:snap(236,S.start[1]-60,2),c:null,k:'street'}); buildOut(236,S.start[1]-60)"}],
  setSell:["setSell('power',true)"],
  cleanSoil:["cleanSoil(uHouse().id)", {before:"its('earth').soil = Array(EN*EN).fill(500)", final:true, pays:"build"}],
  setHazards:["setHazards(2)"],
  setFirst:["setFirst('school')"],
  getReady:["getReady()", {before:"startHazard('storm')", final:true, pays:"harm"}],
  hurryUp:["hurryUp()", {before:"hz().dry = {[uHouse().id]:S.tick+500}", final:true, pays:"harm"}],
  startHazard:["startHazard('storm',.75,false)", {final:true}],
  planEvent:["planEvent('market')", {before:"globalThis.uW = uPut('hospital'); lot(uW).b.k = 'Festival ground'; hourly()", final:true, pays:"event"}],
  setGate:["setGate(uW,5)", {before:"globalThis.uW = uPut('hospital'); lot(uW).b.k = 'Airfield'; hourly()"}],
  buyLand:["buyLand([...Array(25).keys()].find(t => !growth().tiles.includes(t)&&nextTo(t,growth().tiles)))", {before:"growth().tiles = firstTiles()", pays:"land"}],
  allLand:["allLand()", {before:"growth().tiles = firstTiles()"}],
  learn:["learn('nurses')", {before:"growth().points = 3"}],
  setEarly:["setEarly(uW,true)", {before:"globalThis.uW = uPut('hospital'); lot(uW).use = 'shops'; lot(uW).b.k = 'cinema'; hourly()"}],
  keepView:["keepView({n:'Mill',e:[1,2,3,4,5,6],f:40,h:null,s:''})"],
  dropView:["dropView(0)", {before:"keepView({n:'Mill',e:[1,2,3,4,5,6],f:40,h:null,s:''})"}],
  setOpt:["setOpt(uD,'pal',PART_OPTS.pal[0])", {before:"globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  setTownLook:["setTownLook(PART_OPTS.pal[0])"],
  movePart:["movePart(uD,[[-10,-100],[110,-100],[100,20],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]))", {before:"globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  setTurn:["setTurn(uAt(60,-60).n,arms(uAt(60,-60).n)[0],arms(uAt(60,-60).n)[1],false)"],
  nudge:["nudge(uAt(60,-90).n,S.start[0]+63,S.start[1]-93)", {pays:"build"}],
  // more commands
};
// What stands inside order(…) in the files of the page and only looks or works things out
const HELPERS = new Set(["lot", "node", "edge", "snap", "clamp", "rint", "maxTrains", "gridNow", "viewNow", "pick_", "min", "max", "no", "free", "hourly", "tileOf"]);
for(const [name, [call, {before = "0", final = false, pays = null} = {}]] of Object.entries(CASES)){
  test(`${name}: seen by What if; taken back at once, the town is the same to the last number`, () => { G(`uBack(); ${before}`); const a = G("uText()"), r = J(`order(() => ${call})`); assert.ok(r.ok, r.err); assert.notEqual(G("uText()"), a); G(`globalThis.uWas = ${JSON.stringify(a)}`); assert.equal(G("sameTown(uWas)"), false, "What if has to see it"); assert.ok(J("undo()").ok); assert.equal(G("uText()"), a); assert.equal(G("sameTown(uWas)"), true); assert.equal(J("undo()").ok, false); });
  test(`${name}: ${final ? "a fact as soon as the clock has moved: no money back, nothing half undone, no older order in its place" : "taken back later, exactly what it did goes back"}`, () => {
    G(`uBack(); ${before}`); G("order(() => setPin(uHouse('shops').id,true))"); const pic = G("uPicture()"), money = G("S.money"), book_ = J("uLedger()"); const r = J(`order(() => ${call})`); assert.ok(r.ok, r.err); const paid = money - G("S.money"); if(pays) assert.ok(paid !== 0, "money moves"); else assert.equal(paid, 0);
    assert.notEqual(G("uPicture()+uText()"), pic); if(pays) assert.equal(J("uLedger()")[pays], (book_[pays] || 0) - paid, "booked under " + pays); run(3); const between = G("uText()"), money2 = G("S.money"), u = J("undo()");
    if(final){ assert.equal(u.ok, false); assert.equal(G("uText()"), between); assert.equal(G("past.length"), 0); return; }
    assert.ok(u.ok); assert.equal(G("uPicture()"), pic); assert.equal(G("S.money") - money2, paid); if(paid){ const l = J("uLedger()"); for(const k of new Set([...Object.keys(l), ...Object.keys(book_)])) if(k === pays) assert.equal(l[k] || 0, book_[k] || 0); }
    const v = J("(r => [r.ok,r.lost.length])(verify(JSON.parse(uText())))"); assert.deepEqual(v, [true, 0]); assert.ok(J("undo()").ok, "the order before it is still there"); });
  if(pays && !final) test(`${name}: taken back after the end of a month: the closed month stays as it was booked, this one gets the money under the same heading`, () => {
    G(`uBack(); ${before}`); run(2880 - G("S.tick") % 2880 - 2); const month = G("S.books.length"), money = G("S.money"); assert.ok(J(`order(() => ${call})`).ok); const paid = money - G("S.money"); run(5); assert.equal(G("S.books.length"), month + 1); const books = J("S.books"), now = J("uLedger()"), have = G("S.money"); assert.ok((books.at(-1)[pays] || 0) <= -paid);
    assert.ok(J("undo()").ok); assert.deepEqual(J("S.books"), books); assert.equal(G("S.money") - have, paid); assert.equal((J("uLedger()")[pays] || 0) - (now[pays] || 0), paid); assert.equal(G("S.money"), G("S.month.open+sum(Object.entries(S.month).filter(([k]) => k!=='open'),q => q[1])")); });
}
test("what the town did by itself since then stays when something small is taken back", () => {
  G("uBack()"); const id = G("uHouse().id"); assert.ok(J(`order(() => setPin(${id},true))`).ok); run(3); G(`Object.assign(lot(${id}).b,{v:lot(${id}).b.v+1}); globalThis.uR = lot(${id}).b.r`); assert.ok(J("undo()").ok); assert.equal(G(`lot(${id}).b.v`), JSON.parse(G("uTown")).lots.find(l => l.id === id).b.v + 1); assert.equal(G(`lot(${id}).pin`), undefined); assert.equal(G(`lot(${id}).b.r`), G("uR"));
});
test("an order that changes something nobody knows of can only be taken back in its own moment", () => {
  G("uBack(); order(() => setPin(uHouse().id,true)); order(() => { S.secret = 5; return {ok:true}; }); tick()"); const a = G("uText()"); assert.equal(J("undo()").ok, false); assert.equal(G("uText()"), a); assert.equal(G("past.length"), 0);
  G("uBack(); order(() => { S.secret = 5; return {ok:true}; })"); assert.ok(J("undo()").ok); assert.equal(G("S.secret"), undefined); G("order(() => ({ok:true}))"); assert.equal(G("past.length"), 0, "nothing done, nothing to take back");
});
test("the name of the town, its light and its weather are no orders: taking a road back leaves them alone", () => {
  G("uBack(); order(() => setPin(uHouse().id,true)); S.name = 'New name'; S.opts.hour = 18"); assert.ok(J("undo()").ok); assert.equal(G("S.name"), "New name"); assert.equal(G("S.opts.hour"), 18); assert.equal(G("uHouse().pin"), undefined);
});
test("people whose house was cleared wait for a home; when it stands again they do not wait as well", () => {
  G("uBack(); globalThis.uPop = () => sum([...S.lots.values()],l => l.b&&isHome(l)?l.b.r:0)"); const n = G("uPop()"), w = G("S.waiting||0"), line = "[...S.edges.values()].filter(e => ROADS[e.k].lanes&&!e.lock).flatMap(e => [1,-1].map(q => ({e:e.id,q,s0:0,s1:1e3})))"; assert.ok(J(`order(() => zone(${line},'flats',true))`).ok); assert.ok(G("S.waiting") > w); run(3); assert.ok(J("undo()").ok); assert.equal(G("uPop()"), n); assert.equal(G("S.waiting||0"), w);
});
test("a system says what the player owns of it: that goes back, a sum by its difference, what the system did itself stays", () => {
  G("if(!SYS.some(q => q.k==='trial_')) system({k:'trial_',own:['rate','set','+points'],fresh:() => ({v:1,rate:100,set:{a:1},points:3,day:0})}); uBack()"); const a = G("uText()"); assert.equal(G("S.x?.trial_"), undefined);
  G("order(() => { const X = its('trial_'); X.rate = 55; X.set.b = 2; X.set['1.5,2'] = 1; X.points -= 2; return {ok:true}; }); tick(); its('trial_').points += 4; its('trial_').day = 9; its('trial_').set.a = 7"); assert.ok(J("undo()").ok); assert.deepEqual(J("S.x.trial_"), {v:1,rate:100,set:{a:7},points:7,day:9});
  G("uBack(); order(() => { its('trial_').rate = 55; return {ok:true}; })"); G(`globalThis.uWas = ${JSON.stringify(a)}`); assert.equal(G("sameTown(uWas)"), false); G("undo()"); assert.equal(G("uText()"), a); G("its('trial_')"); assert.equal(G("sameTown(uWas)"), true, "being asked for is no change");
});
test("a house cleared by itself: its people come back once, and are not counted as driven out", () => {
  G("uBack(); its('well'); globalThis.uW = [...S.lots.values()].find(l => up(l)&&isHome(l)&&l.b.r>0).id"); const n = G("lot(uW).b.r"), w = G("S.waiting||0"), t = G("S.x.well.torn"); assert.ok(J("order(() => clearLot(uW))").ok); assert.equal(G("S.waiting"), w + n); assert.equal(G("S.x.well.torn"), t + n); run(3); assert.ok(J("undo()").ok); assert.equal(G("lot(uW).b.r"), n); assert.equal(G("S.waiting||0"), w); assert.equal(G("S.x.well.torn"), t);
});
test("a new surface taken back leaves the old one: nobody mends a road for nothing", () => {
  G("uBack(); globalThis.uW = uAt(45,-90).e; edge(uW).wr = 80"); assert.ok(J("order(() => changeRoad([[uW,1]],'avenue',0))").ok); assert.equal(G("edge(uW).wr||0"), 0); run(3); assert.ok(J("undo()").ok); assert.equal(G("edge(uW).k"), "street"); assert.ok(G("edge(uW).wr") >= 80);
  G("uBack(); globalThis.uW = uAt(45,-90).e; edge(uW).wr = 80; order(() => setName('road',uW,'Mill Lane')); edge(uW).wr = 3; tick()"); assert.ok(J("undo()").ok); assert.equal(G("edge(uW).wr"), 3, "mended by the road crew since then");
});
test("colours taken back are drawn again, at once and later", () => {
  for(const n of [0, 3]){ G("uBack(); globalThis.uD = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id; order(() => setOpt(uD,'pal',PART_OPTS.pal[0])); D.dirty.clear()"); run(n); assert.ok(J("undo()").ok); assert.ok(G("[...D.dirty].some(t => t[0]==='s')"), "district, after " + n); G("order(() => setTownLook(PART_OPTS.pal[1])); D.dirty.clear()"); run(n); assert.ok(J("undo()").ok); assert.ok(G("[...D.dirty].some(t => t[0]==='s'&&t[3]>SIZE)"), "town, after " + n); }
});
test("money that goes out under several headings comes back under the same ones", () => {
  G("uBack()"); const l = J("uLedger()"), m = G("S.money"); G("order(() => { pay(100,'build'); pay(20,'roads'); S.tax.home = 3; return {ok:true}; }); tick(); tick(); undo()"); assert.deepEqual(J("uLedger()"), l); assert.equal(G("S.money"), m); assert.equal(G("S.tax.home"), 9);
});
test("no command of the page is missing in the table above", () => {
  const root = new URL("../../src/play/", import.meta.url), more = (() => { try{ return readdirSync(new URL("more/", root)).map(f => "more/" + f); }catch(e){ return []; } })(), missing = new Set();
  const all = [...readdirSync(root), ...more].filter(f => f.endsWith(".js")).map(f => readFileSync(new URL(f, root), "utf8")).join("\n");
  for(const f of [...readdirSync(root), ...more].filter(f => f.endsWith(".js"))){ const s = readFileSync(new URL(f, root), "utf8"); for(const m of s.matchAll(/(?<![\w.])order\((?!f\b)/g)){ let i = m.index + m[0].length, d = 1; const from = i; while(d && i < s.length){ if("([{".includes(s[i])) d++; if(")]}".includes(s[i])) d--; i++; } const inside = s.slice(from, i - 1);
      if(/\bS\.\w+\.(set|delete)\(|\bdelete [\w.]+|\b(b|S)\.[\w.]+(\[[^\]]*\])?\s*[-+]?=(?![=>])/.test(inside)) missing.add(`${f}: written on the spot, make it a command: ${inside.slice(0,70)}`); const names = [...inside.matchAll(/(?<![\w.$])([a-zA-Z_]\w*)\(/g)].map(q => q[1]); if(/^\w+$/.test(inside)) names.push(inside); if(/^\w+\.do$/.test(inside)) for(const q of all.matchAll(/[{,]do:\([\w,]*\) => (\w+)/g)) names.push(q[1]); if(names.includes("f")){ names.splice(names.indexOf("f"),1); for(const q of s.matchAll(/,(set\w+)\)/g)) names.push(q[1]); } if(/\.make\(/.test(inside)) for(const q of all.matchAll(/[{,]make:(?:\([\w,]*\) => )?(\w+)/g)) names.push(q[1]); for(const n of names) if(!(n in CASES) && !HELPERS.has(n) && !["if", "for", "return", "say"].includes(n) && new RegExp(`(function ${n}\\(|[ ,;]${n} = (\\(|\\w+ =>|\\{?[a-z,]*\\}? =>))`).test(all)) missing.add(`${f}: ${n}`); } }
  assert.deepEqual([...missing], []);
});
