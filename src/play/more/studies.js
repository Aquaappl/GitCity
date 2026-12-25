// ───────── After the first school: upper school, trade school, university ─────────
// l.b.hs: the school the young of a home go to, l.b.un: the university. Both are given out once a day, the nearest first
// S.x.studies = {v,hist: one line a month}
Object.assign(CARE,{"Upper school":{does:"upper",places:130,price:9800},"Trade school":{does:"trade",places:110,price:8600},"University":{does:"uni",places:240,price:29500}});
Object.assign(PAID,{upper:"school",trade:"school",uni:"school"}); Object.assign(ANNEX,{"Workshop hall":{to:"trade",price:4400,w:10.6,d:7.2,places:80,most:2},"Lecture hall":{to:"uni",price:9200,w:12.6,d:9.2,places:150,most:3},"University library":{to:"uni",price:7400,w:10.8,d:8.8,gives:"books",most:1}}); for(const k of ["Workshop hall","Lecture hall","University library"]){ PRICE_[k] = ANNEX[k].price; CARE_OF[k] = ANNEX[k].to; }
const youngOf = l => l.b.f?l.b.f.y:rint(l.b.r*.07), FARTHEST = {upper:900,trade:900,uni:1500};
// How many of a home look for a place: most of the young after the first school; at the university those who may go on, and some adults who learn beside their work
const seeks = (l,k) => k==="uni"?(l.b.f?l.b.f.y*.35+(l.b.f.e[1]||0)*.05:l.b.r*.05):youngOf(l)*.95;
function studyDay(){
  const homes = lived(); for(const l of homes){ delete l.b.hs; delete l.b.un; } const O = new Map(), give = (k,put) => { const L = stations(k).map(l => ({l,left:capOf(l,"places")})), P = []; for(const s of L){ if(!O.has(s.l.id)) O.set(s.l.id,farFrom([{l:s.l}])); const o = O.get(s.l.id); for(const h of homes){ const e = edge(h.e); if(!e) continue; const d = min((o.get(e.a)??1e9)+h.s,(o.get(e.b)??1e9)+e.len-h.s); if(d<=FARTHEST[k]) P.push([d,h,s]); } } P.sort((a,b) => a[0]-b[0]||a[1].id-b[1].id||a[2].l.id-b[2].l.id); for(const [,h,s] of P){ const n = seeks(h,k); if(n<=0||s.left<n||!duty(s.l,h)) continue; if(put(h,s.l)) s.left -= n; } };
  // A home goes where it is nearest, to one kind or the other, so that the two kinds share the young
  give("upper",(h,s) => h.b.hs?false:!!(h.b.hs = s.id)); give("trade",(h,s) => h.b.hs?false:!!(h.b.hs = s.id)); give("uni",(h,s) => h.b.un?false:!!(h.b.un = s.id));
}
// Who goes where now, counted from the homes
function studyNow(){ const T = {young:0,upper:0,trade:0,want:0,uni:0}; for(const h of lived()){ const n = seeks(h,"upper"), u = seeks(h,"uni"), s = h.b.hs&&lot(h.b.hs); T.young += n; T.want += u; if(s?.b) T[care(s)?.does==="trade"?"trade":"upper"] += n; if(h.b.un) T.uni += u; } for(const k in T) T[k] = rint(T[k]); return T; }
// What becomes of those who leave school. Without an upper school in town they go somewhere else, with less luck
SCHOOLING.push((l,q) => { const s = l.b.hs&&lot(l.b.hs), u = l.b.un&&lot(l.b.un), good = gain("edu"); let [t,d] = q; if(s?.b) care(s)?.does==="trade"?(t = max(t,.9),d *= .8):(t = max(t,.8),d = max(d,.24)); if(u?.b) d = max(d,(s?.b?.44:.34)*(annexUp(u,"books")?1.15:1)); return [clamp(t*(.85+.15*good),0,.97),clamp(d*good,0,.7)]; });
// Offices live from people with a degree
onGain("skill",() => S.x?.studies?.skill??1);
function studySix(){ const p = people(); its("studies").skill = p.a?rint(clamp(.88+p.e[2]/p.a*.62,.88,1.22)*1000)/1000:1; }
TRIPS.push((l,add,some,day,PER) => { if(!l.b.r||!isHome(l)) return; for(const [k,id,h0,h1] of [[1,l.b.hs,6.9,14.4],[2,l.b.un,8.4,15.2]]){ const s = id&&lot(id); if(!s?.b) continue; const n = seeks(l,k===1?"upper":"uni"); for(let i=0,q=some(n/PER,l.id,120+k);i<q;i++){ const h = hash(l.id*11+i,122+k), m = max(1,min(PER,rint(n))); add(h0+1.6*h,l.id,id,m,"school"); add(h1+3*h,id,l.id,m,"home"); } } });
FEELS.push((l,add) => { if(free()||!l.b.r||D.sum.pop<500||!youngOf(l)) return; if(l.b.hs||l.b.un) add("m","future",1.6+(l.b.hs&&l.b.un?.8:0),0,"study"); else add("m","future",-1.6,1,"study"); });
system({k:"studies",talk:["future"],fresh:() => ({v:1,skill:1,hist:[]}),six:studySix,day:studyDay,
  month(){ const X = its("studies"), s = studyNow(), p = people(); X.hist.push({t:month(),deg:rint(p.e[2]/max(1,p.a)*1000)/10,trade:rint(p.e[1]/max(1,p.a)*1000)/10,...s}); if(X.hist.length>24) X.hist.shift(); },
  mend(d){ for(const l of d.lots) if(l.b) for(const k of ["hs","un"]) if(l.b[k]!==undefined&&!Number.isSafeInteger(l.b[k])) delete l.b[k]; const X = d.x.studies; if(X===undefined) return; if(!X||!Array.isArray(X.hist)||!(X.skill>.5&&X.skill<2)) return void delete d.x.studies; X.hist = X.hist.filter(h => h&&["t","deg","trade","young","upper","uni","want"].every(k => typeof h[k]==="number"&&Number.isFinite(h[k]))).slice(-24); }});
