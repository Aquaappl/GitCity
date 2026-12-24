// What the browser remembers of a visit. Plain Node. Usage: GITCITY=<repo folder> node --test visit.test.mjs
// Takes the lines from "const visitKey" to "function openCity" of src/main.js as they are.
import {readFileSync} from "node:fs"; import {join} from "node:path"; import test from "node:test"; import assert from "node:assert/strict";

const main = readFileSync(join(process.env.GITCITY || ".", "src/main.js"), "utf8"), a = main.indexOf("let guest = false"), b = main.indexOf("function openCity");
test("the code is where this test looks for it", () => assert.ok(a > 0 && b > a));
function page(store, {city = "plains", seed = 4242, step = 8, user = "tester", guest = false, sample = false, copy = null, extra = 0, idle = "auto", ruin = 0, debt = 0} = {}){
  const X = new Function("CITY", "user", "kind", "seed", "sampleData", "copyDay", "extra", "$", "target", "save", "read", "W", `let ruinTo = ${ruin}, progress = {debt: ${debt}}; const {min, max} = Math;${main.slice(a, b)}
    guest = ${guest}; return {visits, choose, saveVisit, key: visitKey(kind, seed)}`)({plains: 1, harbor: 1}, user, city, seed, sample, copy, extra, () => ({value: idle}), () => step, (k, v) => { store[k] = String(v); }, k => store[k] ?? null, {CAP: 1e4});
  return X;
}
const seen = s => { const v = JSON.parse(s["town-seen"])["tester/plains/4242"]; return Array.isArray(v) ? v[0] : v; }, last = (s, o) => { const X = page(s, o), v = X.visits()[X.key]; return Array.isArray(v) ? v[0] : v; };

test("a visit is remembered per user, town and seed", () => {
  const s = {}; page(s).saveVisit(); assert.equal(seen(s), 8); assert.equal(last(s), 8); for(const o of [{user: "other"}, {city: "harbor"}, {seed: 1}]) assert.equal(last(s, o), undefined);
});
test("a link changes nothing, whatever is done there, until a town is picked", () => {
  const s = {"town-city": "harbor", "town-seed": "8"}; for(let i = 0; i < 30; i++) page(s, {seed: i, step: i}).saveVisit(); page(s, {seed: 0, step: 5}); const before = JSON.stringify(s);
  const X = page(s, {seed: 0, step: 9, guest: true}); X.saveVisit(); X.saveVisit(); page(s, {seed: 777, guest: true}).saveVisit(); assert.equal(JSON.stringify(s), before); assert.equal(last(s, {seed: 0}), 0);
  X.choose("plains", 0); X.saveVisit(); assert.equal(s["town-city"], "plains"); assert.equal(s["town-seed"], "0"); assert.equal(last(s, {seed: 0}), 9);
});
test("previews, samples and old copies are not visits", () => { for(const o of [{extra: 5}, {idle: "30"}, {sample: true}, {copy: 20000}]){ const s = {}; page(s, o).saveVisit(); assert.deepEqual(s, {}); } });
test("the oldest of more than 30 towns is forgotten", () => { const s = {}; for(let i = 0; i < 33; i++) page(s, {seed: i}).saveVisit(); const k = Object.keys(JSON.parse(s["town-seen"])); assert.equal(k.length, 30); assert.equal(k[0], "tester/plains/3"); page(s, {seed: 3}).saveVisit(); page(s, {seed: 99}).saveVisit(); assert.equal(last(s, {seed: 3}), 8); });
test("the record of the first version is read", () => { const s = {"town-seen": "plains:7", "town-seed": "4242"}; assert.deepEqual(page(s).visits(), {"tester/plains/4242": [7, 7]}); page(s).saveVisit(); assert.equal(seen(s), 8); });
test("damaged records are left out, the good ones stay", () => {
  const s = {"town-seen": JSON.stringify({"tester/plains/4242": 7, a: "x", b: null, c: -3, d: 1.5, e: {}, f: true, "tester/harbor/8": 12})}; assert.equal(last(s), 7); page(s).saveVisit(); assert.equal(seen(s), 8); assert.equal(last(s, {city: "harbor", seed: 8}), 12); assert.equal(Object.keys(JSON.parse(s["town-seen"])).length, 2);
  for(const v of ["", "{", "null", "3", "[1,2]", '"x"', "plains:", "plains:x", "plains:-4", "nowhere:5"]){ const t = {"town-seen": v, "town-seed": "4242"}; assert.equal(last(t), undefined, v); page(t).saveVisit(); assert.equal(seen(t), 8, v); }
});
test("the records of every earlier version are read, one by one and mixed", () => {
  const s = {"town-seen": JSON.stringify({"tester/plains/4242": 3, "tester/harbor/8": [5], "tester/harbor/9": [5, 9], "tester/harbor/10": [5, "x"], a: [], b: [null, 4], c: [1.5], d: [-1, 3], e: [[2]], f: "7", g: [9, 5]})}, v = page(s).visits();
  assert.deepEqual(v, {"tester/plains/4242": [3, 3], "tester/harbor/8": [5, 5], "tester/harbor/9": [5, 9], "tester/harbor/10": [5, 5], g: [9, 9]}); page(s).saveVisit(); assert.deepEqual(JSON.parse(s["town-seen"])["tester/harbor/9"], [5, 9]); assert.deepEqual(JSON.parse(s["town-seen"])["tester/plains/4242"], [8, 8]);
});
test("while a town rebuilds, the highest step seen is kept, but never more than the town has", () => {
  const s = {}; page(s, {step: 900}).saveVisit(); page(s, {step: 600, debt: 3, ruin: 900}).saveVisit(); assert.deepEqual(JSON.parse(s["town-seen"])["tester/plains/4242"], [600, 900]); page(s, {step: 700, debt: 1}).saveVisit(); assert.deepEqual(JSON.parse(s["town-seen"])["tester/plains/4242"], [700, 900]);
  page(s, {step: 901}).saveVisit(); assert.deepEqual(JSON.parse(s["town-seen"])["tester/plains/4242"], [901, 901]); s["town-seen"] = '{"tester/plains/4242":1000000000}'; page(s, {step: 5, debt: 1}).saveVisit(); assert.deepEqual(JSON.parse(s["town-seen"])["tester/plains/4242"], [5, 10000]);
});
