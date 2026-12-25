// ───────── Before the open town is given up ─────────
// Going back to GitCity, to another town, a new one, one from a file: all go through here. A town that is not saved stays open until the player has decided. Answers whether it may go
let parting_ = null;
function parting(){
  if(!S||dropped||!unsaved()&&!busy_&&!(trial?!trialSame():strayed())) return Promise.resolve(true); if(parting_) return parting_;
  P.veil.hidden = false; keys.clear(); tool.cancel(); P.veil.replaceChildren(el("div",{className:"hud",role:"status"},el("p",{textContent:say("saving_")})));
  return parting_ = (async () => { let ok = false; if(killed) trouble_ = "gone"; else ok = await save_(); if(!P) return true; if(!ok) ok = await askWhat(); else if(trial&&!trialSame()) ok = await askWhat(true); P.veil.hidden = true; return ok; })().finally(() => { parting_ = null; });
}
// The clock stands and nothing can be built meanwhile. "Save as a file" cannot tell whether the file has arrived, so the player still says that the town may go
// tried: the saved town is safe, but what was tried out on it is not
function askWhat(tried_){ return new Promise(ok => {
  const why = () => say(tried_?"s_tried":"s_"+(trouble_||"blocked")), text = el("p",{textContent:why()}), row = el("div",{className:"col"}); let busy = false;
  const add = (k,f,cls="") => row.append(el("button",{className:"wide "+cls,textContent:say(k),on:async e => { if(busy) return; busy = true; row.classList.add("busy"); try{ await f(e.currentTarget); }finally{ busy = false; row.classList.remove("busy"); } }}));
  const tried = r => r?ok(true):(text.textContent = why());
  if(tried_){ add("tr_keep",async () => { await keepTrial(); tried(!unsaved()); },"main"); add("tr_back",async () => ok(true),"risk"); add("stay",async () => ok(false)); }
  const again = !tried_&&!["conflict","gone","unsound"].includes(trouble_); if(again) add("retry",async () => tried(await save_()),"main"); if(!tried_){ add("saveCopy",async () => { const n = S.name; S.name = nextName(n); const r = await save_("copy"); if(!r) S.name = n; tried(r); },again?"":"main"); add("exportIt",async () => { exportTown(pack(),S.name); text.textContent = say("fileOut"); });
  let sure = 0; add("dropIt",async b => { if(!sure){ sure = 1; b.textContent = say("dropSure"); setTimeout(() => { sure = 0; if(b.isConnected) b.textContent = say("dropIt"); },5000); return; } dropped = true; ok(true); },"risk"); add("stay",async () => ok(false)); }
  P.veil.replaceChildren(el("div",{className:"hud",role:"alertdialog","aria-modal":"true","aria-label":say("notSaved")},el("h2",{textContent:(tried_?say("tr_title"):say("notSaved"))+" "+(S.name||"")}),text,row)); P.veil.onkeydown = e => { if(e.key==="Escape"){ e.stopPropagation(); ok(false); } if(e.key==="Tab"){ const l = [...row.children], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i+(e.shiftKey?-1:1)+l.length)%l.length].focus(); } }; row.firstChild.focus();
}); }
// One change of town at a time. f opens the other one, after the open one was let go
let moving_ = false;
async function instead(f){ if(moving_) return false; moving_ = true; try{ if(!await parting()) return false; await f(); return true; }finally{ moving_ = false; } }
