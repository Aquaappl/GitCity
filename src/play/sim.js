// ───────── People, work and money ─────────
// Money is kept in whole cents. A building b: {k: kind, v: level, from: tick work began, done: tick it is finished, r: residents, to: [[plot or 0 for outside, workers]], n: jobs taken here, bad: {trouble: since tick}}
const WAGE = 11800, PROFIT = 10200, TAX0 = {home:9,trade:9};             // cents a month, percent
const OUTSIDE = {jobs:60};                                             // work beyond the edge of the map
const up = l => l.b&&S.tick>=l.b.done, isHome = l => USES[l.use]?.of==="home";
const room = l => up(l)?roomFor(l.use,l.size,l.b.v):0, jobs = l => up(l)&&!l.b.void?HANDS_OF[l.b.k]??jobsIn(l.use,l.size,l.b.v):0;
// How many of a home are able to work and want to. Systems that know who lives there say it better (more/homes.js)
let ableOf = null; const able = l => ableOf?ableOf(l):floor(l.b.r*.55), gone = l => sum(l.b.to,t => t[1]);

const BOOKS = ["home","trade","build","roads","civic","power","water","sewage","waste","loan","interest","repay","gifts","fares","buses"];       // the headings of the accounts
const book = (k,c) => { if(free()) return; S.money += c; S.month[k] = (S.month[k]||0)+c; };
// Percent the town takes, by heading
const setTax = (k,v) => { if(!Object.hasOwn(TAX0,k)||!Number.isFinite(v)) return no("gone"); S.tax[k] = clamp(rint(v),0,20); return {ok:true}; };
const freshMonth = () => ({open:S.money});

// ── Roads as people use them: cost in ticks from a plot to every junction
const edgeTime = e => e.len/ROADS[e.k].v;
function reachFrom(l,back){                 // back: the way towards the plot
  const e = edge(l.e), O = new Map(); if(!e) return O; const f = l.s/e.len, t = edgeTime(e), H = new Heap(), push = (n,c,v) => { if(c>=(O.get(n)?.c??1e9)) return; O.set(n,{c,v}); H.push(c,n); };
  if(may(e,back?1:-1)) push(e.a,t*f,0); if(may(e,back?-1:1)) push(e.b,t*(1-f),0);
  while(H.n){ const c = H.top(), n = H.pop(); if(c>O.get(n).c) continue; for(const id of arms(n)){ const q = edge(id); if(!ROADS[q.k].lanes||!may(q,(q.a===n?1:-1)*(back?-1:1))) continue; push(other(q,n),c+edgeTime(q)+4,id); } }
  return O;
}
const may = (e,dir) => !ROADS[e.k].dir||dir===(e.flip?-1:1);           // one-way streets
const costTo = (O,l) => { const e = edge(l.e); if(!e) return 1e9; const f = l.s/e.len, t = edgeTime(e); return min(may(e,1)?(O.get(e.a)?.c??1e9)+t*f:1e9,may(e,-1)?(O.get(e.b)?.c??1e9)+t*(1-f):1e9); };

// ── Counting. Worked out again every hour and after every order
function count(){
  const T = {pop:0,homes:0,work:0,jobs:0,taken:0,shop:0,office:0,works:0,site:0,civic:0,mark:0,trade:0,empty:{home:0,shop:0,office:0,work:0},soon:{home:0,shop:0,office:0,work:0,civic:0,mark:0,green:0},out:0,built:0}; for(const l of S.lots.values()){ const of = USES[l.use]?.of; if(!l.b){ if(of&&l.e&&D.link.has(edge(l.e)?.a)) T.empty[of]++; continue; }
    if(!up(l)){ T.site++; if(of) T.soon[of] += of==="home"?roomFor(l.use,l.size,l.b.v):HANDS_OF[l.b.k]??jobsIn(l.use,l.size,l.b.v); continue; } T.built++; T.pop += l.b.r; T.homes += room(l); T.work += able(l); const j = jobs(l); T.jobs += j; T.taken += l.b.n; if(of!=="civic"&&of!=="mark"&&!shut(l)) T.trade += l.b.n; for(const [to,n] of l.b.to){ T.out += to?0:n; T.busy = (T.busy||0)+n; } if(j) T[of==="home"?"shop":of==="work"?"works":of] += j; }
  T.busy ||= 0; T.idle = T.work-T.busy; T.open = T.jobs-T.taken+max(0,outJobs()-T.out); D.sum = T; D.want = wants(T); return T;
}
// What the town asks for, in people or jobs, with the reasons
function wants(T){
  const part = l => ({n:rint(sum(l,x => x[1])),why:l.filter(x => abs(x[1])>=1).map(([k,v]) => [k,rint(v)])});
  const W = {home:part([["base",16],["waiting",S.waiting||0],["openJobs",T.open*1.7],["idle",-T.idle*1.7],["freeHomes",-(T.homes-T.pop)],["building",-T.soon.home]]),shop:part([["buyers",T.pop/8.5],["passing",3],["haveShops",-T.shop],["building",-T.soon.shop]]),work:part([["orders",14+T.work*.42],["haveWorks",-T.works],["building",-T.soon.work]]),office:part([["firms",max(0,T.pop-160)*(.09+S.care.edu*.0011)],["haveOffices",-T.office],["building",-T.soon.office]])}; for(const k in W) for(const f of WANTS) for(const [q,v] of f(k,T)) if(abs(v)>=1){ W[k].why.push([q,rint(v)]); W[k].n += rint(v); } return W;
}
const hourly = () => { if(D.isleAt!==D.ver){ D.isle = null; D.isleAt = D.ver; } D.link = linked(); if(!free()) supply(); count(); every_("count"); };

// ── Building sites
// A district may keep houses low and ask for a style. Rows look alike along a street, so that they become one
function start(l,v){ const lv = USES[l.use].lv, a = partOf(l.x,l.z), top = highest(a); if(top<lv[0]&&l.use!=="low") return false; v = clamp(min(v,top),lv[0],lv[1]); const row = l.use==="rows"&&l.e?floor((l.s||0)/26)*7+l.e*31+(l.q>0?3:0):0, dice = row?() => hash(row,251):rand; if(row) v = min(clamp(1+floor(hash(row,252)*2.2),1,3),top); let k = null; partStyle = a?.o?.kind||null; try{ for(;v>=1&&!(k = pickKind(l.use,l.size,v,dice()));v--); }finally{ partStyle = null; } if(!k) return false; l.b = {k,v,from:S.tick,done:S.tick+rint((l.size==="L"?5:3.2)*HOUR*(1+v*.35)),r:0,to:[],n:0,bad:{}}; fellPlot(l); touch("l",l.x,l.z,l.w); D.count++; return true; }
const stage = (l,t) => floor(clamp((t-l.b.from)/(l.b.done-l.b.from),0,.999)*5);   // of a building site
// Nobody starts to build where somebody is just taking a walk
const trodden = l => { for(const c of S.walks.values()) if(c.st&&!openLine(c.st[0],c.st[1],c.st[2],c.st[3],l)) return true; return false; }, openLine = (x,z,X,Z,l) => { const c = cos(l.rot), s = sin(l.rot), n = max(1,ceil(hypot(X-x,Z-z)/1.5)); for(let i=0;i<=n;i++){ const u = lerp(x,X,i/n)-l.x, v = lerp(z,Z,i/n)-l.z; if(abs(c*u-s*v)<l.w/2&&abs(s*u+c*v)<l.d/2) return false; } return true; };
function grow(){
  if(free()&&S.opts.grow===false) return;
  if(free()){ // Who builds for the pleasure of it does not wait for demand: what is zoned fills up within a day, street by street
    const list = [...S.lots.values()].filter(l => !l.b&&l.e&&USES[l.use]?.lv&&!USES[l.use].hand&&D.link.has(edge(l.e)?.a)); for(let i=0,n=min(list.length,3+floor(list.length/14));i<n;i++){ const l = list.splice(floor(rand()*list.length),1)[0], lv = USES[l.use].lv, c = 1-min(1,hypot(l.x-S.start[0],l.z-S.start[1])/150); if(!trodden(l)) start(l,partOf(l.x,l.z)?.rules.low?min(2,lv[0]):lv[0]+floor(rand()*(1.4+c*(lv[1]-lv[0])))); } return; }
  const T = D.sum, W_ = D.want; for(const of of ["home","shop","work","office"]){ let n = W_[of].n; if(n<(of==="home"?3:2)||!T.empty[of]) continue; const list = [...S.lots.values()].filter(l => !l.b&&l.e&&USES[l.use]?.of===of&&D.link.has(edge(l.e)?.a)); if(!list.length) continue;
    for(let i=0;i<1+floor(T.pop/500)&&n>2&&list.length;i++){ const l = list.splice(floor(rand()*list.length),1)[0], big = floor(sqrt_(T.pop/350)), lv = USES[l.use].lv; if(trodden(l)) continue; start(l,partOf(l.x,l.z)?.rules.low?min(2,lv[0]):lv[0]+floor(rand()*(1+min(big,lv[1]-lv[0])))); n -= isHome(l)?roomFor(l.use,l.size,l.b?.v||1):jobsIn(l.use,l.size,l.b?.v||1); } }
}
const sqrt_ = v => Math.sqrt(max(0,v));
// ── Moving in, and out where life has become impossible
function moving(){
  const T = D.sum; let n = min(T.homes*min(1,gain("fill"))-T.pop,max(0,(T.open-T.idle)*1.8+(S.waiting||0)*.3+(T.pop<20?14:0)))*.16*gain("come"); n = max(0,n); if(free()) n = max(n,(T.homes-T.pop)*.12); n = floor(n)+(rand()<n%1?1:0); if(n>0){ const list = [...S.lots.values()].filter(l => up(l)&&isHome(l)&&l.b.r<room(l)&&!l.b.bad.road&&!shut(l)); while(n>0&&list.length){ const l = list[floor(rand()*list.length)], k = min(n,room(l)-l.b.r,1+floor(rand()*4)); l.b.r += k; n -= k; if(l.b.r>=room(l)) list.splice(list.indexOf(l),1); } }
  for(const l of S.lots.values()) if(up(l)){ trouble(l,"road",!l.of&&(!l.e||!D.link.has(edge(l.e).a))); const b = l.b; if(b.r&&b.bad.road&&S.tick-b.bad.road>DAY*.75&&rand()<.2) leave_(l,1+floor(b.r*.2)); if(b.r&&able(l)-gone(l)>=able(l)*.7&&able(l)>0) trouble(l,"job",true); else trouble(l,"job",false); for(const [k,t] of [["water",.4],["power",.7],["sewage",1.3]]) if(b.r&&b.bad[k]&&S.tick-b.bad[k]>DAY*t&&rand()<.16) leave_(l,1+floor(b.r*.12)); if(b.bad.job&&S.tick-b.bad.job>DAY*1.5&&rand()<.08) leave_(l,1); if(jobs(l)) trouble(l,"staff",b.n<jobs(l)*.35); }
}
const trouble = (l,k,is) => { if(!is) delete l.b.bad[k]; else l.b.bad[k] ??= S.tick; };
function leave_(l,n){ const b = l.b; b.r = max(0,b.r-n); while(gone(l)>able(l)) quit(l,b.to.length-1,1); }
function quit(l,i,n){ const t = l.b.to[i], q = min(n,t[1]); if(FATES.length) fate("quit",l,{w:t[0],n:q,of:t[1]}); t[1] -= q; const w = t[0]&&lot(t[0]); if(w?.b) w.b.n -= q; if(!t[1]) l.b.to.splice(i,1); }
// Everybody leaves a building: its people, and those who work there
function empty(l){ if(l.b.r||l.b.n) fate("torn",l,{n:1,of:1}); while(l.b.to.length) quit(l,0,1e9); l.b.r = 0; if(l.b.n) for(const h of S.lots.values()) if(h.b) for(let i=h.b.to.length;i--;) if(h.b.to[i][0]===l.id) h.b.to.splice(i,1); l.b.n = 0; }
// ── Looking for work: a few homes at a time, one after the other. The way counts, and a little luck
// Homes that stand, worked out anew at every tick that asks: houses are finished between two hours, and a list from before would not know them
const homeIds = () => { const key = S.tick+"."+D.count+"."+S.lots.size; if(!D.homes||D.homesKey!==key){ D.homesKey = key; D.homes = [...S.lots.values()].filter(l => up(l)&&isHome(l)).map(l => l.id); } return D.homes; };
function hunt(k){
  const homes = homeIds(); if(!homes.length) return; for(let i=0;i<k;i++){ S.turn = (S.turn+1)%homes.length; const l = lot(homes[S.turn]); if(!l?.b) continue; const O = reachFrom(l); let out = false; for(const n of S.nodes.values()) if(n.ext&&O.has(n.id)) out = O.get(n.id).c;
    for(let j=l.b.to.length;j--;){ const w = l.b.to[j][0]; if(w?!lot(w)?.b||costTo(O,lot(w))>=1e9:!out) quit(l,j,1e9); }
    let idle = able(l)-gone(l); while(idle>0){ let best = null; for(const w of S.lots.values()) if(up(w)&&w.b.n<jobs(w)&&w!==l){ const c = costTo(O,w); if(c>=1e9) continue; const v = c+rand()*70; if(!best||v<best.v) best = {v,w}; } if(out!==false){ let n = 0; for(const h of S.lots.values()) if(h.b) for(const t of h.b.to) if(!t[0]) n += t[1]; if(n<outJobs()){ const v = min(out+90,byRail(l)); if(!best||v<best.v) best = {v,w:null}; } } if(!best) break; const to = best.w?best.w.id:0, n = min(idle,3,best.w?jobs(best.w)-best.w.b.n:3), t = l.b.to.find(t => t[0]===to); fate("hire",l,{w:to,n,of:idle}); t?t[1] += n:l.b.to.push([to,n]); if(best.w) best.w.b.n += n; idle -= n; } }
}
let tradeTax = null;                     // systems that know what firms earn say what the tax brings, in cents a month
// ── Money: every hour its share of the month
const keepUp = () => sum([...S.lots.values()],l => up(l)&&USES[l.use].hand&&l.use!=="old"&&!l.b.off?GEAR[l.b.k]?GEAR[l.b.k].price*.02:STATIONS[l.b.k]?STATIONS[l.b.k].price*.02:PRICE_[l.b.k]?PRICE_[l.b.k]*.045*gain("fund",CARE_OF[l.b.k]):CARE[l.b.k]?.price?CARE[l.b.k].price*.045*gain("fund",CARE[l.b.k].does):l.w*l.d*(l.use==="green"?.12*gain("fund","green"):l.use==="mark"?.5:.5+l.b.v*.35):0)+(S.things.size*.15+sum([...S.parts.values()],a => a.rules.green?areaOf(a.p)*.012:0)+sum([...S.areas.values()],a => areaOf(a.p)*.01))*gain("fund","green");   // dollars a month for what the town itself looks after
const upkeep = () => sum([...S.edges.values()],e => e.lock?0:ROADS[e.k].care*e.len);
// Running a town: the larger it is, the more it costs for each resident
const office_ = pop => pop*1.15*(max(pop,1)/1000)**.25;
const monthly = exact => { const T = D.sum; const o = {home:T.busy*WAGE*S.tax.home/100*(.72+S.worth/140)*gain("wages"),trade:tradeTax?tradeTax():T.trade*PROFIT*(.92+S.care.edu*.0025)*gain("profit")*S.tax.trade/100,roads:-upkeep()*100,buses:-sum([...S.lines.values()],lineCost),civic:-(keepUp()+office_(T.pop))*100,...(D.grid&&!free()?Object.fromEntries(GRID.map(k => [k,-D.grid[k].cost/(k==="power"&&!exact?DAYTIME[hourNow()]:1)])):{})}; for(const f of BILLS) f(o,exact); return o; };
function settle(){ const m = monthly(true); for(const k in m) book(k,rint(m[k]/24)); if(S.care.bill){ book("waste",-rint(S.care.bill*38)); S.care.bill = 0; } }
function closeMonth(){ S.books.push({t:month()-1,...S.month,close:S.money}); if(S.books.length>120) S.books.shift(); S.month = freshMonth(); }

function tick(){
  const t = ++S.tick; if(t%5===0) every_("beat"); if(t%30===0){ if(t%HOUR===0){ D.homes = D.shops = null; hourly(); careHour(); settle(); moving(); every_("hour"); if(t%(6*HOUR)===0){ environ(); every_("six"); goals(); } if(t%DAY===0){ payLoans(); renew(); S.waiting = floor((S.waiting||0)*.5); every_("month"); closeMonth(); } if(t%DAY===3*HOUR) newDay(); } else if(D.count!==D.counted){ hourly(); D.counted = D.count; } if(t%60===0) grow(); for(const l of S.lots.values()) if(l.b&&l.b.done>t-30){ if(l.b.done<=t){ touch("s",l.x,l.z,1); D.homes = null; D.count++; } else if(stage(l,t)!==stage(l,t-30)) touch("s",l.x,l.z,1); } } if(t%6===0) hunt(1); if(t%30===0){ callsDue(); careTick(); } trafficTick(); if(S.scene) sceneTick();
}
// Three in the morning: yesterday's traffic is kept, today's begins
function newDay(){ careDay(); busDay(); planDay(); every_("day"); for(const e of S.edges.values()) if(e.tr){ e.tr.m = e.tr.n; e.tr.n = [0,0]; e.tr.t = e.tr.t.map((v,i) => e.tr.m[i]?v:rint(lerp(v,e.len/topSpeed(e),.5)*10)/10); } }
