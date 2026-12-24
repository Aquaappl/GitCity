// Joins src/ into one self-contained page: dist/index.html
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";

const parts = [
  "settings", "i18n", "render", "shapes", "landmarks-1", "landmarks-2", "landmarks-3", "geodata", "towns", "junctions",
  "eras/edo", "eras/europe", "eras/desert", "eras/future", "eras/space", "eras/modern",
  "landmarks-europe", "landmarks-asia", "landmarks-americas", "network", "freeway-ends", "world", "sky", "buildings", "main",
];
const read = f => readFileSync(new URL(`src/${f}`, import.meta.url), "utf8").trimEnd();
const page = read("page.html").replace("/* script */", () => parts.map(p => read(p + ".js")).join("\n"));

mkdirSync(new URL("dist", import.meta.url), {recursive: true});
writeFileSync(new URL("dist/index.html", import.meta.url), page + "\n");
console.log(`dist/index.html ${(page.length / 1024).toFixed(0)} KB`);
