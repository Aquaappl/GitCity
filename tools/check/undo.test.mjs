// Every command of the player, taken back: at once, after the clock has moved, over the end of a month. One table for all of them; the last test finds commands that are missing here
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync, readdirSync} from "node:fs"; import {rules} from "./play.mjs";
const G = await rules(), J = c => JSON.parse(G(`JSON.stringify(${c})`)), run = n => G(`for(let i=0;i<${n};i++) tick()`);
// A small town with people in it. back() brings it back as it was
G(`globalThis.start_ = () => { newTown({map:"river",seed:1}); S.money = 2e8; S.month = freshMonth(); const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }, Z = (a,b,use) => { const s = snap(x+a,z+b,4); zone([1,-1].map(q => ({e:s.e,q,s0:0,s1:1e3})),use); };
  R(0,0,90,0,"avenue"); for(const i of [30,60,90,0]) R(i,0,i,-90); for(const j of [-30,-60,-90]) R(0,j,90,j); for(const j of [-30,-60]) for(const i of [15,45,75]) Z(i,j,i===45?"shops":"low"); };
globalThis.at_ = (x,z,r=3) => snap(S.start[0]+x,S.start[1]+z,r); globalThis.house_ = (use="low") => [...S.lots.values()].find(l => l.b&&l.use===use&&!l.pin); globalThis.empty__ = () => [...S.lots.values()].find(l => !l.b);
globalThis.stops_ = () => [...S.stops.keys()].filter((id,i) => i%2===0); globalThis.line_ = () => { for(const [x,z] of [[15,-30],[45,-30],[75,-30]]) putStop(S.start[0]+x,S.start[1]+z,true); const r = makeLine(stops_(),false); if(!r.ok) throw Error(r.err); };
globalThis.track_ = () => { const r = buildRoad({a:snap(S.start[0]-25,S.start[1]-107,3,true),b:snap(S.start[0]+268,S.start[1]-107,3,true),c:null,k:"rail"}); if(!r.ok) throw Error(r.err); };
globalThis.own_ = () => Object.fromEntries(ownNow()); globalThis.picture = () => JSON.stringify([...KEEP.map(k => [...S[k]||[]].map(([id,o]) => [id,Object.entries(bare[k](o)).sort((a,b) => a[0]<b[0]?-1:1)]).sort((a,b) => a[0]-b[0])),Object.entries(own_()).sort(),[...S.felled].sort((a,b) => a-b),S.land&&[...S.land].some(v => v)?[...S.land]:null]);
globalThis.ledger = () => Object.fromEntries(Object.entries(S.month).filter(([k,v]) => v)); globalThis.text_ = () => JSON.stringify(pack());`);
G("start_()"); run(2880 * 2 + 1261); G("globalThis.town_ = text_(); globalThis.back = () => { unpack(JSON.parse(town_)); past = []; }");
// name: [what is done, {before: what has to be there first, final: a fact as soon as the clock has moved, pays: the heading it is booked under}]
const site = `{use:'shops',k:'cinema',v:2,look:3,size:'S',w:7,d:5.2}`, CASES = {
  buildRoad:["buildRoad({a:at_(90,-90),b:at_(120,-90),c:null,k:'street'})", {pays:"build"}],
  removeRoad:["removeRoad(at_(45,-90).e)", {pays:"build"}],
  zone:["zone([{e:at_(45,-90).e,q:1,s0:0,s1:1e3}],'flats')"],
  unzone:["(unzone([{e:at_(45,-60).e,q:1,s0:0,s1:1e3}]))"],
  placeLot:[`placeLot({...${site},on:{e:at_(30,-75).e,q:1,s:15}})`, {pays:"build"}],
  placeRow:[`placeRow(${site},[{e:at_(30,-75).e,q:1,s0:4,s1:26}])`, {pays:"build"}],
  moveLot:[`moveLot(w_,{on:{e:at_(60,-75).e,q:1,s:15}})`, {before:`globalThis.w_ = placeLot({...${site},on:{e:at_(30,-75).e,q:1,s:15}}).id`, pays:"build"}],
  clearLot:["clearLot(house_().id)", {pays:"build"}],
  setPin:["setPin(house_().id,true)"],
  setLook:["setLook(house_().id,7)"],
  setTax:["setTax('home',14)"],
  placeThings:["placeThings([['oak',S.start[0]-40,S.start[1]-40,0,1],['oak',S.start[0]-46,S.start[1]-40,0,1]])", {pays:"build"}],
  layArea:["layArea('lawn',[[-60,-60],[-40,-60],[-40,-40],[-60,-40]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]))", {pays:"build"}],
  clearThings:["({ok:clearThings(S.start[0]-40,S.start[1]-40,4)>0})", {before:"placeThings([['oak',S.start[0]-40,S.start[1]-40,0,1]])"}],
  shapeLand:["(() => { const i = rint((S.start[0]-60+HALF)/STEP)+rint((S.start[1]-60+HALF)/STEP)*N1; return shapeLand([i,(S.land?S.land[i]:0)+90]); })()", {pays:"build"}],
  changeRoad:["changeRoad([[at_(45,-90).e,1]],'oneway',0)", {pays:"build"}],
  flipRoad:["flipRoad([[at_(45,-90).e,1]])", {before:"changeRoad([[at_(45,-90).e,1]],'oneway',0)"}],
  clean:["clean([at_(45,-90).e],[house_().id])", {pays:"build"}],
  buildPlan:["buildPlan(p_,S.start[0]+160,S.start[1]-60,0)", {before:"globalThis.p_ = takePlan(S.start[0]+20,S.start[1]+8,S.start[0]+70,S.start[1]-68).plan", pays:"build"}],
  setName:["setName('road',at_(45,-90).e,'Mill Lane')"],
  setOff:["setOff(w_,true)", {before:"globalThis.w_ = placeLot({use:'civic',k:'electricity substation',v:1,look:1,size:'S',w:7,d:5.2,on:{e:at_(30,-75).e,q:1,s:15}}).id"}],
  setPart:["setPart(ring_,'North')", {before:"globalThis.ring_ = [[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z])"}],
  namePart:["namePart(d_,'South')", {before:"globalThis.d_ = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  setRule:["setRule(d_,'low',true)", {before:"globalThis.d_ = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  dropPart:["dropPart(d_)", {before:"globalThis.d_ = setPart([[-10,-100],[100,-100],[100,10],[-10,10]].map(([x,z]) => [S.start[0]+x,S.start[1]+z]),'North').id"}],
  takeLoan:["takeLoan(0)", {final:true, pays:"loan"}],
  endLoan:["endLoan(0)", {before:"takeLoan(0)", final:true, pays:"repay"}],
  setCtl:["setCtl(at_(60,-60).n,'lights')"],
  setGreen:["setGreen(at_(60,-60).n,90)", {before:"setCtl(at_(60,-60).n,'lights')"}],
  setMain:["setMain(at_(60,-60).n,arms(at_(60,-60).n)[0])"],
  makeRing:["makeRing(at_(60,-60).n)", {pays:"build"}],
  putStop:["putStop(S.start[0]+15,S.start[1]-30,true)", {pays:"build"}],
  dropStop:["dropStop(stops_()[0])", {before:"line_()"}],
  makeLine:["makeLine(stops_(),false)", {before:"line_(); dropLine([...S.lines.keys()][0])"}],
  setLine:["setLine([...S.lines.keys()][0],{n:4})", {before:"line_()"}],
  dropLine:["dropLine([...S.lines.keys()][0])", {before:"line_()"}],
  buildStation:["buildStation(S.start[0]+15,S.start[1]-100,'Town station')", {before:"track_()", pays:"build"}],
  buildRegion:["buildRegion(S.start[0]+268,S.start[1]-107)", {before:"track_()", pays:"build"}],
  // more commands
};
// What stands inside order(…) in the files of the page and only looks or works things out
const HELPERS = new Set(["lot", "node", "edge", "snap", "clamp", "rint", "maxTrains", "pick_", "min", "max", "no", "free", "hourly", "tileOf"]);
for(const [name, [call, {before = "0", final = false, pays = null} = {}]] of Object.entries(CASES)){
  test(`${name}: seen by What if; taken back at once, the town is the same to the last number`, () => { G(`back(); ${before}`); const a = G("text_()"), r = J(`order(() => ${call})`); assert.ok(r.ok, r.err); assert.notEqual(G("text_()"), a); G(`globalThis.was_ = ${JSON.stringify(a)}`); assert.equal(G("sameTown(was_)"), false, "What if has to see it"); assert.ok(J("undo()").ok); assert.equal(G("text_()"), a); assert.equal(G("sameTown(was_)"), true); assert.equal(J("undo()").ok, false); });
  test(`${name}: ${final ? "a fact as soon as the clock has moved: no money back, nothing half undone, no older order in its place" : "taken back later, exactly what it did goes back"}`, () => {
    G(`back(); ${before}`); G("order(() => setPin(house_('shops').id,true))"); const pic = G("picture()"), money = G("S.money"), book_ = J("ledger()"); const r = J(`order(() => ${call})`); assert.ok(r.ok, r.err); const paid = money - G("S.money"); if(pays) assert.ok(paid !== 0, "money moves"); else assert.equal(paid, 0);
    assert.notEqual(G("picture()+text_()"), pic); if(pays) assert.equal(J("ledger()")[pays], (book_[pays] || 0) - paid, "booked under " + pays); run(3); const between = G("text_()"), money2 = G("S.money"), u = J("undo()");
    if(final){ assert.equal(u.ok, false); assert.equal(G("text_()"), between); assert.equal(G("past.length"), 0); return; }
    assert.ok(u.ok); assert.equal(G("picture()"), pic); assert.equal(G("S.money") - money2, paid); if(paid){ const l = J("ledger()"); for(const k of new Set([...Object.keys(l), ...Object.keys(book_)])) if(k === pays) assert.equal(l[k] || 0, book_[k] || 0); }
    const v = J("(r => [r.ok,r.lost.length])(verify(JSON.parse(text_())))"); assert.deepEqual(v, [true, 0]); assert.ok(J("undo()").ok, "the order before it is still there"); });
  if(pays && !final) test(`${name}: taken back after the end of a month: the closed month stays as it was booked, this one gets the money under the same heading`, () => {
    G(`back(); ${before}`); run(2880 - G("S.tick") % 2880 - 2); const month = G("S.books.length"), money = G("S.money"); assert.ok(J(`order(() => ${call})`).ok); const paid = money - G("S.money"); run(5); assert.equal(G("S.books.length"), month + 1); const books = J("S.books"), now = J("ledger()"), have = G("S.money"); assert.ok((books.at(-1)[pays] || 0) <= -paid);
    assert.ok(J("undo()").ok); assert.deepEqual(J("S.books"), books); assert.equal(G("S.money") - have, paid); assert.equal((J("ledger()")[pays] || 0) - (now[pays] || 0), paid); assert.equal(G("S.money"), G("S.month.open+sum(Object.entries(S.month).filter(([k]) => k!=='open'),q => q[1])")); });
}
test("what the town did by itself since then stays when something small is taken back", () => {
  G("back()"); const id = G("house_().id"); assert.ok(J(`order(() => setPin(${id},true))`).ok); run(3); G(`Object.assign(lot(${id}).b,{v:lot(${id}).b.v+1}); globalThis.r_ = lot(${id}).b.r`); assert.ok(J("undo()").ok); assert.equal(G(`lot(${id}).b.v`), JSON.parse(G("town_")).lots.find(l => l.id === id).b.v + 1); assert.equal(G(`lot(${id}).pin`), undefined); assert.equal(G(`lot(${id}).b.r`), G("r_"));
});
test("an order that changes something nobody knows of can only be taken back in its own moment", () => {
  G("back(); order(() => setPin(house_().id,true)); order(() => { S.secret = 5; return {ok:true}; }); tick()"); const a = G("text_()"); assert.equal(J("undo()").ok, false); assert.equal(G("text_()"), a); assert.equal(G("past.length"), 0);
  G("back(); order(() => { S.secret = 5; return {ok:true}; })"); assert.ok(J("undo()").ok); assert.equal(G("S.secret"), undefined); G("order(() => ({ok:true}))"); assert.equal(G("past.length"), 0, "nothing done, nothing to take back");
});
test("the name of the town, its light and its weather are no orders: taking a road back leaves them alone", () => {
  G("back(); order(() => setPin(house_().id,true)); S.name = 'New name'; S.opts.hour = 18"); assert.ok(J("undo()").ok); assert.equal(G("S.name"), "New name"); assert.equal(G("S.opts.hour"), 18); assert.equal(G("house_().pin"), undefined);
});
test("money that goes out under several headings comes back under the same ones", () => {
  G("back()"); const l = J("ledger()"), m = G("S.money"); G("order(() => { pay(100,'build'); pay(20,'roads'); S.tax.home = 3; return {ok:true}; }); tick(); tick(); undo()"); assert.deepEqual(J("ledger()"), l); assert.equal(G("S.money"), m); assert.equal(G("S.tax.home"), 9);
});
test("no command of the page is missing in the table above", () => {
  const root = new URL("../../src/play/", import.meta.url), more = (() => { try{ return readdirSync(new URL("more/", root)).map(f => "more/" + f); }catch(e){ return []; } })(), missing = new Set();
  const all = [...readdirSync(root), ...more].filter(f => f.endsWith(".js")).map(f => readFileSync(new URL(f, root), "utf8")).join("\n");
  for(const f of [...readdirSync(root), ...more].filter(f => f.endsWith(".js"))){ const s = readFileSync(new URL(f, root), "utf8"); for(const m of s.matchAll(/(?<![\w.])order\((?!f\b)/g)){ let i = m.index + m[0].length, d = 1; const from = i; while(d && i < s.length){ if("([{".includes(s[i])) d++; if(")]}".includes(s[i])) d--; i++; } const inside = s.slice(from, i - 1);
      if(/\bS\.\w+\.(set|delete)\(|\bdelete [\w.]+|\b(b|S)\.[\w.]+(\[[^\]]*\])?\s*[-+]?=(?![=>])/.test(inside)) missing.add(`${f}: written on the spot, make it a command: ${inside.slice(0,70)}`); const names = [...inside.matchAll(/(?<![\w.$])([a-zA-Z_]\w*)\(/g)].map(q => q[1]); if(/^\w+$/.test(inside)) names.push(inside); for(const n of names) if(!(n in CASES) && !HELPERS.has(n) && !["if", "for", "return", "say"].includes(n) && new RegExp(`(function ${n}\\(|[ ,;]${n} = (\\(|\\w+ =>|\\{?[a-z,]*\\}? =>))`).test(all)) missing.add(`${f}: ${n}`); } }
  assert.deepEqual([...missing], []);
});
