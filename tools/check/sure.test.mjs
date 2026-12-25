// Nothing a town misses for long goes at the first press. The road tool itself runs here, with a page of its own that only writes down what it is told
import test from "node:test"; import assert from "node:assert/strict"; import {readFileSync, readdirSync} from "node:fs"; import {rules} from "./play.mjs"; const G = await rules(), J = c => JSON.parse(G(`JSON.stringify(${c})`)), src = f => readFileSync("src/play/" + f, "utf8");
// A dry and level place, away from the water of the map
G(`globalThis.flat = () => { for(let x=-170;x<60;x+=20) for(let z=-120;z<130;z+=20){ let a = 1e9, b = -1e9; for(let i=-10;i<=140;i+=10) for(let j=-70;j<=70;j+=10){ const y = isWet(x+i,z+j)?99:height(x+i,z+j); a = min(a,y); b = max(b,y); } if(b-a<3&&![...D.roads.near(x+65,z,95)].length) return [x,z]; } throw Error("no level place"); }`);
G(`globalThis.base = () => { newTown({map:"river",seed:1}); S.money = 9e8; S.grace = 1e9; S.opts.calm = true; const [x,z] = globalThis.O = flat(), R = (a,b,c,d,k="street") => { const r = buildRoad({a:snap(x+a,z+b,3),b:snap(x+c,z+d,3),c:null,k}); if(!r.ok) throw Error(r.err); }; R(0,0,130,0); R(20,0,20,-60); R(45,0,45,-60); R(20,-60,45,-60); R(20,-30,45,-30); hourly(); }`);
G(`globalThis.put = (k,q=1) => { for(let s=60;s<125;s+=2){ const [x,z] = O, p = snap(x+s,z,3); if(!p.e) continue; const r = placeLot({use:"civic",k,v:2,look:1,size:"L",w:13,d:9.2,on:{e:p.e,q,s:nearest(edge(p.e),x+s,z).s}}); if(r.ok&&lot(r.id).e){ lot(r.id).b.done = S.tick-1; hourly(); return r.id; } } throw Error("no room for "+k); }`);
// The page: SEEN holds the toasts and the red plates, NOW is the clock of the hand
G(`globalThis.page = () => { globalThis.SEEN = {toast:[],red:0,plan:0,ok:false,tip:""}; globalThis.NOW = 1000; const METRES = 5, LOOKS = [], DRAWN = [], PLANNED = [], performance = {now:() => NOW}, el = () => ({}), svg = () => "", P = {now:"road",ask:{}}, say = (k,o) => k+(o?" "+JSON.stringify(o):""), cash = v => "$"+rint(v/100), nf = v => String(v), nameLot = l => l.b.k, canPay = () => true, why = r => r.err, toast = s => SEEN.toast.push(s), refuse = r => toast("no "+r.err), note = toast, tip = s => { SEEN.tip = s; }, bar = () => {}, hint = () => {}, mark = () => { SEEN.red = 0; }, ask = on => { SEEN.ok = on!==false; }, ask_ok = ask, circle = () => {}, reach = () => 0, height_ = height, bez_ = bez, dots = () => {}, roading = () => true, listen = () => {};
  const ribbonOf = () => ({n:0}), plates = l => ({n:l.length}), joinGeo = l => ({n:l.reduce((a,g) => a+g.n,0)}), show = (k,g) => { if(k==="mark") SEEN.red = g?g.n:0; if(k==="plan") SEEN.plan = g?1:0; }, drawPlan = () => {}; const tool = null;
  ${(s => s.slice(s.indexOf("const RT = {"), s.indexOf("const ZT_ = {")))(src("tools.js"))}
  ${src("more/blocks.ui.js")}
  return {RT,BL,roadTool,sure,careful}; }`);
const at = "{const l = lot(ID); X = l.x; Z = l.z;}", start = (k = "hospital") => { G(`base(); globalThis.ID = put("${k}"); globalThis.X = 0; globalThis.Z = 0; ${at} globalThis.U = page(); askAnew(); U.RT.snap = false; past = []; 0`); }, stands = () => G("!!lot(ID)?.b"), roads = () => G("S.edges.size"), later = (ms = 1000) => G(`NOW += ${ms}`);
const block = "{a:{x:X-18,z:Z},b:{x:X+18,z:Z},c:{x:X,z:Z+34},k:'street',u:36,v:34}";

test("trying an order names every plot that would lose its building, once each, also for the inner roads", () => {
  start(); const r = J(`(() => { const r = dry(() => layGrid(${block})); return {ok:r.ok,hit:r.hit,homes:r.homes}; })()`); assert.ok(r.ok); assert.ok(r.hit.includes(G("ID"))); assert.equal(new Set(r.hit).size, r.hit.length); assert.equal(r.homes, r.hit.length); assert.ok(stands());
  // Only the road in the middle of the grid goes through it
  const q = "{a:{x:X-26,z:Z-20},b:{x:X+26,z:Z-20},c:{x:X,z:Z+20},k:'street',in:'lane',u:26,v:40}"; const s = J(`(() => { const r = dry(() => layGrid(${q})); return {ok:r.ok,hit:r.hit,out:planRoad({a:{x:X-26,z:Z+20},b:{x:X+26,z:Z+20},c:null,k:'street'}).hit}; })()`); assert.ok(s.ok, "grid"); assert.ok(s.hit.includes(G("ID")), "inner road"); assert.ok(!(s.out||[]).includes(G("ID")));
  // The second road of a pair
  const t = J("(() => { const r = dry(() => layTwin({a:{x:X-30,z:Z+22},b:{x:X+30,z:Z+22},c:null,k:'lane',gap:22,sides:[-1,1]})); return {ok:r.ok,hit:r.hit}; })()"); assert.ok(t.ok, "twin"); assert.ok(t.hit.includes(G("ID")), "second road"); assert.ok(stands());
});
const lay = () => G("BLK = U.BL; BLK.how = 'block'; BLK.u = 36; BLK.v = 34; BLK.a = {x:X-18,z:Z}; BLK.b = {x:X+18,z:Z}; U.roadTool.move({x:X,z:Z+34}); NOW += 1000; U.roadTool.rest(); 0"); G("globalThis.BLK = null");
test("a grid through a hospital: red plates and its name first, built at the second press", () => {
  start(); const n = roads(); lay(); assert.ok(G("SEEN.red") > 0, "red before any press"); assert.match(G("SEEN.tip"), /hospital/); G("U.roadTool.go()"); assert.ok(stands()); assert.equal(roads(), n); assert.match(G("SEEN.toast.at(-1)"), /su_twice.*hospital/); assert.ok(G("SEEN.red") > 0); assert.equal(G("past.length"), 0);
  later(100); G("U.roadTool.go()"); assert.ok(stands(), "a double click is no answer"); later(900); G("U.roadTool.go()"); assert.ok(!stands()); assert.ok(roads() > n); assert.equal(G("past.length"), 1); assert.ok(G("undo().ok")); assert.ok(stands()); assert.equal(roads(), n);
});
test("a pointer at rest is told what goes, though every picture asks the tool again", () => {
  start(); G("BLK = U.BL; BLK.how = 'block'; BLK.u = 36; BLK.v = 34; BLK.a = {x:X-18,z:Z}; BLK.b = {x:X+18,z:Z}; for(let i=0;i<30;i++){ U.roadTool.move({x:X,z:Z+34}); U.roadTool.rest(); NOW += 16; } 0"); assert.ok(G("SEEN.red") > 0); assert.match(G("SEEN.tip"), /hospital/); assert.ok(G("!!BLK.real"));
  G("globalThis.tried = BLK.real; for(let i=0;i<30;i++){ U.roadTool.move({x:X,z:Z+34}); U.roadTool.rest(); NOW += 16; } 0"); assert.ok(G("BLK.real===tried"), "worked out once");
});
test("stepping back or a changed plan asks again, and so does a press long after", () => {
  start(); lay(); G("U.roadTool.go()"); later(); G("askAnew(); U.roadTool.cancel()"); lay(); G("U.roadTool.go()"); assert.ok(stands(), "after a cancel"); later(); G("U.roadTool.move({x:X,z:Z+42}); U.roadTool.go()"); assert.ok(stands(), "a deeper grid"); later(); G("BLK.u = 16; U.roadTool.go()"); assert.ok(stands(), "smaller blocks"); later(); G("U.RT.k = 'avenue'; U.roadTool.go()"); assert.ok(stands(), "another kind of road"); later(20000); G("U.roadTool.go()"); assert.ok(stands(), "long after"); later(); G("U.roadTool.go()"); assert.ok(!stands());
});
test("on a touch screen the tick asks as well", () => {
  start(); lay(); G("U.roadTool.tap({x:X,z:Z+34},null,true)"); assert.ok(G("SEEN.ok")); assert.ok(stands()); G("U.roadTool.go()"); assert.ok(stands()); assert.ok(G("SEEN.ok"), "the tick stays"); later(); G("U.roadTool.go()"); assert.ok(!stands()); assert.ok(!G("SEEN.ok"));
});
test("a pair of roads and a single one ask in the same way", () => {
  for(const twin of [true, false]){ start(); G(`U.BL.how = ${twin}?'twin':null; U.BL.gap = 22; U.BL.side = 0; U.RT.k = 'lane'; U.RT.a = {x:X-30,z:Z+(${twin}?22:0)}; U.roadTool.move({x:X+30,z:Z+(${twin}?22:0)}); 0`); assert.ok(G("U.RT.plan.ok"), G("U.RT.plan.err")); if(twin) assert.ok(G("SEEN.red") > 0); const n = roads(); G("U.roadTool.go()"); assert.ok(stands()); assert.equal(roads(), n); assert.match(G("SEEN.toast.at(-1)"), /su_twice.*hospital/); later(); G("U.roadTool.go()"); assert.ok(!stands(), twin ? "twin" : "single"); assert.ok(roads() > n); }
});
test("ordinary houses go with one press, a pinned one never", () => {
  start(); const f = G("(() => { const l = lot(ID); l.use = 'low'; l.size = 'S'; l.b.k = 'house'; return 1; })()"); assert.ok(f); lay(); G("U.roadTool.go()"); assert.ok(!stands()); start(); G("lot(ID).pin = 1"); lay(); G("U.roadTool.go()"); later(); G("U.roadTool.go()"); assert.ok(stands());
});
// Whatever takes plots away in the rules has to be built through sure() or careful()
test("every tool that can tear something down asks", () => {
  const files = [...readdirSync("src/play").filter(f => /\.js$/.test(f)), ...readdirSync("src/play/more").filter(f => /\.js$/.test(f)).map(f => "more/" + f)], text = files.map(f => [f, src(f)]), can = new Set(["layGrid", "layTwin", "buildPlan"]);
  for(const [, s] of text) for(const m of s.matchAll(/\nfunction (\w+)\([^)]*\)\s*\{([\s\S]*?)(?=\n(?:function|const|let|\/\/) |$)/g)) if(/\bp\.hit\b[^;]*;?[^;]*dropLot\(/.test(m[2]) || /for\(const \w+ of p\.hit\)/.test(m[2])) can.add(m[1]);
  for(const k of ["buildRoad", "changeRoad", "makeRing", "nudge", "buildStation"]) assert.ok(can.has(k), k + " found"); for(const k of ["placeLot", "moveLot"]) can.delete(k);       // these refuse a plot that is built on
  const bare = []; for(const [f, s] of text) for(const l of s.split("\n")) for(const m of l.matchAll(/\b(?:order|orderIt)\(\(\) => ([^;]{0,120})/g)) if([...can].some(k => new RegExp(`\\b${k}\\(`).test(m[1])) && !/\b(sure|careful)\(/.test(l.slice(0, m.index))) bare.push(`${f}: ${m[1].slice(0, 60)}`);
  for(const [f, s] of text) for(const l of s.split("\n")) for(const m of l.matchAll(/\border\((f|\w+\.do)\)/g)) if(!/\bcareful\(/.test(l.slice(0, m.index))) bare.push(`${f}: ${m[0]}`);
  assert.deepEqual(bare, []); start(); const e = G("(() => { const l = lot(ID); return placeLot({use:'civic',k:'clinic',v:1,look:1,size:'S',w:9,d:9,x:l.x,z:l.z,rot:l.rot}).err; })()"); assert.equal(e, "taken");
});
