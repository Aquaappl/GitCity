// Joins src/ into one self-contained page: dist/index.html
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";

const parts = [
  "settings", "i18n", "render", "signs", "shapes", "landmarks-1", "landmarks-2", "landmarks-3", "geodata", "towns", "junctions",
  "eras/edo", "eras/europe", "eras/desert", "eras/future", "eras/space", "eras/modern",
  "landmarks-europe", "landmarks-asia", "landmarks-americas", "network", "freeway-ends", "world", "sky", "buildings", "play", "main",
];
// The town building game. Its files share one closure of their own, which runs when the game is opened
const play = ["core", "systems", "map", "nature", "roads", "lots", "place", "streets", "things", "plans", "land", "supply", "sim", "move", "walk", "crossings", "care", "transit", "rail", "environ", "whatif", "scenes", "check", "more/*.js", "names", "lang", "text", "more/*.words.js", "view", "dress", "folk", "body", "car", "wheels", "life", "own", "maps", "green", "catalog", "labels", "council", "trial", "album", "tasks", "traffic", "trains", "adopt", "tools", "panels", "save", "exit", "menu", "more/*.ui.js", "ui"];
// Systems of their own (src/play/systems.js): every file of a kind in src/play/more/, by name
const found = (p, l = readdirSync(new URL("src/play/more/", import.meta.url)).sort()) => l.filter(f => p === "more/*.js" ? /^[^.]+\.js$/.test(f) : f.endsWith(p.slice(6))).map(f => "more/" + f.slice(0, -3));
const read = f => readFileSync(new URL(`src/${f}`, import.meta.url), "utf8").trimEnd();
const parts_ = parts.map(p => p === "play" ? `const playGame = () => {\n${play.flatMap(f => f.includes("*") ? found(f) : [f]).map(f => read(`play/${f}.js`)).join("\n")}\n};` : read(p + ".js"));
const page = read("page.html").replace("/* script */", () => parts_.join("\n"));

mkdirSync(new URL("dist", import.meta.url), {recursive: true});
writeFileSync(new URL("dist/index.html", import.meta.url), page + "\n");
console.log(`dist/index.html ${(page.length / 1024).toFixed(0)} KB`);
