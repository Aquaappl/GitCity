// Keeping towns: src/play/save.js and exit.js against a small database in memory that behaves like IndexedDB where it matters here:
// transactions one after the other, nothing written unless the transaction ends, errors for a full disk. Two pages share one database.
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync} from "node:fs"; import {rules} from "./play.mjs";
const src = f => readFileSync(new URL(`../../src/play/${f}.js`, import.meta.url), "utf8"), copy = v => structuredClone(v), key = k => JSON.stringify(k);
class Disk{ constructor(){ this.stores = {towns:new Map(), data:new Map()}; this.last = Promise.resolve(); this.full = false; this.slow = 0; }
  open(){ const d = this, q = {}; setTimeout(() => { q.result = {close(){}, objectStoreNames:[], createObjectStore(){}, transaction:(n,mode) => d.begin(mode)}; q.onsuccess?.(); }); return q; }
  begin(mode){ const d = this, t = {error:null}, acts = []; let work = null, over = false, pending = 0; const fail = e => { if(over) return; over = true; t.error = e; end(); t.onabort?.(); }; let end; const start = d.last; d.last = new Promise(r => end = r);
    const step = () => { if(over) return; if(!acts.length){ if(!pending) setTimeout(() => { if(over||acts.length) return step(); over = true; if(mode==="readwrite") for(const k in work) d.stores[k] = work[k]; end(); t.oncomplete?.(); },d.slow); return; } const [q,f] = acts.shift(); try{ q.result = f(); }catch(e){ q.error = e; fail(e); return; } q.onsuccess?.(); queueMicrotask(() => setTimeout(step)); };
    start.then(() => { work = Object.fromEntries(Object.entries(d.stores).map(([k,m]) => [k,new Map(m)])); setTimeout(step); });
    const act = f => { if(over) throw Error("the transaction is over"); const q = {}; acts.push([q,f]); return q; }; t.abort = () => fail(null);
    t.objectStore = n => ({get:k => act(() => copy(work[n].get(key(k)))), getAll:() => act(() => [...work[n].values()].map(copy)), delete:k => act(() => { work[n].delete(key(k)); }), put:(v,k) => act(() => { if(d.full&&n==="data") throw Object.assign(new Error("QuotaExceededError"),{name:"QuotaExceededError",code:22}); work[n].set(key(k??v.id),copy(v)); })}); return t; }
}
// One page: the rules with the saving part and a stand-in for what is on the screen
async function page(disk, real){
  const G = await rules(); globalThis.indexedDB_ = disk; const said = []; globalThis.said_ = said;
  G(`(() => { const indexedDB = indexedDB_, said = said_, toast = s => said.push(s), say = (k,v) => k+(v?.n?":"+v.n:""), savedNote = () => {}, hud = () => {}, setSpeed = () => {}, svg = () => "", el = () => ({}), keys = new Set(), tool = {cancel(){}}; let P = {veil:{hidden:true,replaceChildren(){}},trial:{hidden:true}}; let speed = 1; const nf = v => v, cash = nf, bar = nf, document = {}; ${real?src("trial").replace(/function drawTrial\(\)\{[\s\S]*?\n(?=async function compare)/,"function drawTrial(){}\n"):"let trial = null; const trialSame = () => sameTown(trial.base);"} let answers = [];
    ${src("save")}\n${src("exit").replace(/function askWhat\(tried_\)\{[\s\S]*?\n\}\); \}/,"function askWhat(tried_){ said.push(tried_?'tried':'ask:'+trouble_); const a = answers.shift(); if(a==='drop'){ dropped = true; return Promise.resolve(true); } return Promise.resolve(a==='copy'?save_('copy'):false); }")}
    globalThis.page_ = {save_,parting,instead,fetchTown,rawTown,removeTown,towns,unsaved,said,answers,run:c => eval(c),slot:() => slot,open:async id => { const r = await fetchTown(id); if(!r.ok) return r; unpack(r.d); era++; slot = {id,rev:r.card.rev}; dirtyAt = 0; savedTick = S.tick; return r; },fresh:o => { newTown(o); era++; slot = null; dropped = killed = false; dirtyAt = 0; savedTick = -1; trouble_ = ""; }}; })()`);
  return globalThis.page_;
}
const setup = async () => { const disk = new Disk(), a = await page(disk); a.fresh({seed:1,name:"Mill"}); assert.equal(await a.save_("copy"), true); return {disk, a, id:a.slot().id}; };

test("a town open in two windows: whoever comes second keeps its town until it is safe", async () => {
  const {disk, a, id} = await setup(), b = await page(disk); assert.ok((await b.open(id)).ok);
  a.run("S.money = 111; changed()"); assert.equal(await a.save_(), true); b.run("S.money = 222; changed()");
  assert.equal(await b.save_(), false); assert.equal(b.run("trouble_"), "conflict"); let gone = false; assert.equal(await b.instead(() => { gone = true; }), false); assert.equal(gone, false, "the town was given up"); assert.equal(b.run("S.money"), 222);
  b.answers.push("copy"); assert.equal(await b.instead(() => { gone = true; }), true); assert.ok(gone); const l = await a.towns(); assert.equal(l.length, 2); const money = []; for(const t of l) money.push((await a.fetchTown(t.id)).d.money); assert.deepEqual(money.sort(), [111, 222]);
});
test("an edit while a save is on its way is not taken for saved", async () => {
  const {disk, a} = await setup(); disk.slow = 30; a.run("S.money = 5; changed()"); const p = a.save_(); a.run("S.money = 6; changed()"); assert.equal(await p, true); assert.ok(a.unsaved()); assert.equal((await a.fetchTown(a.slot().id)).d.money, 5);
  assert.equal(await a.parting(), true); assert.equal((await a.fetchTown(a.slot().id)).d.money, 6); assert.ok(!a.unsaved());
});
test("a copy asked for during a save is a copy, once, and carries what was there when it was asked for", async () => {
  const {disk, a, id} = await setup(); disk.slow = 30; a.run("S.money = 7; changed()"); const p = a.save_(); a.run("S.name = 'Mill (2)'; S.money = 8"); const c = a.save_("copy"), d = a.save_("copy"); assert.equal(c, d); a.run("S.money = 9; changed()"); await Promise.all([p, c]);
  const l = await a.towns(); assert.equal(l.length, 2); assert.notEqual(a.slot().id, id); assert.equal((await a.fetchTown(id)).d.money, 7); assert.equal((await a.fetchTown(a.slot().id)).d.money, 8); assert.ok(a.unsaved());
});
test("the end of a save of the last town says nothing about the new one", async () => {
  const {disk, a, id} = await setup(); disk.slow = 30; a.run("S.money = 7; changed()"); const p = a.save_(); a.fresh({seed:2,name:"Other"}); a.run("S.tick = 5000"); await p; assert.equal(a.slot(), null); assert.ok(a.unsaved()); assert.equal((await a.fetchTown(id)).d.money, 7);
  assert.equal(await a.save_(), true); assert.notEqual(a.slot().id, id); assert.equal((await a.fetchTown(id)).d.name, "Mill");
});
test("no room, not even for the first save: the town stays and can be saved later", async () => {
  const disk = new Disk(), a = await page(disk); a.fresh({seed:1}); disk.full = true; assert.equal(await a.save_("copy"), false); assert.equal(a.slot(), null); assert.equal(a.run("trouble_"), "full"); assert.equal(await a.instead(() => {}), false); assert.ok(a.run("S")); assert.equal((await a.towns()).length, 0);
  disk.full = false; assert.equal(await a.instead(() => {}), true); assert.equal((await a.towns()).length, 1);
});
test("a deleted town does not come back by itself", async () => {
  const {disk, a, id} = await setup(), b = await page(disk); await b.open(id); await a.removeTown(id); b.run("changed()"); assert.equal(await b.save_(), false); assert.equal(b.run("trouble_"), "gone"); assert.equal(await b.parting(), false); assert.equal((await b.towns()).length, 0);
  assert.equal(await a.parting(), true, "the player has just deleted it"); a.run("dropped = false; changed()"); assert.equal(await a.parting(), false); assert.equal((await a.towns()).length, 0); a.answers.push("drop"); assert.equal(await a.parting(), true);
});
test("a town that could not be read again never pushes out the good copies", async () => {
  const {disk, a, id} = await setup(), first = a.run("S.money"); a.run("globalThis.keep_ = S.lots; S.start = [NaN,0]; S.tax = null; changed()"); for(let i = 0; i < 5; i++) assert.equal(await a.save_(), false); assert.equal(a.run("trouble_"), "unsound"); assert.equal((await a.fetchTown(id)).d.money, first); assert.equal(disk.stores.data.size, 1);
});
test("damaged copies: the one before is opened and said to be older; the raw text stays within reach", async () => {
  const {disk, a, id} = await setup(); a.run("S.money = 50; changed()"); await a.save_(); disk.stores.data.set(key([id,2]), "{broken"); const r = await a.fetchTown(id); assert.ok(r.ok&&r.older); disk.stores.data.set(key([id,1]), "{}"); assert.equal((await a.fetchTown(id)).ok, false); assert.equal(await a.rawTown(id), "{broken");
});
// The clock stands: only what the player does tells the saved town from the open one
const onDisk = async (a, id) => (await a.fetchTown(id)).d, laid = a => a.run(`order(() => { const [x,z] = S.start, n = ends_ => ends_.map(([p,q]) => snap(x+p,z+q,2)); const [a,b] = n([[-50,30],[-20,30]]); return buildRoad({a,b,c:null,k:"street"}); }).ok`);
test("save, take back, leave, all in one moment: the town on the disk is the one that was seen last", async () => {
  const {a, id} = await setup(), n = a.run("S.edges.size"); a.run("S.tick"); assert.ok(laid(a)); assert.equal(await a.save_("now"), true); assert.ok(a.run("S.edges.size") > n); assert.equal(a.unsaved(), false);
  assert.ok(a.run("undo().ok")); assert.equal(a.unsaved(), true, "taking back is an edit"); assert.equal(await a.parting(), true); assert.equal(a.run("S.edges.size"), n); assert.equal((await onDisk(a, id)).edges.length, n);
  assert.ok((await a.open(id)).ok); assert.equal(a.run("S.edges.size"), n);
});
test("taking back while a save is on its way, and a town let go before that is worked on again", async () => {
  const {disk, a, id} = await setup(), n = a.run("S.edges.size"); laid(a); disk.slow = 30; const p = a.save_(); a.run("undo()"); assert.equal(await p, true); assert.ok(a.unsaved()); disk.slow = 0; assert.equal(await a.parting(), true); assert.equal((await onDisk(a, id)).edges.length, n);
  laid(a); a.run("dropped = true; undo()"); assert.equal(a.run("dropped"), false);
});
test("the rate of a tax alone is worth a save; a pull at the slider is one step back", async () => {
  const {a, id} = await setup(), was = a.run("S.tax.home"); assert.equal(a.unsaved(), false); a.run('for(const v of [10,11,12,13]) order(() => setTax("home",v),"tax.home")'); assert.equal(a.unsaved(), true); assert.equal(await a.parting(), true); assert.equal((await onDisk(a, id)).tax.home, 13);
  a.run('order(() => setTax("trade",4),"tax.trade")'); assert.ok(a.run("undo().ok")); assert.equal(a.run("S.tax.home"), 13); assert.ok(a.run("undo().ok")); assert.equal(a.run("S.tax.home"), was); assert.equal(a.run("undo().ok"), false); assert.equal(await a.parting(), true); assert.equal((await onDisk(a, id)).tax.home, was);
  for(const v of [NaN, "x", undefined]) assert.equal(a.run("setTax")("home", v).ok, false); assert.equal(a.run("setTax")("toString", 5).ok, false);
});
test("an edit that forgot to say so is still found when the town is left", async () => {
  const {a, id} = await setup(); a.run("S.name = 'Quiet edit'"); assert.equal(a.unsaved(), false); assert.equal(await a.parting(), true); assert.equal((await onDisk(a, id)).name, "Quiet edit"); assert.equal(a.run("strayed()"), false, "and once is enough");
});
// What the page changes of a town goes through order() or says changed(). A new line that writes to S by itself has to be put here with its reason, or be mended
test("no hidden edits: the files of the page do not write to the town behind the back of the saving", async () => {
  const {readdirSync} = await import("node:fs"), root = new URL("../../src/play/", import.meta.url), files = [...readdirSync(root), ...(() => { try{ return readdirSync(new URL("more/", root)).map(f => "more/"+f); }catch(e){ return []; } })()].filter(f => /(^|\/)(ui|menu|panels|tools|tasks|council|exit|trial|labels|green|catalog)\.js$|\.ui\.js$/.test(f)), bad = [];
  for(const f of files) for(const [i, line] of readFileSync(new URL(f, root), "utf8").split("\n").entries()) for(const m of line.matchAll(/(?:delete\s+)?\b(?:S\.(?:tax|opts|name|names|guide|scene|loans|rules|style)\b(?:\.\w+|\[[^\]]+\])*|its\("\w+"\)(?:\.\w+|\[[^\]]+\])+)(?:\s*(?:[-+*|&?]{0,2}=)(?!=|>))?/g)){
    if(!/^delete|=$/.test(m[0])) continue; const near = line.slice(max0(m.index-90), m.index+190); if(/changed\(\)|order\(|save_\("copy"\)/.test(near)||/S\.guide = i;/.test(near)) continue; bad.push(`${f}:${i+1} ${m[0]}`); }
  assert.deepEqual(bad, []);
});
const max0 = v => Math.max(0, v);
test("a town at its limits: four saves, opened again, out to a file and in", async () => {
  const {a, id} = await setup(); a.run("S.mode = 'free'; globalThis.fill_ = n => { const l = []; for(let x=-160;x<160&&l.length<n;x+=2) for(let z=-160;z<160&&l.length<n;z+=2) if(planThing('oak',x,z).ok) l.push(['oak',x,z,0,1]); return order(() => placeThings(l)); }"); assert.ok(a.run("fill_(20000).ok")); assert.equal(a.run("fill_(1).err"), "room");
  for(let i = 0; i < 4; i++){ a.run("changed()"); assert.equal(await a.save_(), true); } const r = await a.fetchTown(id); assert.ok(r.ok&&!r.older&&!r.lost.length); assert.equal(r.d.things.length, 20000); const text = JSON.stringify({app:"gitcity-town",v:1,town:r.d}); a.run("globalThis.in_ = null"); const back = await a.run("importTown")({size:text.length,text:async () => text}); assert.ok(back.ok); assert.equal(back.d.things.length, 20000);
});
test("leaving while something is tried out: the saved town is safe, and the change is not dropped without a word", async () => {
  const {a, id} = await setup(); a.run("trial = {base:JSON.stringify(pack()),card:cardOf()}"); const money = a.run("S.money"); assert.equal(await a.parting(), true); a.run("S.money = 5; changed()"); assert.equal(await a.parting(), false); assert.ok(a.said.includes("tried")); assert.equal((await a.fetchTown(id)).d.money, money); a.answers.push("drop"); assert.equal(await a.parting(), true);
});
test("What if with nothing but a budget: it is a change, both futures run, and it is not left without a question", async () => {
  const disk = new Disk(), a = await page(disk, true); a.fresh({seed:1,name:"Mill"}); await a.save_("copy"); const id = a.slot().id; a.run("for(let i=0;i<50;i++) tick()"); await a.run("startTrial()"); assert.ok(a.run("trial")); assert.equal(a.run("trialSame()"), true); await a.run("compare(1)"); assert.equal(a.run("trial.res"), undefined); assert.ok(a.said.includes("tr_same"));
  assert.ok(a.run('order(() => setFund("aid",55)).ok')); assert.equal(a.run("trialSame()"), false); await a.run("compare(1)"); assert.equal(a.run("trial.res.length"), 2); assert.equal(a.run('fund("aid")'), 55);
  assert.equal(await a.parting(), false, "left without a question"); assert.ok(a.said.includes("tried")); const disk_ = await a.fetchTown(id); assert.equal(disk_.d.x.services?.fund.aid ?? 100, 100, "the saved town is the one from before");
  a.run("undo()"); assert.equal(a.run('fund("aid")'), 100); assert.equal(a.run("trialSame()"), true); assert.equal(await a.parting(), true, "taken back: nothing to ask");
  a.run('order(() => setFund("aid",55))'); await a.run("keepTrial()"); assert.equal(a.run("trial"), null); const l = await a.towns(); assert.equal(l.length, 2); assert.equal((await a.fetchTown(a.slot().id)).d.x.services.fund.aid, 55); assert.equal((await a.fetchTown(id)).d.x.services?.fund.aid ?? 100, 100);
});
