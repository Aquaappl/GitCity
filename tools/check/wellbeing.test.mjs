// How people are: every cause is tried out on two copies of the same town, once with something done about it and once without
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs";
const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
// A town of three streets with homes, works at one end and shops at the other. The region supplies it as long as grace says
G(`globalThis.base = (o={}) => { newTown({map:"river",seed:1,...o}); S.money = 9e8; S.grace = 1e9; const [x,z] = S.start, R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err+[a,b,c,d]); }; R(0,0,60,0); R(20,0,20,-60); R(45,0,45,-60); R(20,-60,45,-60); R(20,-30,45,-30);
  const side = (f,use) => zone([...S.edges.values()].filter(e => !e.lock&&f(on(e,e.len/2)[0]-x,on(e,e.len/2)[1]-z)).flatMap(e => [1,-1].map(q => ({e:e.id,q,s0:0,s1:e.len}))),use); side((a,b) => b<-8&&a<40,"flats"); side((a,b) => b<-8&&a>=40,"shops"); side((a,b) => b>=-8,"works"); }`);
G(`globalThis.put = (k,q) => { const l = [...S.lots.values()].filter(l => !USES[l.use].hand&&l.size==="L"&&(!q||q(l)))[0]||[...S.lots.values()].filter(l => !USES[l.use].hand&&(!q||q(l)))[0]; if(l.b) empty(l); const o = {e:l.e,q:l.q,s:l.s}; dropLot(l.id); const r = placeLot({use:"civic",k,v:2,look:1,size:"S",w:4.4,d:5,on:o}); if(r.ok){ const b = lot(r.id).b; b.done = S.tick; D.count++; hourly(); } return r; }`);
G("globalThis.saved = null; globalThis.keep = () => { saved = packed(); }; globalThis.again = () => unpack(JSON.parse(saved)); globalThis.homes_ = () => lived().map(l => l.id)");
const mood = () => J("(({all,m,h,low,bad,pop}) => ({all,m,h,low,bad,pop}))(mood())"), cause = k => G(`(mood().why.find(q => q.k==="${k}")||{v:0}).v`);
G("base()"); run(DAY * 5); G("keep()");

test("a town with people is counted by them: sums, one line a month, nothing where nobody lives", () => {
  G("count(); D.mood = null"); const m = mood(); assert.ok(m.pop > 80, "" + m.pop); assert.equal(m.pop, G("D.sum.pop")); assert.ok(m.all > 35 && m.all < 85, "" + m.all); assert.ok(m.low <= m.all); assert.ok(J("its('well').hist").length >= 4);
  const two = J(`(() => { const [a,b] = lived(); const was = [a.b,b.b].map(q => JSON.stringify(q)); a.b.r = 1; a.b.w = {m:0,h:0,t:0}; b.b.r = 99; b.b.w = {m:80,h:80,t:0}; const m = mood([a,b]); [a.b,b.b] = was.map(q => JSON.parse(q)); return m; })()`); assert.equal(two.pop, 100); assert.ok(Math.abs(two.all - 79.2) < .1, "" + two.all); assert.equal(two.bad, 1);
  assert.equal(G("mood([]).pop"), 0); assert.equal(G("[...S.lots.values()].some(l => l.b?.w&&!l.b.r)"), false);
});
test("a town from before the system begins to be watched, and nobody runs away because of that", () => {
  const n = J(`(() => { const d = JSON.parse(saved); delete d.x; for(const l of d.lots) if(l.b){ delete l.b.w; delete l.b.o; delete l.b.e; } const r = verify(d); unpack(r.d); return [r.ok,D.sum.pop]; })()`); assert.ok(n[0]); run(DAY); const m = mood(); assert.ok(m.all > 40, "" + m.all); assert.equal(J("its('well').hist")[0].left, 0); assert.ok(G("D.sum.pop") >= n[1] * .97);
});
test("saved and opened again, the town goes on to the same day", () => {
  G("again()"); run(500); const a = G("packed()"); run(DAY); const b = J("[mood().all,mood().h,D.sum.pop,S.money,S.rng]"); G(`unpack(verify(${a}).d)`); run(DAY); assert.deepEqual(J("[mood().all,mood().h,D.sum.pop,S.money,S.rng]"), b);
});
test("a power cut: the mind suffers at once, the body hardly; when it is over people recover over months", () => {
  G("again()"); run(DAY / 2); const a = mood(); G("again(); globalThis.cap_ = BOUGHT.power.cap; BOUGHT.power.cap = 0; S.grace = 0; S.scene = undefined"); run(DAY / 2); const b = mood(), v = cause("power"); assert.ok(v < -3, "" + v); assert.ok(b.m < a.m - 3, `${a.m} ${b.m}`); assert.ok(b.h > a.h - 6, `${a.h} ${b.h}`); assert.ok(J("its('well').said").some(s => s.k === "power" && !s.good));
  G("BOUGHT.power.cap = cap_; S.grace = 1e9"); run(DAY / 4); const c = mood(); run(DAY * 2); const d = mood(); assert.ok(c.m < a.m, "not well again within hours"); assert.ok(d.m > c.m + 1, `${c.m} ${d.m}`); assert.ok(J("its('well').said").some(s => s.k === "power" && s.good));
});
test("bad air makes ill, even where the land is dear; it is better after the works have gone, but not at once", () => {
  G("again()"); const id = G("homes_()[0]"), h = () => J(`lot(${id}).b.w`).h; G(`globalThis.smoke = () => { const l = lot(${id}); for(let i=0;i<S.air.length;i++) S.air[i] = 700; }`); run(1); const a = h(); for(let i = 0; i < 8; i++){ G("smoke()"); run(DAY / 4); } const b = h(), worth = G(`valueOf(lot(${id}))`); assert.ok(b < a - 8, `${a} ${b}`); const m = J(`lot(${id}).b.w`).m; assert.ok(m > b, "the body more than the mind"); assert.ok(worth > 0);
  G("S.air.fill(0)"); run(DAY / 4); const c = h(); run(DAY * 3); assert.ok(h() > c + 3, `${c} ${h()}`); assert.ok(c < a);
});
test("a clinic helps where it can be reached; full, it helps less, and more beds help again", () => {
  const months = n => { for(let i = 0; i < n * 4; i++) run(DAY / 4); }; G("again()"); G("globalThis.was_ = [D.sum.pop,CARE.Clinic.beds]; if(D.sum.pop<120) throw Error('small '+D.sum.pop)"); months(2); const none = [cause("doctor"), mood().h]; G("again()"); assert.ok(G("put('Clinic').ok")); months(2); const one = [cause("doctor"), mood().h]; assert.ok(one[0] > none[0] + 8, `${none} ${one}`); assert.ok(one[1] > none[1] + 2, `${none} ${one}`); assert.equal(cause("beds"), 0);
  G("CARE.Clinic.beds = 20"); months(1); const full = [cause("beds"), mood().h]; assert.ok(full[0] < -5, "" + full); G("CARE.Clinic.beds = was_[1]"); months(1); assert.equal(cause("beds"), 0);
});
test("the way round counts, not the distance: a bridge over a gap makes a doctor near", () => {
  G(`newTown({map:"river",seed:1}); S.nodes.clear(); S.edges.clear(); S.next = 1; derive(); D.base = D.base.map(() => 0); D.high = () => 0; globalThis.R_ = (a,b,c,d,k="street") => buildRoad({a:snap(a,b,2),b:snap(c,d,2),c:null,k}); S.money = 9e9; R_(-180,0,180,0); R_(-180,0,-180,60); R_(-180,60,180,60);`);
  G("globalThis.home_ = placeLot({use:'flats',k:'walk-up with balconies',v:3,look:1,size:'S',w:6,d:5.2,on:{e:snap(150,0,1).e,q:1,s:330}}).id; globalThis.doc_ = placeLot({use:'civic',k:'Clinic',v:2,look:1,size:'S',w:5,d:5,on:{e:snap(150,60,1).e,q:-1,s:330}}).id; for(const l of S.lots.values()) l.b.done = 0; D.count++; hourly(); lot(home_).b.r = 30");
  const far = G("around().aid(lot(home_))"); assert.ok(far > 1200 && far < 1e8, "" + far); assert.ok(G("(environ(true),D.sum.pop = 300,feel(lot(home_)).find(q => q.k==='doctor').v)") < -7); assert.ok(G("R_(160,0,160,60).ok")); G("hourly()"); const near = G("around().aid(lot(home_))"); assert.ok(near < far / 4, `${far} ${near}`); assert.ok(G("(environ(true),D.sum.pop = 300,feel(lot(home_)).find(q => q.k==='doctor').v)") > 0);
});
test("a park people can walk to is worth more than one behind the houses without a way", () => {
  const [x, z] = G("S.start"), look = () => { G("hourly(); D.around = null; environ(true); D.mood = null"); return cause("leisure"); }; G("again()"); const a = look();
  let r = J(`layArea("lawn",[[${x + 27},${z + 24}],[${x + 40},${z + 24}],[${x + 40},${z + 36}],[${x + 27},${z + 36}]])`); assert.ok(r.ok, r.err); const behind = look(); assert.ok(behind < a + 1, `${a} ${behind}`);
  G("again()"); r = J("(() => { const l = lived().filter(l => l.size==='L').sort((a,b) => a.id-b.id)[0], c = corners(l,-.3); dropLot(l.id); return layArea('lawn',c); })()"); assert.ok(r.ok, r.err); const open = look(); assert.ok(open > a + 5, `${a} ${open}`);
});
test("high taxes are felt, but by themselves they empty no town", () => {
  G("again(); S.tax.home = 18"); run(DAY * 2); const a = mood(), v = cause("tax"); G("again()"); run(DAY * 2); const b = mood(); assert.ok(v < -9); assert.ok(a.m < b.m - 5, `${a.m} ${b.m}`); assert.ok(a.pop > b.pop * .7);
});
test("who cannot bear it looks for a better home in town first; nobody is lost or doubled on the way", () => {
  G("again()"); G("globalThis.bad_ = lived().slice(0,2); for(const l of bad_) l.b.w = {m:4,h:8,t:0,low:3}"); const pop = G("D.sum.pop"), r = J("(() => { const h = lived().filter(l => !bad_.includes(l)); for(const l of h.slice(0,3)) while(l.b.r>1) leave_(l,1); count(); const a = sum(lived(),l => l.b.r); let k = 0; for(const l of bad_) k += rehouse(l,3); const b = sum(lived(),l => l.b.r); return [a,b,k]; })()"); assert.equal(r[0], r[1]); assert.ok(r[2] > 0, "" + r);
  const bad = J("(() => { const o = [], n = new Map(); for(const l of S.lots.values()) if(l.b){ const g = sum(l.b.to,t => t[1]); if(g>workers(l.b.r)) o.push('jobs of '+l.id); for(const [w,k] of l.b.to) if(w) n.set(w,(n.get(w)||0)+k); } for(const l of S.lots.values()) if(l.b&&(n.get(l.id)||0)!==l.b.n) o.push('staff of '+l.id); return o; })()"); assert.deepEqual(bad, []); assert.ok(pop > 0);
});
test("work goes better where people are well, within narrow limits and one month later", () => {
  G("again()"); run(DAY); const e = () => G("its('well').eff"); G("for(const l of lived()) l.b.w = {m:95,h:95,t:0}; feelAll(); globalThis.eff_ = [its('well').eff,its('well').next]"); const [now, next] = J("eff_"); assert.ok(next > 101 && next <= 105, "" + next); assert.ok(Math.abs(now - 100) < 6); run(DAY); assert.ok(e() > 90 && e() <= 105); assert.equal(G("effort(0)"), .9); assert.equal(G("effort(100)"), 1.05);
});
test("damaged figures of the system are dropped, the town stays", () => {
  const r = J("(() => { const d = JSON.parse(saved); const l = d.lots.filter(l => l.b?.w); l[0].b.w.m = 1e9; l[1].b.o = {go:-5,buy:50,aid:[1]}; d.x.well.hist[0].pop = 'x'; d.x.well.said.push({k:'nonsense',t:1,id:1,n:1}); const r = verify(d); return [r.ok,l[0].b.w===undefined,l[1].b.o,r.d.x.well.hist.length,JSON.parse(saved).x.well.hist.length,r.d.x.well.said.some(s => s.k==='nonsense')]; })()"); assert.deepEqual(r[2], {buy: 50}); assert.ok(r[0] && r[1] && !r[5]); assert.equal(r[3], r[4] - 1);
});
