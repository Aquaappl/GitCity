// A landmark replaces the houses on its ground. From then on nothing may count, outline or ruin them: what the page says has to be what stands in the town.
// Usage: node landmarks.mjs <repo folder> <three folder> [towns]
import {boot} from "./host.mjs"; import {join} from "node:path";
const [repo, three, ...only] = process.argv.slice(2), X = await boot({html: join(repo, "dist/index.html"), three, width: 1280}); let bad = 0, spans = 0, hidden = 0;
// The truth is taken from the drawing itself: a lot stands if buildLot puts anything there
X(`globalThis.POOLS = () => [W.boxes,W.cyls,W.posts,W.roofs,W.hips,W.squares,W.east,W.domes,W.vaults,...W.lofts,W.lotTrees];
  globalThis.drawn = (l,N) => { if(l.ev[1]>N) return false; const P = POOLS(), n = P.map(p => p.n), keep = [pop,built]; buildLot(l,N,width(),N); [pop,built] = keep; const d = P.some((p,i) => p.n>n[i]); P.forEach((p,i) => p.n = n[i]); return d; };
  globalThis.go = N => { extra = 0; ruinTo = 0; progress = {g:need(W.C)*((N+.5)/W.CAP)**1.25,debt:0,loss:0}; anim = null; if(target()!==N) throw new Error("step "+N+" gives "+target()); };
  globalThis.visit = (a,N) => { go(N); dropSince(); sinceVisit(a); const s = since, lots = new Set(W.events.slice(a,N).map(e => e[1]).filter(l => drawn(l,N))), marks = W.marks.filter(m => m.at>a&&m.at<=N), fresh = [...lots].filter(l => !l.park&&l.ev[1]>a).length, parks = [...lots].filter(l => l.park).length;
    if(!s) return lots.size||marks.length?"says nothing about "+lots.size+" lots and "+marks.length+" landmarks":""; const e = [];
    if(s.lots.some(l => !lots.has(l))) e.push("outlines a lot where nothing stands"); if(s.lots.length!==lots.size) e.push(s.lots.length+" lots instead of "+lots.size); if(s.fresh!==fresh) e.push("new "+s.fresh+" instead of "+fresh); if(s.parks!==parks) e.push("parks "+s.parks+" instead of "+parks); if(s.marks.length!==marks.length) e.push("landmarks"); if(!lots.size&&!marks.length) e.push("speaks of nothing"); return e.join(", "); };
  globalThis.count = N => { const l = W.lots.filter(l => drawn(l,N)); return [l.filter(l => !l.park).length,l.length]; }; 0`);
for(const k of only.length ? only : X("Object.keys(cityMeta)")){ X(`openCity(${JSON.stringify(k)},4242,0);0`);
  const r = JSON.parse(X(`(() => { const out = [], say = (w,e) => e&&out.push(w+": "+e), gone = W.lots.filter(l => l.until!==undefined&&l.until<=W.CAP); let spans = 0, hidden = 0;
    // One step at a time over every upgrade that nobody can see, and over every landmark that clears its ground
    for(const l of gone) for(const s of l.ev.slice(1)) if(s>=l.until){ hidden++; spans++; say("step "+(s-1)+" to "+s,visit(s-1,s)); }
    for(const u of new Set(gone.map(l => l.until))) for(const [a,N] of [[u-1,u],[max(1,u-40),min(W.CAP,u+40)],[u,min(W.CAP,u+25)],[max(1,u-30),u-1],[1,W.CAP]]) if(N>a){ spans++; say("visit "+a+" to "+N,visit(a,N)); }
    // The box, after growing there at once, after a replay, after a disaster and after the recovery
    const box = w => { const N = target(), [b] = count(N); paintTown(); if(built!==b) say(w+" at "+N,"buildings "+built+" instead of "+b); return [built,pop]; };
    for(const u of [...new Set(gone.map(l => l.until))].slice(0,4)){ const N = min(W.CAP,u+30); go(N); growTo(0,0); const a = box("at once"); go(N); growTo(0,3); for(let i=0;i<400&&anim;i++) step(.05); const b = [built,pop]; if(a+""!==b+"") say("replay at "+N,b+" instead of "+a); if(since) say("replay","still speaks of the last visit");
      const back = max(1,u-10); go(back); ruinTo = N; growTo(back,0); box("after a loss"); if(!gone.filter(l => l.until===u&&l.ev[1]<=back).every(l => drawn(l,back))) say("after a loss","the houses do not stand again");
      for(const [l] of wrecks) if(!W.events.slice(back,N).some(([,q,v]) => q===l&&!(l.ev[v]>=l.until))) say("after a loss","a ruin where nothing was lost"); go(N); growTo(back,0); const c = box("recovered"); if(a+""!==c+"") say("recovered at "+N,c+" instead of "+a); }
    dropSince(); return JSON.stringify({out,spans,hidden}); })()`)); spans += r.spans; hidden += r.hidden; bad += r.out.length;
  if(r.out.length) console.error(`${k}: ${r.out.length} problems, first: ${r.out.slice(0, 3).join(" | ")}`); }
console.log(`${spans} visits, ${hidden} of them over an upgrade behind a landmark, ${bad} problems`); process.exit(bad ? 1 : 0);
