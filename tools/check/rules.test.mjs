// The growth rules on fixed histories, in plain Node. Usage: GITCITY=<repo folder> node --test rules.test.mjs
// Takes the "Commits → growth" part of src/main.js as it is, so nothing is copied. If the markers move, the first test says so.
import {readFileSync} from "node:fs"; import {join} from "node:path"; import test from "node:test"; import assert from "node:assert/strict";

const repo = process.env.GITCITY || ".", read = f => readFileSync(join(repo, "src", f), "utf8");
const main = read("main.js"), a = main.indexOf("// ───────── Commits → growth"), b = main.indexOf("const DIS_TEMP");
test("the rules are where this test looks for them", () => assert.ok(a > 0 && b > a));

const DAY = 864e5, iso = n => new Date(n * DAY).toISOString().slice(0, 10), num = s => Date.parse(s + "T00:00:00Z") / DAY;
// now: local date and time of the visitor
function world(now, days, {diff = 5, cap = 1000, idle = "auto"} = {}){
  const [Y, M, D, h] = now.split(/[- :T]/).map(Number), Real = Date;
  class Clock extends Real{ constructor(...x){ x.length ? super(...x) : super(Y, M - 1, D, h || 12); } }
  const fields = {ix: {value: idle}, sx: {value: "auto"}, wx: {value: "auto"}}, src = read("settings.js").replace(/^import .*$/gm, "") + main.slice(a, b);
  const X = new Function("document", "matchMedia", "innerWidth", "location", "Date", "W", "given", "save", "read", `${src}
    digest(given); tally();
    return {damage, tally, effective, missing, target, toCommits, need, dayNo, NEED, DAMAGE, RANKS, get p(){ return progress; }, get streak(){ return streak; }, get idle(){ return idle; }, get total(){ return total; }, get recent(){ return recent; }, get yearly(){ return yearly; }, add(n){ extra += n; tally(); }}`)
    ({getElementById: i => fields[i]}, () => ({matches: true}), 1200, {protocol: "file:", pathname: "/"}, Clock, {C: {diff}, CAP: cap}, {user: "x", days}, () => {}, () => null);
  X.W = {diff}; return X;
}
const run = (from, n, c = 1) => Array.from({length: n}, (_, i) => [iso(num(from) + i), c]), near = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-6, `${m || ""} ${x} is not ${y}`);

test("damage: nothing below a week, the table at its steps, straight lines between, never more than the last step", () => {
  const X = world("2026-03-01", []); assert.equal(X.damage(0), 0); assert.equal(X.damage(6), 0);
  for(const [d, p] of X.DAMAGE) near(X.damage(d), p, `day ${d}`);
  for(let i = 1; i < X.DAMAGE.length; i++){ const [d0, p0] = X.DAMAGE[i - 1], [d1, p1] = X.DAMAGE[i]; near(X.damage((d0 + d1) / 2), (p0 + p1) / 2); }
  near(X.damage(4000), X.DAMAGE.at(-1)[1]); for(let d = 1; d < 200; d++) assert.ok(X.damage(d) >= X.damage(d - 1));
});
test("no history, and the first day", () => {
  const X = world("2026-03-01", []); assert.deepEqual({...X.p}, {g: 0, debt: 0, loss: 0}); assert.equal(X.target(), 0); assert.equal(X.streak, 0); assert.equal(X.idle, 0);
  const Y = world("2026-03-01", [["2026-03-01", 1]]); assert.equal(Y.target() >= 1, true); assert.equal(Y.streak, 1);
});
test("without a break every commit counts once", () => { const X = world("2026-03-10", run("2026-03-01", 10, 4)); assert.equal(X.p.g, 40); assert.equal(X.p.debt, 0); assert.equal(X.streak, 10); });
test("a break around each step of the table: lost now, owed, and paid back double", () => {
  for(const gap of [6, 7, 8, 13, 14, 15, 29, 30, 31, 59, 60, 61, 119, 120, 121, 400]){
    const X = world(iso(num("2025-01-10") + gap), run("2025-01-01", 10, 20)), v = X.damage(gap); assert.equal(X.idle, gap); near(X.p.loss, v, `gap ${gap}`); near(X.p.g, 200 * (1 - v)); near(X.p.debt, 200 * v);
    const back = iso(num("2025-01-10") + gap), Y = world(back, [...run("2025-01-01", 10, 20), [back, 5]]), paid = Math.min(5, 200 * v); near(Y.p.g, 200 * (1 - v) + 5 + paid, `back after ${gap}`); near(Y.p.debt, 200 * v - paid); assert.equal(Y.p.loss, 0);
  }
});
test("dates: year end, leap day, order, more than one entry a day, zero days", () => {
  assert.equal(world("2025-01-02", [["2024-12-31", 1], ["2025-01-01", 1], ["2025-01-02", 1]]).streak, 3);
  assert.equal(world("2024-03-01", [["2024-02-28", 1], ["2024-02-29", 1], ["2024-03-01", 1]]).streak, 3);
  assert.equal(world("2026-03-01", [["2026-02-28", 1], ["2026-03-01", 1]]).streak, 2);
  const X = world("2026-03-10", [["2026-03-10", 2], ["2026-03-08", 1], ["2026-03-09", 0], ["2026-03-10", 3]]); assert.equal(X.total, 6); assert.equal(X.streak, 1); assert.equal(X.p.g, 6);
  const Y = world("2026-03-11 01:00", run("2026-03-01", 10)); assert.equal(Y.idle, 1); assert.equal(Y.streak, 10);
});
test("on any history: nothing is lost from the books, and the number shown is exactly enough", () => {
  let s = 1; const R = () => (s = Math.imul(s, 48271) % 2147483647, Math.abs(s) / 2147483647);
  for(let k = 0; k < 60; k++){
    const days = []; let d = num("2023-01-01"), sum = 0; while(d < num("2026-03-01")){ const c = 1 + Math.floor(R() ** 3 * 30); days.push([iso(d), c]); sum += c; d += R() < .06 ? Math.ceil(R() * 150) : 1 + Math.floor(R() * 3); }
    const diff = 1 + k % 10, X = world("2026-03-01", days, {diff}); near(X.p.g + X.p.debt, sum, "progress plus debt"); assert.ok(X.p.g >= 0 && X.p.debt >= 0);
    let last = -1; for(let n = 0; n < 4000; n += 97){ const e = X.effective(X.W, n); assert.ok(e >= last - 1e-9 && e <= X.need(X.W) + 1e-9, "more commits never shrink a town"); last = e; }
    const at = X.target(); for(const step of [at + 1, at + 25, Math.floor((at + 1000) / 2), 1000]) if(step > at && step <= 1000){ const n = X.missing(step), t = m => { const Y = world("2026-03-01", days, {diff}); Y.add(m); return Y.target(); };
      assert.ok(X.effective(X.W, n) >= X.toCommits(step), `history ${k}: ${n} commits must reach step ${step}`); if(n > 1) assert.ok(X.effective(X.W, n - 1) < X.toCommits(step), `history ${k}: ${n - 1} must not`);
      assert.ok(t(n) >= step, `history ${k}, level ${diff}: after the ${n} commits shown the town is at ${t(n)}, not ${step}`); }
  }
});
test("the tables in both READMEs match settings.js", () => {
  const X = world("2026-03-01", []); for(const f of ["README.md", "README.ja.md"]){ const t = readFileSync(join(repo, f), "utf8"), rows = [...t.matchAll(/^\| *([\d,]+)[^|\d]*\|([^|\n]*)/gm)].map(m => [+m[1].replace(/,/g, ""), m[2]]);
    for(let i = 1; i <= 10; i++) assert.ok(rows.some(([d, r]) => d === i && +r.replace(/[^\d]/g, "") === X.NEED[i]), `${f}: level ${i} needs ${X.NEED[i]}`);
    for(const [d, p] of X.DAMAGE) assert.ok(rows.some(([x, r]) => x === d && r.includes(Math.round(p * 100) + "%")), `${f}: ${d} days, ${p * 100}%`); }
});
test("an earlier day is the town as it was on that day, and asking for it changes nothing", () => {
  const days = [...run("2025-01-01", 40, 6), ...run("2025-03-01", 20, 3), ...run("2025-06-15", 90, 5)], X = world("2025-09-30", days), now = {...X.p}, was = X.target();
  for(const d of ["2024-12-31", "2025-01-01", "2025-02-05", "2025-02-20", "2025-02-28", "2025-03-01", "2025-05-30", "2025-06-15", "2025-09-12", "2025-09-20", "2025-09-30"]){
    const Y = world(d, days.filter(x => num(x[0]) <= num(d))); X.tally(num(d)); assert.deepEqual({...X.p}, {...Y.p}, d); assert.equal(X.target(), Y.target(), d);
  }
  X.tally(); assert.deepEqual({...X.p}, now); assert.equal(X.target(), was);
});
