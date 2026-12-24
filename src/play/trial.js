// ───────── What if, on the page ─────────
// How a system writes its figure in the table: TOLD.name = v => text. The name in words is tr_name, whether more is better stands in BETTER
const TOLD = {};
// While something is tried out the clock stands, and the saved town stays the one from before
let trial = null;                           // {base: the town before, card, cam, res: [before,after], days, run}
async function startTrial(){
  if(trial||!S) return; const may = await parting(); if(!S||trial) return; if(!may||!slot){ dropped = false; toast(say("notSaved")); return; } trial = {base:JSON.stringify(pack()),card:cardOf(),was:speed||1}; past = []; setSpeed(0); drawTrial(); }
function dropTrial(){ if(trial?.run) trial.run.stop = true; trial = null; if(P?.trial) P.trial.hidden = true; }
const trialSame = () => { const a = JSON.parse(trial.base), b = pack(); return ["nodes","edges","lots","things","areas","parts","stops","lines","land","felled","tax","loans"].every(k => JSON.stringify(a[k])===JSON.stringify(b[k])); };
function drawTrial(){
  const T_ = trial; if(!T_){ P.trial.hidden = true; return; } P.trial.hidden = false; const go = n => el("button",{className:"main",textContent:say("tr_run",{n}),on:() => compare(n)});
  if(T_.run){ const bar_ = el("progress",{max:1,value:T_.run.at,"aria-label":say("tr_busy")}); T_.run.bar = bar_; P.trial.replaceChildren(el("b",{textContent:say("tr_busy")}),bar_,el("button",{textContent:say("tr_stop"),on:() => { T_.run.stop = true; }})); return; }
  if(!T_.res){ P.trial.replaceChildren(el("b",{textContent:say("tr_title")}),el("p",{textContent:say("tr_about")}),el("div",{className:"row"},go(3),go(12),el("button",{textContent:say("tr_back"),on:() => backTo()}))); return; }
  const [a,b] = T_.res, F_ = {pop:nf,money:cash,net:v => (v>=0?"+":"")+cash(v),mid:v => say("tr_min",{n:nf(v)}),slow:v => say("tr_min",{n:nf(v)}),cars:nf,stuck:nf,noise:v => nf(v)+"%",value:v => nf(v,1),trouble:nf,...TOLD};
  P.trial.replaceChildren(el("b",{textContent:say("tr_after",{n:T_.days})}),el("table",{},el("tr",{},el("th"),...["tr_before","tr_with","tr_diff"].map(k => el("th",{scope:"col",textContent:say(k)}))),...Object.keys(BETTER).filter(k => !free()||k!=="money"&&k!=="net").map(k => { const d = rint((b[k]-a[k])*10)/10, w = BETTER[k]*sign_(d*10); return el("tr",{},el("th",{scope:"row",textContent:say("tr_"+k)}),el("td",{textContent:F_[k](a[k])}),el("td",{textContent:F_[k](b[k])}),el("td",{className:w>0?"good":w<0?"bad":"",textContent:d?(d>0?"+":"−")+nf(abs(d),abs(d)<10&&d%1?1:0):"±0"})); })),
    el("p",{className:"dim",textContent:say("tr_note")}),el("div",{className:"row"},el("button",{className:"main",textContent:say("tr_keep"),on:keepTrial}),el("button",{textContent:say("tr_more"),on:() => { T_.res = null; drawTrial(); }}),el("button",{textContent:say("tr_back"),on:() => backTo()}))); }
async function compare(months){
  const T_ = trial; if(!T_||T_.run) return; tool.cancel(); if(trialSame()) return toast(say("tr_same")); const run = T_.run = {at:0}, tw = [beside(JSON.parse(T_.base),months),beside(pack(),months)]; T_.days = months; bar(); drawTrial();
  while(!tw.every(t => t.done)){ const p = tw.map(t => t.turn(12)); run.at = (p[0]+p[1])/2; if(run.bar) run.bar.value = run.at; await new Promise(ok => setTimeout(ok,0)); if(run.stop||trial!==T_){ T_.run = null; if(trial===T_) drawTrial(); return; } } T_.run = null; T_.res = tw.map(t => t.sum()); drawTrial(); }
// Go on with the change, in a slot of its own; the town from before stays in the old one
async function keepTrial(){ const n = trial.was; dropTrial(); S.name = say("tr_name",{n:S.name}).slice(0,40); past = []; era++; slot = null; dropped = killed = false; await save_("copy"); document.title = `${S.name} | GitCity`; setSpeed(n); hud(); }
function backTo(){ const T_ = trial; if(!T_) return; const s = slot, cam = [camera.position.clone(),ctl.target.clone()], n = T_.was; dropTrial(); begin(JSON.parse(T_.base)); slot = s; camera.position.copy(cam[0]); ctl.target.copy(cam[1]); fly = null; setSpeed(n); savedNote(); }
