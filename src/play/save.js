// ───────── Keeping towns ─────────
// In a database of its own; nothing of the town that grows with the commits is touched. Every save is written beside the last ones and only then becomes the current one, so that a broken write costs nothing. Three are kept.
const DB = "gitcity-play"; let db = null, slot = null, dirtyAt = 0, savedTick = -1, saving = null, trouble_ = "";   // slot: {id,rev} of the open town
const openDb = () => db ||= new Promise((ok,fail) => { let q; try{ q = indexedDB.open(DB,1); }catch(e){ return fail(e); } q.onupgradeneeded = () => { q.result.createObjectStore("towns",{keyPath:"id"}); q.result.createObjectStore("data"); }; q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); db = null; }; ok(q.result); }; q.onerror = () => fail(q.error); q.onblocked = () => fail(Error("blocked")); }).catch(e => { db = null; throw e; });
const done = t => new Promise((ok,fail) => { t.oncomplete = () => ok(); t.onerror = () => fail(t.error); t.onabort = () => fail(t.error||Error("abort")); }), ask1 = q => new Promise((ok,fail) => { q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error); });
async function towns(){ const t = (await openDb()).transaction("towns"), l = await ask1(t.objectStore("towns").getAll()); return l.sort((a,b) => b.at-a.at); }
const cardOf = () => ({name:S.name,map:S.map,seed:S.seed,mode:S.mode,pop:D.sum.pop,tick:S.tick,at:Date.now(),v:VERSION});
// Write the open town. as: a new slot in any case. Answers "ok", or throws with .code "conflict" if another window has saved it since
async function store(as){
  const text = trial?trial.base:JSON.stringify(pack()), card = trial?{...trial.card,at:Date.now()}:cardOf(), D_ = await openDb(), t = D_.transaction(["towns","data"],"readwrite"), T_ = t.objectStore("towns"), A = t.objectStore("data"); let bad = null; const end = done(t);
  try{ const old = !as&&slot&&await ask1(T_.get(slot.id)); if(!as&&slot&&(!old||old.rev!==slot.rev)){ bad = old?"conflict":"gone"; t.abort(); } else { const id = old?old.id:`${Date.now().toString(36)}${floor(Math.random()*1e6).toString(36)}`, rev = (old?.rev||0)+1, gens = [...(old?.gens||[]),rev]; A.put(text,[id,rev]); while(gens.length>3) A.delete([id,gens.shift()]); T_.put({...card,id,rev,gens,size:text.length}); await end; slot = {id,rev}; savedTick = card.tick; dirtyAt = 0; return "ok"; } }catch(e){ if(!bad) throw e; }
  await end.catch(() => {}); throw Object.assign(Error(bad),{code:bad});
}
// Save now, or tell plainly that it did not work. One save at a time
async function save_(why){
  if(!S) return false; if(saving) return saving; saving = (async () => { try{ await store(why==="copy"); trouble_ = ""; if(why) toast(say("saved")); return true; }catch(e){ if(e.code&&why){ try{ if(e.code==="conflict") S.name = `${S.name} (2)`; await store(true); toast(e.code==="conflict"?say("savedCopy",{n:S.name}):say("saved")); trouble_ = ""; return true; }catch(x){ e = x; } } trouble_ = e.code||(/quota/i.test(e.name+e.message)?"full":"blocked"); if(why) toast(say("notSaved")+" "+say("s_"+trouble_)); return false; }finally{ saving = null; if(P) savedNote(); } })(); return saving;
}
// The newest copy that is whole
async function fetchTown(id){ const D_ = await openDb(), t = D_.transaction(["towns","data"]), card = await ask1(t.objectStore("towns").get(id)); if(!card) return no("gone"); let err = "damaged"; for(const rev of [...card.gens].reverse()){ const s = await ask1(D_.transaction("data").objectStore("data").get([id,rev])); if(!s) continue; let r; try{ r = verify(JSON.parse(s)); }catch(e){ continue; } if(r.ok) return {ok:true,d:r.d,card,older:rev!==card.rev}; err = r.err; } return no(err); }
async function removeTown(id){ const t = (await openDb()).transaction(["towns","data"],"readwrite"), c = await ask1(t.objectStore("towns").get(id)); t.objectStore("towns").delete(id); for(const r of c?.gens||[]) t.objectStore("data").delete([id,r]); t.objectStore("data").delete(["album",id]); await done(t); if(slot?.id===id) slot = null; }
async function renameTown(id,name){ const t = (await openDb()).transaction("towns","readwrite"), c = await ask1(t.objectStore("towns").get(id)); if(c){ c.name = name; t.objectStore("towns").put(c); } await done(t); }
// Files: only the town itself. No name, no address, nothing of the GitHub history
function exportTown(d,name){ const f = new Blob([JSON.stringify({app:"gitcity-town",v:VERSION,town:d})],{type:"application/json"}), a = el("a",{href:URL.createObjectURL(f),download:`${(name||"town").replace(/[^\p{L}\p{N} _.-]/gu,"").trim()||"town"}.gitcity.json`}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href),6e4); }
async function importTown(file){ if(file.size>LIMIT.bytes) return no("tooBig"); let j; try{ j = JSON.parse(await file.text()); }catch(e){ return no("notTown"); } if(j?.app!=="gitcity-town") return no("notTown"); return verify(j.town); }
// By itself every two minutes, at the end of a month, and when the page is left
function autosave(){ if(!slot||S.tick===savedTick&&!dirtyAt) return; if(performance.now()-lastAuto<120000&&!(S.tick%DAY<200&&performance.now()-lastAuto>30000)) return; lastAuto = performance.now(); save_(); }
let lastAuto = 0;
changed = () => { dirtyAt = 1; };
