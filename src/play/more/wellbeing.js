// ───────── How people are ─────────
// Two states of mind and body for every home, 0 to 100: m (calm and safe) and h (health). A home on dear land can make ill, a plain one can be a good place. What a place is worth (environ.js) is not asked here.
// Saved at the home: b.w = {m,h,t: since when it is watched,low: months in a row that went badly}, b.o = what really happened to those who live there: go: minutes to work, buy and fun: share of the errands that worked, aid: [minutes until the ambulance came, tick]
// S.x.well = {v,eff: how well people work this month,next: the same for the next one,hist: one line a month,said: what the town talks about,left,moved,torn: people of this month}
// The weights are those of GitCity, tried out on towns from several seeds; they claim no source.
const HIST = 24, BAD_ = 30, START_W = {m:60,h:72};
const lasts = (l,k) => l.b.bad[k]===undefined?0:(S.tick-l.b.bad[k])/HOUR;           // hours on the clock of the town
const ramp = (v,a,b) => clamp((v-a)/(b-a),0,1);

// ── What can be reached, from the roads as they are. One table for all homes, not one search a home
// On foot: length of the way from the nearest of these places. Parks behind a motorway are far
function walkFar(list){ const O = new Map(), H = new Heap(), push = (n,c) => { if(c>=(O.get(n)??1e9)) return; O.set(n,c); H.push(c,n); }; for(const p of list){ const e = edge(p.e); if(!e) continue; push(e.a,p.s); push(e.b,e.len-p.s); } while(H.n){ const c = H.top(), n = H.pop(); if(c>O.get(n)) continue; for(const id of arms(n)){ const e = edge(id); if(e.lock||isRail(e)) continue; push(other(e,n),c+e.len); } } return O; }
const wayOf = (O,l) => { const e = edge(l.e); return e?min((O.get(e.a)??1e9)+l.s,(O.get(e.b)??1e9)+e.len-l.s):1e9; };
function around(){
  const key = [D.ver,D.count,S.areas.size,floor(S.tick/(HOUR*6))].join(); if(D.around?.key===key) return D.around; const L = [...S.lots.values()].filter(l => up(l)&&l.e&&!l.b.off), open_ = l => !shut(l), beds = sum(stations("aid"),l => CARE[l.b.k].beds), T = D.around = {key};
  T.green = walkFar([...spotsNow().values(),...L.filter(l => l.use==="green")]); T.out = walkFar(L.filter(l => l.use==="mark"||care(l)?.does==="culture"||["cinema","restaurant with a terrace","covered market hall"].includes(l.b.k)&&l.b.n>0));
  T.shop = timesFrom(L.filter(l => open_(l)&&l.b.n>0&&(USES[l.use].of==="shop"||l.use==="mixed"))); T.aid = timesFrom(stations("aid")); T.beds = D.sum.pop?clamp(1-beds/D.sum.pop,0,1):0; return T;
}
// ── Why somebody is as they are: a list of {of: m or h,k,v: points,see: what was measured,unit}. miss: nothing is known yet
function feel(l){
  if(!D.env) environ(true);
  const E = around(), b = l.b, o = b.o||{}, R = [], add = (of,k,v,see,unit="",miss) => R.push({of,k,v:rint(v*10)/10,see,unit,...(miss&&{miss:true})}), noise = noiseAt(l.x,l.z), air = airAt(l.x,l.z);
  // Things that fail count by how long they have failed, once for the mind and once for the body
  for(const [k,m0,m1,h0,h1] of [["power",4,22,0,3],["water",5,20,3,15],["sewage",2,9,4,21],["waste",2,9,1,10]]){ const t = lasts(l,k); if(!t) continue; const f = ramp(t,0,30); add("m",k,-m0-m1*f,t,"hours"); if(h1>4) add("h",k,-h0-h1*f,t,"hours"); }
  add("m","noise",-27*noise**1.15,noise*100,"%"); add("h","noise",-7*ramp(noise,.35,.9),noise*100,"%"); add("h","air",-52*ramp(air,.03,.75),air*100,"%");
  const g = wayOf(E.green,l), c = wayOf(E.out,l), near = 1-ramp(g,45,210), out = 1-ramp(c,70,320), fun = o.fun===undefined?near*.7+out*.3:(near*.7+out*.3)*.6+o.fun/100*.4; add("m","leisure",-7+20*fun,min(g,c)<1e8?min(g,c)*METRES_:-1,"way"); add("h","moving",-2+8*near,g<1e8?g*METRES_:-1,"way"); add("m","green",7*greenAt(l.x,l.z),greenAt(l.x,l.z)*100,"%");
  const s = E.shop(l), can = 1-ramp(s,260,1100), buy = o.buy===undefined?can:can*.4+o.buy/100*.6; add("m","shopping",-9+14*buy,s<1e8?s/12:-1,"minutes");
  const W_ = able(l), idle = W_?1-gone(l)/W_:0, since = lasts(l,"job"); if(W_) add("m","work",idle<.05?3:-15*idle*ramp(since,24,80),idle*100,"idle"); if(gone(l)) add("m","commute",o.go===undefined?0:-15*ramp(o.go,24,95),o.go??-1,"minutes",o.go===undefined);
  if(b.r>=6&&D.sum.pop>=60&&!free()) add("m","school",b.sc?3:-6,b.sc?1:0,"yes"); if(!free()) add("m","tax",(9-S.tax.home)*1.15,S.tax.home,"%");
  const a = E.aid(l); if(D.sum.pop>=120&&!free()){ add("h","doctor",a>=1e8?-11:11-19*ramp(a,70,460),a<1e8?a/12:-1,"minutes"); if(E.beds>.02&&stations("aid").length) add("h","beds",-12*E.beds,E.beds*100,"%"); } if(o.aid&&S.tick-o.aid[1]<DAY*3) add("h","rescue",3-15*ramp(o.aid[0],12,60),o.aid[0],"minutes");
  for(const f of FEELS) f(l,add,E); return R;
}
const METRES_ = 3, aimsAt = R => { let m = 64, h = 74; for(const q of R) q.of==="m"?m += q.v:h += q.v; return {m:clamp(m,0,100),h:clamp(h,0,100)}; };
// Both count the same. Somebody whose body or mind is in a very bad way is not well on the whole, however good the other is
const whole = w => clamp((w.m+w.h)/2-max(0,28-min(w.m,w.h))*.45,0,100);
const wOf = l => l.b.w||START_W, lived = () => [...S.lots.values()].filter(l => up(l)&&isHome(l)&&l.b.r>0);

// Four times a day every home moves a step towards what its place makes of it. Trouble is felt at once and forgotten slowly
function feelAll(){
  const X = its("well"), work = new Map(); for(const l of S.lots.values()) if(l.b?.w&&!(l.b.r>0)) delete l.b.w; for(const l of lived()){ const b = l.b, t = aimsAt(feel(l)), w = b.w; if(!w){ b.w = {m:rint((START_W.m*2+t.m)/3*10)/10,h:rint((START_W.h*3+t.h)/4*10)/10,t:S.tick}; } else { w.m = rint((w.m+(t.m-w.m)*(t.m<w.m?.24:.17))*10)/10; w.h = rint((w.h+(t.h-w.h)*(t.h<w.h?.13:.08))*10)/10; } const v = whole(b.w); for(const [id,n] of b.to) if(id){ const q = work.get(id)||[0,0]; q[0] += n*(v*.55+b.w.h*.45); q[1] += n; work.set(id,q); } }
  // How well a place works follows those who work there, within narrow limits, and only from the next month on
  let a = 0, n = 0; for(const [id,[v,k]] of work){ const w = lot(id); if(!w?.b) continue; w.b.e = rint(effort(v/k)*1000)/10; a += w.b.e*k; n += k; } X.next = n?rint(a/n*10)/10:100; D.mood = null; const m = mood(); X.all = m.pop<40?62:m.all; talk();
}
const effort = v => 1+clamp((v-62)*.0022,-.1,.05);
onGain("profit",() => (S.x?.well?.eff||100)/100);
onGain("ill",l => l.b.w?clamp(1+(72-l.b.w.h)/45,.55,2.3):1);
onGain("come",() => clamp(.45+(S.x?.well?.all??62)/110,.5,1.3));

// ── The town, or a part of it. Everything is weighed by the people who live there; nobody lives there: nothing is said
function mood(list){
  if(!list&&D.mood) return D.mood; const L = (list||lived()).filter(l => l.b.r), pop = sum(L,l => l.b.r), o = {pop,all:0,m:0,h:0,low:0,bad:0,ill:0,why:[]}; if(!pop){ if(!list) D.mood = o; return o; }
  const V = L.map(l => [whole(wOf(l)),l.b.r]).sort((a,b) => a[0]-b[0]), K = new Map(); for(const l of L){ const w = wOf(l); o.m += w.m*l.b.r; o.h += w.h*l.b.r; if(w.h<BAD_+10) o.ill += l.b.r; for(const q of feel(l)){ const k = q.of+q.k, t = K.get(k)||{of:q.of,k:q.k,v:0,n:0}; t.v += q.v*l.b.r; if(q.v<=-4) t.n += l.b.r; K.set(k,t); } }
  let k = pop*.1, s = 0; for(const [v,n] of V){ o.all += v*n; if(v<BAD_) o.bad += n; const q = min(k,n); s += v*q; k -= q; } for(const q of ["all","m","h"]) o[q] = rint(o[q]/pop*10)/10; o.low = rint(s/(pop*.1)*10)/10; o.why = [...K.values()].map(t => ({...t,v:rint(t.v/pop*10)/10})).filter(t => abs(t.v)>=.2||t.n).sort((a,b) => a.v-b.v); if(!list) D.mood = o; return o;
}
// ── Who cannot bear it looks for another home in the town first. Only then do people leave it
const steady = (l,k) => 1-ramp(abs(k-l.b.r),0,40);
function rehouse(l,n){          // to: a home with room that is clearly better and from where the work can still be reached
  const v = whole(l.b.w), jobs_ = l.b.to.filter(t => t[0]).map(t => lot(t[0])).filter(Boolean); let best = null, seen_ = 0; const L = D.homes ||= [...S.lots.values()].filter(q => up(q)&&isHome(q)).map(q => q.id), at = floor(rand()*L.length); for(let i=0;i<L.length&&seen_<24;i++){ const q = lot(L[(at+i)%L.length]); if(!q?.b||q===l||room(q)-q.b.r<1||q.b.bad.road||shut(q)||!q.e) continue; seen_++; const t = aimsAt(feel(q)), w = whole(q.b.w||t)*.5+whole(t)*.5; if(w<v+12) continue; const far = jobs_.length?min(...jobs_.map(j => hypot(j.x-q.x,j.z-q.z))):0, s = w-far*.06; if(!best||s>best.s) best = {s,q}; } if(!best) return 0; const q = best.q, k = min(n,room(q)-q.b.r); shift_(l,q,k); return k;
}
function shift_(l,q,k){ const O = reachFrom(q); let go = max(0,gone(l)-floor(able(l)*(l.b.r-k)/max(1,l.b.r))); for(const f of MOVES) f(l,q,k); l.b.r -= k; q.b.r += k; q.b.w ||= {...START_W,t:S.tick}; const free__ = () => able(q)-gone(q); for(let i=l.b.to.length;i--&&go>0;){ const t = l.b.to[i], w = t[0]&&lot(t[0]), can = min(go,t[1],free__()); if(can>0&&(!t[0]||w?.b&&costTo(O,w)<1e9)){ t[1] -= can; go -= can; const u = q.b.to.find(x => x[0]===t[0]); u?u[1] += can:q.b.to.push([t[0],can]); if(!t[1]) l.b.to.splice(i,1); } } while(gone(l)>able(l)) quit(l,l.b.to.length-1,1); }
function wellMonth(){
  const X = its("well"); if(!free()) for(const l of lived()){ const w = l.b.w; if(!w) continue; const v = whole(w); if(v<34) w.low = (w.low||0)+1; else delete w.low; if((w.low||0)<2) continue; const n = min(l.b.r,floor(l.b.r*(.05+(34-v)*.006)+rand())); if(!n) continue; const k = rehouse(l,n); X.moved += k; if(n>k){ leave_(l,n-k); X.left += n-k; } }
  D.mood = null; const m = mood(), was = X.hist.at(-1); X.hist.push({t:month(),pop:m.pop,all:m.all,m:m.m,h:m.h,low:m.low,bad:m.bad,left:X.left,moved:X.moved,torn:X.torn,come:max(0,D.sum.pop-(was?.now??D.sum.pop)+X.left),now:D.sum.pop,eff:X.next}); if(X.hist.length>HIST) X.hist.shift(); X.left = X.moved = X.torn = 0; X.eff = X.next; count();
}
// ── What the town talks about: one line a cause, from homes where it is so. It comes back only when something has changed
const TALK = ["power","water","sewage","waste","noise","air","leisure","shopping","work","commute","school","tax","doctor","beds","rescue"];
const topics = () => [...TALK,...SYS.flatMap(s => s.talk||[])];       // a system names further ones: talk: ["rent"]
function talk(){
  const X = its("well"), m = mood(); if(m.pop<30) return; const n_ = max(12,m.pop*.05); for(const k of topics()){ const t = m.why.filter(q => q.k===k).sort((a,b) => b.n-a.n)[0], n = t?.n||0, last_ = X.said.findLast(s => s.k===k); if(n>=n_&&(!last_||S.tick-last_.t>DAY*(last_.good?1:2)&&(last_.good||n>last_.n*1.5))){ const l = lived().filter(l => l.b.w).map(l => [min(...feel(l).filter(q => q.k===k).map(q => q.v),0)*l.b.r,l]).sort((a,b) => a[0]-b[0])[0]; if(l) X.said.push({k,t:S.tick,id:l[1].id,n}); } else if(last_&&!last_.good&&n<last_.n*.4&&S.tick-last_.t>HOUR*6) X.said.push({k,t:S.tick,id:last_.id,n:last_.n-n,good:1}); } if(X.said.length>40) X.said.splice(0,X.said.length-40);
}
// ── What happens to people on their ways is kept at their home
const keep_ = (l,k,v,f=.25) => { const o = l.b.o ||= {}; o[k] = o[k]===undefined?rint(v*10)/10:rint(lerp(o[k],v,f)*10)/10; }, homeOf = id => { const l = id>0&&lot(id); return l&&l.b?.r&&isHome(l)?l:null; };
EVENTS.push((k,c) => {
  if(k==="trip"){ const from = homeOf(c.from), to = homeOf(c.to); if(c.k==="work"&&from) keep_(from,"go",min(240,(S.tick-c.t)/12)); if(c.k==="shop"&&from) keep_(from,"buy",100); if(c.k==="park"&&from) keep_(from,"fun",100); if(c.k==="home"&&to&&c.t&&!c.st&&lot(c.from)?.b&&jobs(lot(c.from))&&USES[lot(c.from).use].of!=="shop") keep_(to,"go",min(240,(S.tick-c.t)/12),.12); }
  if(k==="none"){ const l = homeOf(c.from); if(l&&c.k==="shop") keep_(l,"buy",0); if(l&&c.k==="park") keep_(l,"fun",0); }
  if((k==="came"||k==="late")&&c.k==="aid"){ const l = homeOf(c.lot); if(l) (l.b.o ||= {}).aid = [rint((S.tick-c.t)/12),S.tick]; }
  if(k==="torn") its("well").torn += c;
});
system({k:"well",fresh:() => ({v:1,eff:100,next:100,all:62,hist:[],said:[],left:0,moved:0,torn:0}),six:feelAll,month:wellMonth,
  sum(o){ const m = mood(); o.well = m.all; o.health = m.h; o.lowest = m.low; o.illfew = m.bad; o.effort = its("well").next; const H = its("well").hist; o.leftAll = sum(H.slice(-12),x => x.left); },
  mend(d){ const X = d.x.well, ok = (v,a,b) => typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b, id = new Set(d.lots.map(l => l.id)); for(const l of d.lots) if(l.b){ const {w,o} = l.b; if(w!==undefined&&!(w&&ok(w.m,0,100)&&ok(w.h,0,100)&&ok(w.t,0,1e12)&&(w.low===undefined||ok(w.low,0,1e4)))) delete l.b.w; if(o!==undefined){ if(!o||typeof o!=="object") delete l.b.o; else { for(const [k,b] of [["go",240],["buy",100],["fun",100]]) if(o[k]!==undefined&&!ok(o[k],0,b)) delete o[k]; if(o.aid!==undefined&&!(Array.isArray(o.aid)&&ok(o.aid[0],0,1e5)&&ok(o.aid[1],0,1e12))) delete o.aid; } } if(l.b.e!==undefined&&!ok(l.b.e,50,150)) delete l.b.e; }
    if(X===undefined) return; if(!X||typeof X!=="object"||!ok(X.eff,50,150)||!ok(X.next,50,150)||!Array.isArray(X.hist)||!Array.isArray(X.said)) return void delete d.x.well; X.hist = X.hist.filter(h => h&&["t","pop","all","m","h","low","bad","left","moved","torn","come","now","eff"].every(k => ok(h[k],0,1e9))).slice(-HIST); X.said = X.said.filter(s => s&&topics().includes(s.k)&&ok(s.t,0,1e12)&&ok(s.n,0,1e9)&&id.has(s.id)).slice(-40); for(const k of ["left","moved","torn"]) if(!ok(X[k],0,1e9)) X[k] = 0; if(!ok(X.all,0,100)) X.all = 62; }});
