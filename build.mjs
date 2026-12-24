// Joins src/ into one self-contained page: dist/index.html
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";

const parts = [
  "settings", "i18n", "render", "shapes", "landmarks-1", "landmarks-2", "landmarks-3", "geodata", "towns", "junctions",
  "eras/edo", "eras/europe", "eras/desert", "eras/future", "eras/space", "eras/modern",
  "landmarks-europe", "landmarks-asia", "landmarks-americas", "network", "freeway-ends", "world", "sky", "buildings", "play", "main",
];
// The town building game. Its files share one closure of their own, which runs when the game is opened
const play = ["core", "map", "nature", "roads", "lots", "place", "streets", "things", "plans", "land", "supply", "sim", "move", "walk", "crossings", "care", "transit", "rail", "environ", "whatif", "scenes", "check", "names", "lang", "text", "view", "dress", "folk", "wheels", "life", "own", "maps", "green", "catalog", "labels", "council", "trial", "album", "tasks", "traffic", "trains", "adopt", "tools", "panels", "save", "exit", "menu", "ui"];
const read = f => readFileSync(new URL(`src/${f}`, import.meta.url), "utf8").trimEnd();
const parts_ = parts.map(p => p === "play" ? `const playGame = () => {\n${play.map(f => read(`play/${f}.js`)).join("\n")}\n};` : read(p + ".js"));
const page = read("page.html").replace("/* script */", () => parts_.join("\n"));

mkdirSync(new URL("dist", import.meta.url), {recursive: true});
writeFileSync(new URL("dist/index.html", import.meta.url), page + "\n");
console.log(`dist/index.html ${(page.length / 1024).toFixed(0)} KB`);
