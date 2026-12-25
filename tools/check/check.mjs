// Quick checks for a pull request. No npm packages, no browser. Usage: node check.mjs [repo folder]
import {readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {join, resolve} from "node:path"; import {tmpdir} from "node:os"; import vm from "node:vm";

const repo = resolve(process.argv[2] || "."), read = f => readFileSync(join(repo, f), "utf8");
const bad = []; let done = 0;
const check = (name, f) => { const n = bad.length; try{ f(m => bad.push(`${name}: ${m}`)); }catch(e){ bad.push(`${name}: ${(e.stderr?.toString() || e.message).trim().slice(0, 600)}`); } done++; console.log(bad.length === n ? "ok  " : "FAIL", name); };
const sources = ["src", "src/eras", "src/play/more"].flatMap(d => readdirSync(join(repo, d)).filter(f => f.endsWith(".js")).map(f => `${d}/${f}`));

check("build", () => { execFileSync("node", [join(repo, "build.mjs")]); });
const html = read("dist/index.html"), script = [...html.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n");

check("every source file is in the build", fail => { for(const f of sources) if(!script.includes(read(f).trimEnd())) fail(`${f} is missing: add it to the list in build.mjs`); });

// All files share one module scope, so Node reports a repeated let, const, class or function here
check("syntax of the joined module", fail => {
  const dir = mkdtempSync(join(tmpdir(), "gitcity-")), f = join(dir, "page.mjs"); writeFileSync(f, script);
  try{ execFileSync("node", ["--check", f], {stdio: "pipe"}); }
  catch(e){ const m = e.stderr.toString(), name = m.match(/Identifier '([^']+)' has already/)?.[1]; const where = name ? sources.filter(s => new RegExp(`^(?:let|const|class|function\\*?|async function)\\b.*?\\b${name.replace("$", "\\$")}\\b`, "m").test(read(s))) : []; fail(name ? `the name "${name}" is declared twice (look in ${where.join(", ")})` : m.split("\n").slice(1, 6).join("\n")); }
  finally{ rmSync(dir, {recursive: true}); }
});

// The files of the game are one function: a second function of the same name takes the place of the first without a word
check("names of functions in the game", fail => { const seen = new Map(); for(const f of ["src/play", "src/play/more"].flatMap(d => readdirSync(join(repo, d)).filter(f => f.endsWith(".js")).map(f => `${d}/${f}`))) for(const m of read(f).matchAll(/^(?:[^{\n]*?; )?(?:async )?function\*? (\w+)/gm)){ if(seen.has(m[1])) fail(`${m[1]} in ${f} is already the name of a function in ${seen.get(m[1])}`); seen.set(m[1], f); } });

check("translations", fail => {
  const {TEXT, CITY_NAME, LANGS} = vm.runInNewContext(read("src/i18n.js") + "\n;({TEXT, CITY_NAME, LANGS})", {navigator: {languages: ["en"]}, localStorage: {getItem: () => null}});
  const n = Object.keys(LANGS).length, holes = s => [...s.matchAll(/\{(\w)\}/g)].map(m => m[1]).sort().join();
  for(const [table, rows] of Object.entries({TEXT, CITY_NAME})) for(const [k, r] of Object.entries(rows)){
    if(r.length !== n) fail(`${table}.${k} has ${r.length} of ${n} languages`);
    r.forEach((s, i) => { if(!s || !s.trim()) fail(`${table}.${k} is empty in ${Object.keys(LANGS)[i]}`); else if(holes(s) !== holes(r[0])) fail(`${table}.${k} has other placeholders in ${Object.keys(LANGS)[i]}`); });
  }
  const page = read("src/page.html"), code = sources.map(read).join("\n");
  for(const m of [...page.matchAll(/data-t="(\w+)"/g), ...code.matchAll(/\btr\("(\w+)"[,)]/g)]) if(!TEXT[m[1]]) fail(`the text "${m[1]}" is used but not defined`);
  const main = read("src/main.js"), meta = main.match(/const cityMeta = [^{]*\{ const src = \{([^}]*)\}/)[1], towns = [...meta.matchAll(/(\w+):/g)].map(m => m[1]), groups = [...main.match(/const GROUPS = (\[\[.*?\]\]);/)[1].matchAll(/"(\w+)"/g)].map(m => m[1]);
  for(const t of new Set([...towns, ...groups])){ if(!CITY_NAME[t]) fail(`the town "${t}" has no name`); if(!towns.includes(t)) fail(`the town "${t}" has no difficulty in cityMeta`); if(groups.filter(g => g === t).length !== 1) fail(`the town "${t}" must be in GROUPS once`); }
});

check("facade ids", fail => {
  const seen = new Map(); for(let i = 0; i <= 14; i++) seen.set(i, "src/render.js (built in)");
  for(const f of sources) for(const m of read(f).matchAll(/\{\s*id:\s*(\d+)\s*,\s*cw:/g)){ if(seen.has(+m[1])) fail(`facade ${m[1]} in ${f} is already used in ${seen.get(+m[1])}`); seen.set(+m[1], f); }
  if(seen.size < 20) fail("found almost no facades: has FACADE.push changed its form?");
});

console.log(`${done} checks, ${bad.length} problems`); if(bad.length){ console.error("\n" + bad.join("\n")); process.exit(1); }
