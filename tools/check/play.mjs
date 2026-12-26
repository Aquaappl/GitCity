// The rules of the town building game without a page: joins the files of src/play/ that need no picture. const G = await rules(repo); G("newTown({seed:1})")
import {readFileSync, readdirSync, writeFileSync, mkdtempSync} from "node:fs"; import {join} from "node:path"; import {tmpdir} from "node:os"; import {pathToFileURL} from "node:url";
export const RULES = ["core", "systems", "map", "nature", "roads", "lots", "place", "streets", "things", "plans", "land", "supply", "sim", "move", "walk", "crossings", "care", "transit", "rail", "environ", "whatif", "scenes", "check"];
export async function rules(repo = process.env.GITCITY || "."){
  const read = f => readFileSync(join(repo, "src", f), "utf8"), s = read("settings.js"), help = s.slice(s.indexOf("const {PI"), s.indexOf("let SEED")) + s.slice(s.indexOf("const segD"), s.indexOf("class Grid"));
  const f = join(mkdtempSync(join(tmpdir(), "gitcity-")), "play.mjs"); writeFileSync(f, `${help}\nexport const G = (() => {\n${[...RULES, ...readdirSync(join(repo, "src/play/more")).filter(f => /^[^.]+\.js$/.test(f)).sort().map(f => "more/" + f.slice(0, -3))].map(n => read(`play/${n}.js`)).join("\n")}\nreturn c => eval(c); })();`);
  return (await import(pathToFileURL(f).href)).G;
}
