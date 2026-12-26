// ───────── Crime and the police ─────────
// S.x.watch = {v,list: [tick,plot,x,z,what (0 burglary, 1 theft, 2 damage),state (0 open, 1 caught at once, 2 solved, 3 given up),work left] of the last months,seen: [x,z,tick] where patrols were,hist: one line a month}
// Want and empty houses make crime, a car that came by lately and thieves that were caught keep it down
CALLS.push("guard"); const BURGLARY = 0, THEFT = 1, DAMAGE = 2, GONE_COLD = DAY*3, FRESH = DAY*2.5, WATCHED = 14;   // WATCHED: how far a patrol is noticed, in cells
// How much trouble grows around a place, 0 to 1, and how well it is watched, 0 to 1. Worked out every six hours
function watchField(){
  const key = [floor(S.tick/(HOUR*6)),D.count].join(); if(D.watch?.key===key) return D.watch; const need = new Float32Array(EN*EN), eye = new Float32Array(EN*EN), T = D.sum, idle = T.pop?clamp((T.idle/T.pop-.03)*2.4,0,.5):0; for(const l of S.lots.values()){ if(!up(l)) continue; if(l.b.r&&isHome(l)){ const m = l.b.w?.m??55, poor = l.b.f&&l.b.f.c<=0&&!free()?.12:0; spread(need,l.x,l.z,(clamp((56-m)/40,0,.8)*.16+idle*.14+poor*.3)*min(1.6,l.b.r/10),6); } else if(l.b.void||shut(l)) spread(need,l.x,l.z,.2,5); }
  for(const s of stations("guard")) spread(eye,s.x,s.z,.5*min(1.2,doing("guard")),CARE[s.b.k].reach/ENV); for(const [x,z,t] of its("watch").seen){ const a = 1-(S.tick-t)/FRESH; if(a>0) spread(eye,x,z,.42*a,WATCHED); } return D.watch = {key,need,eye};
}
const needAt = l => min(1,readAt(watchField().need,l.x,l.z)), eyeAt = l => min(1,readAt(watchField().eye,l.x,l.z));
// The share of thieves that were found in the last months: whoever expects to be caught stays at home
const foundShare = () => { const H = its("watch").hist.slice(-6), n = sum(H,h => h.n); return n>3?sum(H,h => h.caught+h.solved)/n:.3; };
// How often something happens at a plot, a month
function riskOf(l){ if(!up(l)||!l.e||USES[l.use].of==="green"||l.of) return 0; const of = USES[l.use].of, bait = of==="shop"||l.use==="mixed"?.05*BIG[l.size]:of==="home"?.0032*Math.sqrt(l.b.r):of==="office"?.022*BIG[l.size]:of==="work"?.026*BIG[l.size]:.008; return gain("crime",l)*bait*(.35+1.9*needAt(l))*(1-.82*eyeAt(l))*(1.25-.75*foundShare())*(l.b.void?.4:1); }
function watchDay(){
  const X = its("watch"); X.seen = X.seen.filter(q => S.tick-q[2]<FRESH); X.list = X.list.filter(q => S.tick-q[0]<DAY*12).slice(-400); if(free()||S.opts.calm||D.sum.pop<260) return; const at = () => rint((rand()<.6?14+rand()*9.5:rand()*18)*HOUR); for(const l of S.lots.values()) if(rand()<riskOf(l)&&!S.calls.some(c => c.lot===l.id)) S.soon.push([S.tick+at(),"guard",l.id]);
  // Detectives work at the open cases, the oldest first
  let work = sum(stations("guard"),s => (.3+annexes(s.id).filter(q => up(q)&&ANNEX[q.b.k].gives==="solve").length*1.4)*doing("guard")); for(const q of X.list){ if(q[5]!==0) continue; if(S.tick-q[0]>GONE_COLD){ q[5] = 3; continue; } if(work<=0) continue; const w = min(work,q[6]); q[6] = r2(q[6]-w); work -= w; if(q[6]<=.01) q[5] = 2; }
}
const crimeOf = id => { const L = its("watch").list; for(let i=L.length;i--;) if(L[i][1]===id&&L[i][5]===0) return L[i]; return null; };
EVENTS.push((what,c) => {
  if(!S||free()||c?.k!=="guard") return; const X = its("watch"), l = lot(c.lot??c.to); if(!l) return;
  if(what==="call"){ const shop = USES[l.use].of==="shop"||l.use==="mixed", k = l.b.void?DAMAGE:rand()<.18?DAMAGE:shop||!isHome(l)?THEFT:BURGLARY; X.list.push([S.tick,l.id,r2(l.x),r2(l.z),k,0,r2(1+rand()*1.6)]); const z = l.b.biz; if(z&&k!==BURGLARY){ const n = rint((z.s[0]+z.s[1])*.12+4); const had = z.s[0]+z.s[1]; z.s = z.s.map(v => r2(max(0,v-n/2))); its("firms").flow.spilt += had-z.s[0]-z.s[1]; z.c -= 60+rint(rand()*160); } X.now.n++; }
  if(what==="came"){ const q = crimeOf(l.id), m = (S.tick-c.t)/12; if(q&&rand()<clamp(.92-m/70,.08,.85)){ q[5] = 1; q[6] = 0; X.now.caught++; } noteSeen(l); }
  if(what==="visit"&&c.patrol){ noteSeen(l); const s = lot(c.base), n = c.patrol<4&&s?.b&&nextPatrol(l,s); if(n) sendVan("guard",l.id,n.id,c.base,{patrol:c.patrol+1}); else sendVan("guard",l.id,s?.b?c.base:0,c.base,{home:1,patrol:9}); }
});
// A car on patrol that is nearer than the station turns round
ON_THE_WAY.guard = (q,l,s) => {
  const at = c => on(edge(abs(c.r[c.i])),c.r[c.i]>0?c.s:edge(abs(c.r[c.i])).len-c.s), S_ = s?.id&&lot(s.id), home = S_?hypot(S_.x-l.x,S_.z-l.z):1e9; let best = null; for(const c of S.cars.values()) if(c.k==="guard"&&c.patrol&&!c.call&&!c.go&&c.u<0&&(!lot(c.base)?.b||duty(lot(c.base),l))){ const p = at(c), d = hypot(p[0]-l.x,p[1]-l.z); if(d<home+15&&(!best||d<best.d)) best = {d,c}; } if(!best) return false;
  const c = best.c, here = abs(c.r[c.i])===l.e, r = routeFrom(endOf(c.r[c.i]),l,c.id+S.tick,abs(c.r[c.i]),false); if(here||!r?.length) return false; c.r = [c.r[c.i],...r]; c.i = 0; c.to = l.id; c.call = q.id; delete c.patrol; delete c.home; q.base = c.base; return true;
};
function noteSeen(l){ const L = its("watch").seen; L.push([r2(l.x),r2(l.z),S.tick]); if(L.length>60) L.shift(); }
// Where a patrol goes next: where most happens and nobody has been, not far from here
function nextPatrol(a,s){ let best = null; const L = [...S.lots.values()], n = L.length, from = floor(rand()*n); for(let i=0,k=0;i<n&&k<36;i++){ const l = L[(from+i*7)%n]; if(!up(l)||!l.e||l===a||USES[l.use].of==="green"||!duty(s,l)||!D.link.has(edge(l.e).a)) continue; k++; const d = hypot(l.x-a.x,l.z-a.z); if(d<25) continue; const v = (riskOf(l)+.0015)*(1.05-eyeAt(l))/(70+d); if(!best||v>best.v) best = {v,l}; } return best?.l; }
function watchHour(){ if(free()||D.sum.pop<150||S.tick%(2*HOUR)) return; const out = vansOut(); for(const s of stations("guard")){ const o = out.get("guard"+s.id)||0; if(o<max(1,capOf(s,"vans")-1)){ const l = nextPatrol(s,s); if(l) sendVan("guard",s.id,l.id,s.id,{patrol:1}); } } }
// How safe people feel: what happened near by in the last two months, and whether anybody was caught
function fearAt(l){ let v = 0; for(const [t,,x,z,k,s] of its("watch").list){ const a = 1-(S.tick-t)/(DAY*2.5), d = hypot(x-l.x,z-l.z); if(a>0&&d<120) v += a*(1-d/120)*(s===1?.25:s===2?.4:1)*(k===DAMAGE?.6:1); } return v; }
FEELS.push((l,add) => { if(free()||!l.b.r||D.sum.pop<260||!S.x?.watch) return; const f = fearAt(l), e = eyeAt(l); if(f>.08) add("m","safety",-min(10,f*4.2),rint(f*10)/10,"crimes"); else if(e>.3&&stations("guard").length) add("m","safety",2.2*min(1,e*1.4),0,"crimes"); });
const freshNow = () => ({n:0,caught:0});
system({k:"watch",talk:["safety"],fresh:() => ({v:1,list:[],seen:[],now:freshNow(),hist:[]}),day:watchDay,hour:watchHour,
  month(){ const X = its("watch"), from = S.tick-DAY; X.hist.push({t:month(),n:X.now.n,caught:X.now.caught,solved:X.list.filter(q => q[5]===2&&!q[7]).length,cold:X.list.filter(q => q[5]===3&&!q[7]).length}); for(const q of X.list) if(q[5]>1) q[7] = 1; if(X.hist.length>24) X.hist.shift(); X.now = freshNow(); },
  sum(o){ if(!free()&&S.x?.watch) o.crime = sum([...S.lots.values()],riskOf); },
  mend(d){ const X = d.x.watch; if(X===undefined) return; const ok = v => typeof v==="number"&&Number.isFinite(v), all = (o,K) => o&&K.every(k => ok(o[k])&&o[k]>=0); if(!X||!Array.isArray(X.list)||!Array.isArray(X.seen)||!Array.isArray(X.hist)||!all(X.now,["n","caught"])) return void delete d.x.watch; X.list = X.list.filter(q => Array.isArray(q)&&q.length>=7&&q.every(ok)&&[0,1,2].includes(q[4])&&[0,1,2,3].includes(q[5])).slice(-400); X.seen = X.seen.filter(q => Array.isArray(q)&&q.length===3&&q.every(ok)).slice(-60); X.hist = X.hist.filter(h => all(h,["t","n","caught","solved","cold"])).slice(-24); }});
