// ───────── People and houses somebody keeps an eye on ─────────
// The town counts people by home, age and trade. Somebody who is followed is one of those who are counted: when so many of a group move, find work or grow up, a throw of its own dice says whether it was them. It never changes the town: the dice of the rules are not touched
// S.x.lives = {v,next,folk: [{id,n: name,h: home,g: k child, y pupil, a adult, s older,e: 0 no trade, 1 trade, 2 degree,w: workplace, 0 outside the town, null none,go: minutes to work,told: minutes that were last told,end: how it ended or "",new: lines not seen yet,log: [[tick,what,number,number]]}],
//   homes: [{l: plot,k,v,r,shut,new,log}]}
const FOLK_MOST = 12, HOUSES_MOST = 24, LOG_ = 24, lives = () => its("lives");
const noteOn = (p,k,a = 0,b = 0) => { p.log.push([S.tick,k,rint(a),rint(b)]); if(p.log.length>LOG_) p.log.splice(1,1); p.new = min(99,(p.new||0)+1); D.livesNew = 1; };
// Out of work and back again within a day is no news
const lostOne = p => { const q = p.log.at(-1); if(q[1]==="job"&&q[2]===p.w&&S.tick-q[0]<DAY){ p.log.pop(); p.new = max(0,p.new-1); } else noteOn(p,"lost",p.w); p.w = null; delete p.go; }, foundOne = (p,w) => { const q = p.log.at(-1); p.w = w; if(q[1]==="lost"&&q[2]===w&&S.tick-q[0]<DAY){ p.log.pop(); p.new = max(0,p.new-1); } else { delete p.go; delete p.told; noteOn(p,"job",w); } };
const itIs = (p,n,of,salt) => n>=of||hash(p.id*131+floor(S.tick),salt)*of<n;
FATES.push((k,l,o) => { const X = S.x?.lives; if(!X?.folk.length) return; for(const p of X.folk){ if(p.end||p.h!==l.id) continue;
  if(k==="quit"){ if(p.w!==null&&p.w===o.w&&p.mv!==S.tick&&itIs(p,o.n,o.of,271))lostOne(p); continue; }
  if(k==="hire"){ if(p.g==="a"&&p.w===null&&itIs(p,o.n,o.of,272))foundOne(p,o.w); continue; }
  if(k==="torn"){ p.end = "torn"; noteOn(p,"torn"); continue; } if(p.g!==o.g||!itIs(p,o.n,o.of,273+"gone move dead old grown school".split(" ").indexOf(k))) continue;
  if(k==="gone"){ p.end = "gone"; noteOn(p,"gone"); } else if(k==="dead"){ p.end = "dead"; noteOn(p,"dead"); } else if(k==="old"){ p.g = "s"; if(p.w!==null) p.w = null; noteOn(p,"old"); } else if(k==="school"){ p.g = "y"; noteOn(p,"school"); } else if(k==="grown"){ p.g = "a"; p.e = o.e; p.w = null; noteOn(p,"grown",o.e); }
  else if(k==="move"){ p.h = o.q.id; p.mv = S.tick; p.keep = 0; noteOn(p,"move",l.id,o.why==="rent"?1:0); } } });
// Who has moved keeps the work if the home it was counted at took it along
FATES.push((k,l,o) => { if(k!=="carry") return; const X = S.x?.lives; if(X) for(const p of X.folk) if(!p.end&&p.mv===S.tick&&p.h===o.q.id&&p.w===o.w) p.keep = 1; });
function livesHour(){
  const X = S.x?.lives; if(!X) return; const need = new Map(); for(const p of X.folk){ if(p.end) continue; const l = lot(p.h); if(!l?.b?.r){ p.end = "gone"; noteOn(p,"gone"); continue; } if(p.mv!==undefined){ if(!p.keep&&p.w!==null) lostOne(p); delete p.mv; delete p.keep; } if(p.w!==null&&!l.b.to.some(t => t[0]===p.w)) lostOne(p);
    // There cannot be more of them than are counted there
    const key = p.h+p.g, f = l.b.f; if(f&&!free()){ const n = (need.get(key)||0)+1; need.set(key,n); if(n>f[p.g]){ p.end = "gone"; noteOn(p,"gone"); } } }
}
// The way to work, as long as it really took on the road
EVENTS.push((k,c) => { if(k!=="trip"||c?.k!=="work"||!S?.x?.lives?.folk.length) return; for(const p of S.x.lives.folk){ if(p.end||p.w===null||p.h!==c.from||p.w!==(c.to||0)||c.t===undefined) continue; const m = min(999,(S.tick-c.t)/12); p.go = rint(p.go===undefined?m:lerp(p.go,m,.3)); if(p.told===undefined) p.told = p.go; else if(abs(p.go-p.told)>max(9,p.told*.3)){ noteOn(p,"way",p.told,p.go); p.told = p.go; } } });
function livesDay(){ const X = S.x?.lives; if(!X) return; for(const q of X.homes){ const l = lot(q.l), b = l?.b; if(!b){ if(q.k){ noteOn(q,"torn"); q.k = ""; } continue; } if(!up(l)) continue; if(b.k!==q.k||b.v!==q.v){ noteOn(q,q.k?"rebuilt":"built",b.v,q.v); q.k = b.k; q.v = b.v; } const r = isHome(l)?b.r:b.n; if(abs(r-q.r)>=max(4,q.r*.35)){ noteOn(q,r>q.r?"fuller":"emptier",q.r,r); q.r = r; } const shut_ = b.void||shut(l)?1:0; if(shut_!==q.shut){ noteOn(q,shut_?"closed":"opened"); q.shut = shut_; } } }
EVENTS.push((k,c) => { const X = S?.x?.lives; if(!X?.homes.length||!c) return; if(k==="burnt"){ const q = X.homes.find(q => q.l===c.id); if(q) noteOn(q,"burnt"); } if(k==="came"&&["aid","fire","guard"].includes(c.k)){ const q = X.homes.find(q => q.l===c.lot); if(q) noteOn(q,c.k,(S.tick-c.t)/12); } });
// Somebody of an age group of a home, one who is not followed yet
// Favourites are no orders: nothing in the town changes, and taking a road back leaves them alone. They are still worth a save
const freeOf = (l,g) => (l.b?.f?.[g]||0)-(S.x?.lives?.folk||[]).filter(p => !p.end&&p.h===l.id&&p.g===g).length;
function followOne(id,g){
  const l = lot(id); if(!l?.b?.r||!isHome(l)||!AGES.includes(g)||freeOf(l,g)<1) return no("gone"); const X = lives(); if(X.folk.length>=FOLK_MOST) return no("favs"); const p = {id:++X.next,n:"",h:id,g,e:0,w:null,end:"",new:0,log:[]}, f = l.b.f; if(g==="a"||g==="s"){ let q = hash(p.id*17+id,281)*max(1,sum(f.e,v => v)); p.e = g==="s"?0:max(0,f.e.findIndex(v => (q -= v)<0)); }
  if(g==="a"){ const taken = X.folk.filter(o => !o.end&&o.h===id&&o.w!==null), idle = max(0,f.a-gone(l)); let q = hash(p.id*19+id,282)*(idle+gone(l)); if((q -= idle)>=0) for(const [w,n] of l.b.to) if((q -= n)<0){ if(taken.filter(o => o.w===w).length<n) p.w = w; break; } } X.folk.push(p); noteOn(p,"start"); p.new = 0; changed(); return {ok:true,id:p.id,cost:0};
}
const unfollow = id => { const X = lives(); X.folk = X.folk.filter(p => p.id!==id); changed(); return {ok:true}; };
const nameOne = (id,n) => { const p = lives().folk.find(p => p.id===id); if(!p) return no("gone"); p.n = String(n).trim().slice(0,30); changed(); return {ok:true}; };
function watchHouse(id,on_){ const X = lives(), l = lot(id); if(!on_){ X.homes = X.homes.filter(q => q.l!==id); changed(); return {ok:true}; } if(!l?.b) return no("gone"); if(X.homes.some(q => q.l===id)) return {ok:true}; if(X.homes.length>=HOUSES_MOST) return no("favs"); const q = {l:id,k:l.b.k,v:l.b.v,r:isHome(l)?l.b.r:l.b.n,shut:l.b.void||shut(l)?1:0,new:0,log:[]}; noteOn(q,"start"); q.new = 0; X.homes.push(q); changed(); return {ok:true}; }
system({k:"lives",fresh:() => ({v:1,next:0,folk:[],homes:[]}),hour:livesHour,day:livesDay,
  mend(d){ const X = d.x.lives, int = Number.isSafeInteger, ok = v => typeof v==="number"&&Number.isFinite(v)&&abs(v)<1e9, log = l => (Array.isArray(l)?l:[]).filter(q => Array.isArray(q)&&q.length===4&&ok(q[0])&&typeof q[1]==="string"&&/^[a-z]{3,8}$/.test(q[1])&&ok(q[2])&&ok(q[3])).slice(-LOG_), logs = l => { l = log(l); return l.length?l:[[d.tick,"start",0,0]]; }; if(X===undefined) return; if(!X||!Array.isArray(X.folk)||!Array.isArray(X.homes)||!int(X.next)) return void delete d.x.lives;
    X.folk = X.folk.filter(p => p&&int(p.id)&&p.id>0&&p.id<=X.next&&int(p.h)&&AGES.includes(p.g)&&[0,1,2].includes(p.e)&&(p.w===null||int(p.w))&&["","gone","dead","torn"].includes(p.end)).slice(0,FOLK_MOST).map(p => ({id:p.id,n:typeof p.n==="string"?p.n.slice(0,30):"",h:p.h,g:p.g,e:p.e,w:p.w,...(ok(p.go)&&{go:p.go}),...(ok(p.told)&&{told:p.told}),...(int(p.mv)&&{mv:p.mv,keep:p.keep?1:0}),end:p.end,new:int(p.new)&&p.new>=0?min(99,p.new):0,log:logs(p.log)}));
    X.homes = X.homes.filter(q => q&&int(q.l)&&typeof q.k==="string"&&ok(q.v)&&ok(q.r)).slice(0,HOUSES_MOST).map(q => ({l:q.l,k:q.k.slice(0,60),v:q.v,r:q.r,shut:q.shut?1:0,new:int(q.new)&&q.new>=0?min(99,q.new):0,log:logs(q.log)})); }});
// Whom somebody follows is no order: taking an order back in the same moment leaves it
UNDONE.push(was => { const A = was.x?.lives, B = S.x?.lives; if(!A) return; const X = lives(), join = (k,id) => { const old = new Map((B?.[k]||[]).map(q => [q[id],q])); X[k] = A[k].map(q => old.get(q[id])||q); }; X.next = A.next; join("folk","id"); join("homes","l"); });
