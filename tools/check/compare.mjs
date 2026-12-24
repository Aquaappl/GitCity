// "Compare with" in photo mode, through its own controls: both days come from the real history, and closing puts the town back.
// Usage: node compare.mjs <repo folder> <three folder>
import {boot} from "./host.mjs";
const [repo, three] = process.argv.slice(2); let bad = 0; const say = (ok, t) => { if(!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); };
const X = await boot({width: 900, height: 560, html: repo + "/dist/index.html", three, now: "2026-12-23T03:00:00Z"});
X(`document.body.classList = {toggle(){},add(){},remove(){}}; $("take").focus = $("labBtn").focus = () => {}; for(const e of ["ix","sx","wx"]) $(e).value = "auto"; $("then").options = [{},{},{}]; $("photo").hidden = true; 0`);
const open = (days, day) => X(`extra = 0; $("ix").value = "auto"; digest(${JSON.stringify({user: "tester", days, day})}); openCity("plains",4242,0); growTo(0,0); 0`);
const now = () => X(`JSON.stringify([shown,ruinTo,built,progress,extra,fleet.length,W.fleetKey,$("ix").value])`), shoot = on => X(`photoMode(${on}); ({hidden:$("then").parentNode.hidden,off:$("then").disabled,note:!$("tryNote").hidden})`);
// the two captions of a picture, as takePhoto asks for them
const pair = ago => X(`$("then").onchange({target:{value:"${ago}"}}); const l = [${ago},0].map(showDay); showDay(${ago}); l`).map(t => ({day: t.split(" · ")[0], houses: +t.replace(/,/g, "").match(/(\d+)$/)[1]}));
const A = [["2026-10-15", 100], ["2026-12-22", 5]];
X("$('then').parentNode = {}; 0");
{ open(A); const s = now(), o = shoot(true), p = pair(30); say(!o.hidden && !o.off && !o.note, "a history of two months can be compared"); say(p[0].day === "Nov 23, 2026" && p[1].day === "Dec 23, 2026" && p[1].houses === JSON.parse(s)[2], `both days: ${JSON.stringify(p)}`); shoot(false); say(now() === s, "closing puts town, cars and progress back"); }
{ open(A); X(`extra = 500; refresh(0); 0`); const s = now(), o = shoot(true); say(o.off && o.note, "no comparison while 500 commits are tried out"); shoot(false); say(now() === s, "the preview is still there"); X(`extra = 0; refresh(0); 0`); say(!shoot(true).off, "after the preview it is back"); shoot(false); }
{ open(A); X(`$("ix").value = "30"; refresh(0); 0`); const o = shoot(true); say(o.off && o.note, "no comparison while a break is tried out"); shoot(false); X(`$("ix").value = "auto"; 0`); }
const oct1 = Date.UTC(2026, 9, 1) / 864e5;
{ open([["2026-09-15", 40], ["2026-10-01", 30]], oct1); say(shoot(true).hidden, "a copy of October 1 that starts on September 15 is too short"); shoot(false); }
{ open([["2026-08-01", 40], ["2026-10-01", 30]], oct1); const s = now(), o = shoot(true), p = pair(30); say(!o.hidden && !o.off && p[0].day === "Sep 1, 2026" && p[1].day === "Oct 1, 2026" && p[1].houses === JSON.parse(s)[2] && p[0].houses < p[1].houses, `a copy ends on its own day: ${JSON.stringify(p)}`); shoot(false); say(now() === s, "closing puts the copy back"); }
console.log(`${bad} problems`); process.exit(bad ? 1 : 0);
