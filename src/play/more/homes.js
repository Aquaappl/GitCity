// ───────── Households: who lives in a home, what they earn, what it costs ─────────
// b.f = {k: children,y: pupils of the upper school and apprentices,a: between 20 and 65,s: older,e: [no trade,trade,degree] of those in a,c: savings a head in dollars,p: months in a row the rent was too much}. k+y+a+s is always b.r
// A month on the calendar is a month in the accounts. In the lives of people it is LIFE months, so that a childhood lasts three and a half years of play. Who moves in has every age, so nobody grows old all at the same time
// S.x.homes = {v,rent: rents of the whole town, 100 is normal,born,dead,grad: since the last line,hist}
const LIFE = 4, AGES = ["k","y","a","s"], YEARS = {k:14,y:6,a:45,s:17}, COMERS = [.19,.07,.67,.07], sumF = f => f.k+f.y+f.a+f.s;
const chance = v => floor(v)+(rand()<v%1?1:0);
// Groups follow the number of residents, which the older rules change: who is new, who has left
function groups(l){
  const b = l.b; if(!(b.r>0)){ delete b.f; return null; } let f = b.f; if(!f){ const edu = S.care.edu/100; f = b.f = {k:0,y:0,a:0,s:0,e:[0,0,0],c:rint(900+rand()*1600)}; } let n = b.r-sumF(f);
  while(n>0){ let q = rand(), i = 0; while(i<3&&q>=COMERS[i]) q -= COMERS[i++]; if(f.a===0&&i<2) i = 2; const g = AGES[i]; f[g]++; if(g==="a") f.e[rand()<.34?0:rand()<.74?1:2]++; n--; }
  while(n<0){ let q = rand()*sumF(f), g = AGES.find(k => (q -= f[k])<0)||"a"; if(!f[g]) g = AGES.find(k => f[k]); fate("gone",l,{g,n:1,of:f[g]}); f[g]--; if(g==="a") lessEdu(f); n++; } while(gone(l)>able(l)) quit(l,b.to.length-1,1); return f;
}
const lessEdu = f => { let q = rand()*sum(f.e,v => v), i = 0; while(i<2&&(q -= f.e[i])>=0) i++; if(!f.e[i]) i = f.e.findIndex(v => v); if(i>=0) f.e[i]--; };
ableOf = l => { const f = l.b.f, r = l.b.r; if(!f) return floor(r*.55); const n = sumF(f); return min(r,floor(f.a*(n?r/n:1)*.8+.35)); };
MOVES.push((l,q,k) => { const f = groups(l), g = groups(q)||(q.b.f = {k:0,y:0,a:0,s:0,e:[0,0,0],c:f.c}); for(let i=0;i<k;i++){ let t = rand()*sumF(f), w = AGES.find(x => (t -= f[x])<0)||"a"; if(!f[w]) w = AGES.find(x => f[x]); if(!w) return; fate("move",l,{g:w,n:1,of:f[w],q,why:(f.p||0)>=3?"rent":""}); f[w]--; g[w]++; if(w==="a"){ const at = f.e.findIndex(v => v); if(at>=0){ const was = [...f.e]; lessEdu(f); g.e[f.e.findIndex((v,j) => v!==was[j])]++; } } } });

// ── Rents: more where the place is worth more, for all more when hardly a flat is free. Dollars a month for each who lives there
const RENT = {low:18,rows:16,flats:14.5,towers:16.5,mixed:15,old:14};
const rentOf = l => RENT[l.use]*(.55+valueOf(l)/75)*its("homes").rent/100*(l.b.aid?.55:1)*gain("rent");
const PAY_ = {works:.96,depot:.92,shops:.8,mixed:.8,office:1.34,civic:1.12,mark:.85};
// Income and spending of a home for a month, in dollars
function purse(l){
  const n0 = l.b.r, f = l.b.f||{k:rint(n0*.19),y:rint(n0*.07),a:rint(n0*.64),s:rint(n0*.1),e:[0,1,0],c:0}, W_ = WAGE/100, o = {pay:0,pension:f.s*W_*.42,help:0,tax:0,rent:0,bills:0,food:0,ways:0,fun:0}; let skill = f.a?(f.e[1]*.5+f.e[2])/f.a:.4; for(const [w,n] of l.b.to){ const u = w?lot(w)?.use:"out"; o.pay += n*W_*(PAY_[u]||1)*(u==="office"?.72+.55*skill:.88+.26*skill); } const idle = max(0,able(l)-gone(l)); o.help = idle*W_*.3; o.tax = (o.pay+o.help*.5)*S.tax.home/100;
  o.rent = rentOf(l)*l.b.r; o.bills = l.b.r*(6.4+(l.use==="low"?1.4:0)); o.food = (f.a+f.s*.85+f.y+f.k*.6)*20; const go = l.b.o?.go??25; o.ways = gone(l)*(3+go*.17)*(ownsCar(l)?1.25:.8); o.in = o.pay+o.pension+o.help-o.tax; const must = o.rent+o.bills+o.food+o.ways; o.fun = max(0,o.in-must)*.62; o.left = o.in-must-o.fun; o.share = o.in>0?o.rent/o.in:1; o.head = o.left/max(1,l.b.r); return o;
}
// ── A month in the lives of a home
function homesMonth(){
  const X = its("homes"), H = lived(); let born = 0, dead = 0, grad = 0, heavy = 0, n = 0; if(free()) return; for(const l of H){
    const f = groups(l), b = l.b, m = LIFE/12, h = (b.w?.h??70), P_ = purse(l); f.c = clamp(rint(f.c+P_.head),-600,60000); if(P_.share>.42&&f.c<250) f.p = (f.p||0)+1; else delete f.p; n += b.r; if(P_.share>.4) heavy += b.r;
    let d = min(f.s,chance(f.s*m/YEARS.s*clamp(1.9-h/80,.7,1.9))); if(d) fate("dead",l,{g:"s",n:d,of:f.s}); f.s -= d; const old = min(f.a,chance(f.a*m/YEARS.a)); if(old) fate("old",l,{g:"a",n:old,of:f.a}); for(let i=0;i<old;i++) lessEdu(f); f.a -= old; f.s += old;
    const up_ = min(f.y,chance(f.y*m/YEARS.y)); for(let i=0;i<up_;i++){ const q = schoolingOf(l), e = rand()<q[1]?2:rand()<q[0]?1:0; fate("grown",l,{g:"y",n:1,of:f.y-i,e}); f.e[e]++; } f.y -= up_; f.a += up_; grad += up_; const y = min(f.k,chance(f.k*m/YEARS.k)); if(y) fate("school",l,{g:"k",n:y,of:f.k}); f.k -= y; f.y += y;
    let kids = chance(f.a*m*.034*clamp(.4+(b.w?whole(b.w):60)/100,.6,1.3)); kids = min(kids,max(0,room(l)-b.r+d)); f.k += kids; born += kids; dead += d; b.r += kids-d; if(!b.r) delete b.f; while(gone(l)>able(l)) quit(l,b.to.length-1,1); if(!b.f) continue;
    // Too much rent for too long: a cheaper home in the same town, if there is one
    if((f.p||0)>=3){ const q = cheaper(l); if(q){ const k = min(b.r,room(q)-q.b.r,1+floor(rand()*3)); shift_(l,q,k); its("well").moved += k; groups(l); groups(q); } else if((f.p||0)>=6&&rand()<.35){ const k = min(b.r,1+floor(rand()*2)); leave_(l,k); its("well").left += k; groups(l); X.priced = (X.priced||0)+k; } } }
  // Rents follow how many homes are free, slowly
  const all = D.sum.homes||1, free_ = (all-D.sum.pop)/all, want = clamp(100+(.055-free_)*(free_<.055?620:260),72,165); X.rent = rint((X.rent+(want-X.rent)*.12)*10)/10; X.hist.push({t:month(),born,dead,grad,heavy:n?rint(heavy/n*1000)/10:0,rent:X.rent,free:rint(free_*1000)/10}); if(X.hist.length>24) X.hist.shift(); X.born = born; X.dead = dead; count();
}
// Shares of those who leave school with a trade and with a degree. Services may know more: see SCHOOLING
const SCHOOLING = []; const schoolingOf = l => { let q = [l.b.sc?.72:.38,l.b.sc?.16:.05]; for(const f of SCHOOLING) q = f(l,q); return q; };
function cheaper(l){ const now = rentOf(l); let best = null, k = 0; const L = homeIds(), at = floor(rand()*L.length); for(let i=0;i<L.length&&k<30;i++){ const q = lot(L[(at+i)%L.length]); if(!q?.b||q===l||room(q)<=q.b.r||q.b.bad.road||shut(q)||!q.e) continue; k++; const r = rentOf(q); if(r<now*.84&&(!best||r<best.r)) best = {r,q}; } return best?.q; }
// ── How this meets the other rules
onGain("wages",() => { const X = S.x?.homes; return X?.wage?clamp(X.wage/100,.7,1.5):1; });
FEELS.push((l,add) => { if(free()||!l.b.f) return; const q = purse(l); add("m","rent",-15*ramp(q.share,.3,.6)+(q.share<.2?2:0),q.share*100,"%"); add("m","money",q.in<=0?-6:-8*ramp(-q.head,0,14)+4*ramp(q.head,4,22),q.head,"cash"); });
onGain("come",() => clamp(1.25-(S.x?.homes?.rent??100)/400,.75,1.1));
function homesSix(){ for(const l of S.lots.values()) if(l.b&&isHome(l)&&up(l)) groups(l); let p = 0, n = 0; for(const l of S.lots.values()) if(l.b?.f&&!free()){ const g = gone(l); if(!g) continue; p += purse(l).pay; n += g; } its("homes").wage = n?rint(p/n/(WAGE/100)*1000)/10:100; }
// What a flat costs less when the town helps comes out of its own purse
const socialCost = () => { let c = 0; for(const l of S.lots.values()) if(l.b?.aid&&l.b.r&&up(l)) c += rentOf(l)/.55*.45*l.b.r; return c; };
BOOKS.push("social"); BILLS.push(o => { const c = socialCost(); if(c) o.social = -rint(c*100); });
MINE_B.push("aid"); const setAid = (id,on_) => { const l = lot(id); if(!l?.b||!isHome(l)) return no("gone"); on_?l.b.aid = true:delete l.b.aid; return {ok:true}; };
// All homes together
function people(){ const o = {k:0,y:0,a:0,s:0,e:[0,0,0],in:0,rent:0,left:0,heavy:0,pop:0,n:0,idle:0,able:0}; for(const l of lived()){ const f = l.b.f; if(!f) continue; for(const g of AGES) o[g] += f[g]; f.e.forEach((v,i) => { o.e[i] += v; }); o.pop += l.b.r; o.n++; const h = able(l); o.able += h; o.idle += h-gone(l); if(!free()){ const q = purse(l); o.in += q.in; o.rent += q.rent; o.left += q.left; if(q.share>.4) o.heavy += l.b.r; } } return o; }
system({k:"homes",talk:["rent","money"],fresh:() => ({v:1,rent:100,wage:100,born:0,dead:0,hist:[]}),six:homesSix,month:homesMonth,
  sum(o){ if(free()) return; const p = people(); o.burden = p.in>0?rint(p.rent/p.in*1000)/10:0; },
  mend(d){ const X = d.x.homes, ok = (v,a,b) => typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b, int = v => Number.isSafeInteger(v)&&v>=0; for(const l of d.lots) if(l.b){ const f = l.b.f; if(f!==undefined&&!(f&&AGES.every(k => int(f[k]))&&Array.isArray(f.e)&&f.e.length===3&&f.e.every(int)&&sum(f.e,v => v)===f.a&&ok(f.c,-1e5,1e6)&&(f.p===undefined||int(f.p)))) delete l.b.f; if(l.b.aid!==undefined) l.b.aid===true||delete l.b.aid; }
    if(X===undefined) return; if(!X||!ok(X.rent,50,250)||!ok(X.wage,40,250)||!Array.isArray(X.hist)) return void delete d.x.homes; X.hist = X.hist.filter(h => h&&["t","born","dead","grad","heavy","rent","free"].every(k => ok(h[k],-1e6,1e9))).slice(-24); }});
