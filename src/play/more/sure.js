// ───────── Asking before something goes that a town misses for long ─────────
// A road through a hospital, a works or a landmark is built at the second press only. The first one says what would go. hit: numbers of plots, see dry()
const prized = hit => (hit||[]).map(lot).filter(l => l?.b&&(l.use==="civic"||l.size==="M"||l.b.k in GEAR||care(l)));
// What was askedOf last. at: the plan as names and places. Yes is the same plan pressed again: the same buildings go, and nothing has moved further than a hand shakes. A double click is no answer, and neither is a press long after
const ASK = {slack:2.5,least:400,most:9000}; let askedOf = null;
const samePlan = (a,b) => a.length===b.length&&a.every((v,i) => typeof v==="number"?abs(v-b[i])<ASK.slack:v===b[i]);
function mayTear(hit,at,now){
  const k = prized(hit).map(l => l.id).sort((a,b) => a-b).join(); if(!k){ askedOf = null; return true; }
  if(askedOf&&askedOf.k===k&&samePlan(at,askedOf.at)&&now-askedOf.t<=ASK.most){ if(now-askedOf.t<ASK.least) return false; askedOf = null; return true; } askedOf = {k,at,t:now}; return false;
}
const askAnew = () => { askedOf = null; };
