// ───────── Keeping towns ─────────
// In a database of its own; nothing of the town that grows with the commits is touched. Every save is written beside the last ones and only then becomes the current one, so that a broken write costs nothing. Three are kept.
const DB = "gitcity-play"; let db = null, slot = null, dirtyAt = 0, savedTick = -1, trouble_ = "", era = 0, dropped = false, killed = false, copying = null, busy_ = 0;   // slot: {id,rev} of the open town, era: which open town this is, dropped: the player lets it go unsaved, killed: its slot was deleted while it was open
const openDb = () => db ||= new Promise((ok,fail) => { let q; try{ q = indexedDB.open(DB,1); }catch(e){ return fail(e); } q.onupgradeneeded = () => { q.result.createObjectStore("towns",{keyPath:"id"}); q.result.createObjectStore("data"); }; q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); db = null; }; ok(q.result); }; q.onerror = () => fail(q.error); q.onblocked = () => fail(Error("blocked")); }).catch(e => { db = null; throw e; });
const done = t => new Promise((ok,fail) => { t.oncomplete = () => ok(); t.onerror = () => fail(t.error); t.onabort = () => fail(t.error||Error("abort")); }), ask1 = q => new Promise((ok,fail) => { q.onsuccess = () => ok(q.result); q.onerror = () => fail(q.error); });
async function towns(){ const t = (await openDb()).transaction("towns"), l = await ask1(t.objectStore("towns").getAll()); return l.sort((a,b) => b.at-a.at); }
const cardOf = () => ({name:S.name,map:S.map,seed:S.seed,mode:S.mode,pop:D.sum.pop,tick:S.tick,at:Date.now(),v:VERSION});
// What is written is settled when saving is asked for: the town, its card, its place. Whatever happens to the open town while that is on its way belongs to the next save
const jobOf = as => { const text = trial?trial.base:JSON.stringify(pack()), card = trial?{...trial.card,at:Date.now()}:cardOf(); dirtyAt = 0; return {as,text,card,era,slot}; };
// A town that could not be opened again must not push out a copy that can
const sound = text => { let r; try{ r = verify(JSON.parse(text)); }catch(e){ return false; } return r.ok&&!r.lost.some(([k]) => LASTING.includes(k)); };
// Write one job. as: a new slot in any case. Answers its slot, or throws, with .code "conflict" if another window has saved the town since, "gone" if it was deleted, "unsound" if it could not be read again
async function store(j){
  if(!sound(j.text)) throw Object.assign(Error("unsound"),{code:"unsound"});
  const D_ = await openDb(), at = j.as?null:j.era===era?slot:j.slot, t = D_.transaction(["towns","data"],"readwrite"), T_ = t.objectStore("towns"), A = t.objectStore("data"); let bad = null; const end = done(t); end.catch(() => {});
  try{ const old = at&&await ask1(T_.get(at.id)); if(at&&(!old||old.rev!==at.rev)){ bad = old?"conflict":"gone"; t.abort(); } else { const id = at?at.id:`${Date.now().toString(36)}${floor(Math.random()*1e6).toString(36)}`, rev = (old?.rev||0)+1, gens = [...(old?.gens||[]),rev]; A.put(j.text,[id,rev]); while(gens.length>3) A.delete([id,gens.shift()]); T_.put({...j.card,id,rev,gens,size:j.text.length}); await end; const to = at||{id,rev}; to.rev = rev; if(j.era===era){ if(j.as||!slot) slot = to; if(slot===to){ savedTick = j.card.tick; asWritten(j.text); } dropped = killed = false; } return to; } }catch(e){ if(!bad) throw e; }
  await end.catch(() => {}); throw Object.assign(Error(bad),{code:bad});
}
// Save now, or tell plainly that it did not work. One after the other, each with the town as it was when it was asked for. why: "now" and "copy" speak, without it only the note does
let line_ = Promise.resolve();
function save_(why){
  if(!S) return Promise.resolve(false); if(why==="copy"&&copying) return copying; const j = jobOf(why==="copy"); busy_++;
  const r = line_ = line_.then(async () => { try{ await store(j); if(j.era===era) trouble_ = ""; if(why) toast(say("saved")); return true; }catch(e){
    const c = e.code; if(typeof c==="string"&&c==="conflict"&&why){ try{ j.as = true; j.card.name = nextName(j.card.name); const d = JSON.parse(j.text); d.name = j.card.name; j.text = JSON.stringify(d); await store(j); if(j.era===era){ S.name = j.card.name; trouble_ = ""; } toast(say("savedCopy",{n:j.card.name})); return true; }catch(x){ e = x; } }
    const k = typeof e.code==="string"?e.code:/quota/i.test(e.name+e.message)?"full":"blocked"; if(j.era===era){ trouble_ = k; dirtyAt = 1; } if(why) toast(say("notSaved")+" "+say("s_"+k)); return false; }finally{ busy_--; if(P) savedNote(); } });
  if(why==="copy"){ copying = r; r.finally(() => { copying = null; }); } return r;
}
const nextName = n => `${n.replace(/ \(\d+\)$/,"").slice(0,34)} (${+(/ \((\d+)\)$/.exec(n)?.[1]||1)+1})`;
// A last look before a town is given up. Every edit says changed(), but one that forgot to must not cost anything: the town itself is held against what was written last
const keyOf = text => { let a = 0x811c9dc5, b = 5381; for(let i=0;i<text.length;i++){ const c = text.charCodeAt(i); a = Math.imul(a^c,0x01000193); b = Math.imul(b,33)+c|0; } return text.length+"."+(a>>>0)+"."+(b>>>0); };
let written = {era:-1,key:""}; const asWritten = text => { written = {era,key:keyOf(text)}; };
const strayed = () => !!S&&!!slot&&written.era===era&&keyOf(packed())!==written.key;
const unsaved = () => !!S&&(!slot||!!dirtyAt||S.tick!==savedTick);
// The newest copy that is whole
async function fetchTown(id){ const D_ = await openDb(), t = D_.transaction(["towns","data"]), card = await ask1(t.objectStore("towns").get(id)); if(!card) return no("gone"); let err = "damaged"; for(const rev of [...card.gens].reverse()){ const s = await ask1(D_.transaction("data").objectStore("data").get([id,rev])); if(!s) continue; let r; try{ r = verify(JSON.parse(s)); }catch(e){ continue; } if(r.ok) return {ok:true,d:r.d,card,lost:r.lost,older:rev!==card.rev}; err = r.err; } return no(err); }
// The text as it lies there, for a town that cannot be opened any more: it is not thrown away
async function rawTown(id){ const D_ = await openDb(), card = await ask1(D_.transaction("towns").objectStore("towns").get(id)); for(const rev of [...(card?.gens||[])].reverse()){ const s = await ask1(D_.transaction("data").objectStore("data").get([id,rev])); if(s) return s; } return null; }
async function removeTown(id){ const t = (await openDb()).transaction(["towns","data"],"readwrite"), c = await ask1(t.objectStore("towns").get(id)); t.objectStore("towns").delete(id); for(const r of c?.gens||[]) t.objectStore("data").delete([id,r]); t.objectStore("data").delete(["album",id]); t.objectStore("data").delete(["past",id]); await done(t); if(slot?.id===id){ slot = null; dropped = killed = true; } }
async function renameTown(id,name){ const t = (await openDb()).transaction("towns","readwrite"), c = await ask1(t.objectStore("towns").get(id)); if(c){ c.name = name; t.objectStore("towns").put(c); } await done(t); }
// Files: only the town itself. No name, no address, nothing of the GitHub history
function exportTown(d,name){ const f = new Blob([typeof d==="string"?`{"app":"gitcity-town","v":${VERSION},"town":${d}}`:JSON.stringify({app:"gitcity-town",v:VERSION,town:d})],{type:"application/json"}), a = el("a",{href:URL.createObjectURL(f),download:`${(name||"town").replace(/[^\p{L}\p{N} _.-]/gu,"").trim()||"town"}.gitcity.json`}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href),6e4); }
async function importTown(file){ if(file.size>LIMIT.bytes) return no("tooBig"); let j; try{ j = JSON.parse(await file.text()); }catch(e){ return no("notTown"); } if(j?.app!=="gitcity-town") return no("notTown"); return verify(j.town); }
// By itself every two minutes, at the end of a month, and when the page is left
function autosave(){ if(!slot||busy_||!unsaved()) return; if(performance.now()-lastAuto<120000&&!(S.tick%DAY<200&&performance.now()-lastAuto>30000)) return; lastAuto = performance.now(); save_(); }
let lastAuto = 0;
changed = () => { dirtyAt = 1; dropped = false; };
