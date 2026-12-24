// Loading the history: what counts as a good file, and what is kept when it is not. Plain Node. Usage: GITCITY=<repo folder> node --test load.test.mjs
import {readFileSync} from "node:fs"; import {join} from "node:path"; import test from "node:test"; import assert from "node:assert/strict";

const repo = process.env.GITCITY || ".", read = f => readFileSync(join(repo, "src", f), "utf8");
const main = read("main.js"), a = main.indexOf("// ───────── Commits → growth"), b = main.indexOf("const DIS_TEMP");
const file = (body, status = 200) => async () => ({ok: status === 200, status, json: async () => JSON.parse(body)}), days = d => file(JSON.stringify({user: "x", days: d}));
// One visit. `store` is the browser's storage and lives on between visits; `full` stands for a browser that refuses to save
async function visit(fetch, store, {path = "/GitCity/", protocol = "https:", now = [2026, 2, 1], full = false, extra = ""} = {}){
  class Clock extends Date{ constructor(...x){ x.length ? super(...x) : super(...now, 12); } }
  const el = () => ({append(...x){ this.has = [...(this.has || []), ...x]; }, setAttribute(){}, value: "auto"}), fields = {}, body = el(); let reloads = 0;
  const X = new Function("document", "matchMedia", "innerWidth", "location", "Date", "W", "fetch", "save", "read", "tr", `${read("settings.js").replace(/^import .*$/gm, "")}${main.slice(a, b)}
    return {load, digest, readDays, sample, retry, get r(){ return {user, total, idle, streak, sampleData, copyDay, days: history_.length}; }}`)
    ({getElementById: i => fields[i] ||= el(), createElement: el, body}, () => ({matches: true}), 1200, {protocol, pathname: path, reload(){ reloads++; }}, Clock, {C: {diff: 1}, CAP: 100}, fetch,
      (k, v) => { if(!full) store[k] = String(v); }, k => store[k] ?? null, k => k);
  const d = await Promise.race([X.load(), new Promise(r => setTimeout(r, 20, null))]); if(d) X.digest(d); return {...(d ? X.r : {message: !!body.has}), X, retry: async () => { await X.retry().onclick(); return reloads; }};
}
const GOOD = [["2026-02-27", 3], ["2026-02-28", 4], ["2026-03-01", 5]], BAD = {
  "a null row": days([null]), "no usable row": days([["x", 1], 7]), "one broken row among good ones": days([...GOOD, null]), "31 February": days([["2026-02-31", 4]]), "29 February in a common year": days([["2026-02-29", 4]]), "month 13": days([["2026-13-01", 4]]), "day 0": days([["2026-01-00", 4]]),
  "true as a count": days([["2026-02-27", true]]), "a count as text": days([["2026-02-27", "4"]]), "null as a count": days([["2026-02-27", null]]), "a negative count": days([["2026-02-27", -4]]), "half a count": days([["2026-02-27", 1.5]]), "a count beyond all numbers": file('{"user":"x","days":[["2026-02-27",1e999]]}'),
  "a number as a date": days([[20260227, 4]]), "a date with a time": days([["2026-02-27T00:00", 4]]), "broken JSON": file('{"user":"x","days":[['), "HTML": file("<!DOCTYPE html><p>Sign in"), "null": file("null"), "a list": file("[]"), "no days": file('{"user":"x"}'), "days as an object": file('{"days":{}}'),
  "503": file("", 503), "offline": async () => { throw new TypeError("offline"); }};

test("a good file is shown and kept", async () => { const s = {}, v = await visit(days(GOOD), s); assert.equal(v.total, 12); assert.equal(v.streak, 3); assert.equal(v.copyDay, null); assert.equal(Object.keys(s).length, 1); });
test("no activity at all is a good file too", async () => { const s = {}; let v = await visit(days([]), s); assert.equal(v.total, 0); assert.equal(v.sampleData, false); v = await visit(BAD.offline, s); assert.equal(v.total, 0); assert.notEqual(v.copyDay, null); });
for(const [name, bad] of Object.entries(BAD)) test(`${name}: the last good copy is shown and stays as it was; without one there is a message`, async () => {
  const s = {}; await visit(days(GOOD), s); const kept = JSON.stringify(s), v = await visit(bad, s, {now: [2026, 2, 20]}); assert.equal(v.total, 12); assert.equal(v.streak, 3); assert.equal(v.idle, 0); assert.notEqual(v.copyDay, null); assert.equal(JSON.stringify(s), kept);
  assert.equal(await v.retry(), 0, "trying again with the same answer changes nothing"); const w = await visit(days([...GOOD, ["2026-03-20", 1]]), s, {now: [2026, 2, 20]}); assert.equal(w.total, 13); assert.equal(w.copyDay, null);
  const t = {}, m = await visit(bad, t); assert.equal(m.message, true); assert.deepEqual(t, {});
});
test("without a data.json there is a sample, but not for somebody who had a town here", async () => {
  const s = {}; let v = await visit(file("", 404), s); assert.equal(v.sampleData, true); assert.deepEqual(s, {}); v = await visit(BAD.offline, s, {protocol: "file:"}); assert.equal(v.sampleData, true);
  await visit(days(GOOD), s); v = await visit(file("", 404), s); assert.equal(v.sampleData, false); assert.equal(v.total, 12); assert.equal(await v.retry(), 0);
});
test("the sample is a good history on every day of the year", async () => {
  for(const now of [[2026, 0, 1], [2025, 11, 31], [2024, 1, 29], [2024, 2, 1], [2026, 2, 8], [2026, 10, 1]]){ const v = await visit(file("", 404), {}, {now}); assert.equal(v.idle, 0); assert.ok(v.streak >= 8 && v.days > 400, `${now}: ${v.streak} ${v.days}`); }
});
test("another project on the same origin has its own copy", async () => {
  const s = {}; await visit(days(GOOD), s); assert.equal((await visit(BAD.offline, s, {path: "/Other/"})).message, true); assert.equal((await visit(BAD.offline, s, {path: "/GitCity/index.html"})).total, 12);
});
test("a browser that does not save still shows the town", async () => { const s = {}, v = await visit(days(GOOD), s, {full: true}); assert.equal(v.total, 12); assert.deepEqual(s, {}); });
test("a damaged copy is not used", async () => { for(const c of ["", "{", "null", '{"days":[null],"day":20000}', '{"days":[["2026-02-27",3]]}', '{"days":[["2026-02-27",3]],"day":"x"}']){ const s = {}; await visit(days(GOOD), s); s[Object.keys(s)[0]] = c; assert.equal((await visit(BAD.offline, s)).message, true, c); } });
