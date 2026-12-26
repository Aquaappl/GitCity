// ───────── Districts: more rules, a border that can be moved, whole blocks ─────────
// S.parts[id].rules: foot (people before cars), heritage (what stands is kept, looked after and shown), early (places close at ten), fare (half fares). S.parts[id].o: see PART_OPTS. The rule of a district goes before that of the town; a road belongs to the district its middle lies in
// S.x.quarters = {v,pal: colours of the town outside the districts}
RULES.push("foot","heritage","early","fare"); const OLD_HOUSE = DAY*18;
const partsCache = (k,f) => { const L = [...S.parts.values()], c = D[k]; if(c&&c.ver===D.ver&&c.count===D.count&&c.L.length===L.length&&c.L.every((a,i) => a===L[i])) return c.v; const v = f(L); D[k] = {ver:D.ver,count:D.count,L,v}; return v; };
const footRoads = () => partsCache("footSet",L => { const o = new Set(), P_ = L.filter(a => a.rules.foot); if(P_.length) for(const e of S.edges.values()){ if(!ROADS[e.k].lanes||e.lock) continue; const m = on(e,e.len/2); if(P_.some(a => within(m[0],m[1],a.p))) o.add(e.id); } return o; });
SLOWERS.push(M => { for(const id of footRoads()) slowBy(M,id,.5); });
onGain("hush",e => footRoads().has(e.id)?.6:1);
const ruleAt = (l,k) => S.parts.size?!!partOf(l.x,l.z)?.rules[k]:false;
onGain("visit",s => ruleAt(s,"foot")?1.14:1); onGain("eve",l => ruleAt(l,"foot")?1.2:1); onGain("fare",p => p&&p.x!==undefined&&ruleAt(p,"fare")?.5:1);
// What is old enough to be shown, in every heritage district
const oldHouses = () => partsCache("oldOnes",L => { const P_ = L.filter(a => a.rules.heritage); return P_.length?[...S.lots.values()].filter(l => l.b&&!l.of&&USES[l.use].lv&&P_.some(a => within(l.x,l.z,a.p))):[]; }).filter(l => up(l)&&S.tick-l.b.done>OLD_HOUSE);
SIGHTS_MORE.push(L => { let n = 0; for(const l of oldHouses()) if(openFor(l)&&n++<16) L.push({id:l.id,x:l.x,z:l.z,v:.9,k:"lot"}); });
WORTHS.push(l => { const a = S.parts.size&&partOf(l.x,l.z); if(!a) return null; const v = (a.rules.heritage?5:0)+(a.rules.foot?3:0); return v?["v_quarter",v]:null; });
BOOKS.push("quarters"); BILLS.push(o => { if(!S.parts.size) return; let c = 0; for(const l of S.lots.values()){ if(!up(l)||l.of) continue; const a = partOf(l.x,l.z); if(a) c += (a.rules.heritage?6:0)+(a.rules.foot?1.5:0); } if(c) o.quarters = -rint(c*100); });
// The buildings that are higher than a district allows. They stay until they are built anew
const tooHigh = a => { const v = highest(a); return v>9?0:[...S.lots.values()].filter(l => up(l)&&USES[l.use].lv&&l.b.v>v&&within(l.x,l.z,a.p)).length; };
// ── Moving the border. A border that crosses itself or shuts nothing in is refused
function movePart(id,p){ const a = S.parts.get(id); if(!a) return no("gone"); if(p.length>80) return no("many"); const r = planArea("lawn",p.map(q => q)); if(["crossed","few","small","edge"].includes(r.err)) return no(r.err); if(a.o?.pal) partLook(a); const n = {...a,p:p.map(q => q.map(r2))}; S.parts.set(id,n); D.quiet = D.slowed = null; if(n.o?.pal) partLook(n); return {ok:true}; }
const setTownLook = k => { its("quarters").pal = k&&PART_OPTS.pal.includes(k)?k:null; touch("s",0,0,SIZE*1.5); return {ok:true}; };
const palAt = l => (S.parts.size?partOf(l.x,l.z)?.o?.pal:null)||S.x?.quarters?.pal||null;
// ── The sides of the streets around one block: along the border of the ground on side q of road e, turning towards it at every junction
function blockSides(e0,q0){ const out = [], start_ = e0.id+":"+q0; let e = e0, q = q0, dir = q0, n = 0, area = 0; do{ out.push({e:e.id,q}); const P_ = dir>0?e.p:[...e.p].reverse(); for(let i=1;i<P_.length;i++) area += P_[i-1][0]*P_[i][1]-P_[i][0]*P_[i-1][1]; const at = dir>0?e.b:e.a, L = (arms(at)||[]).map(edge).filter(x => ROADS[x.k].lanes), back = leaves(e,at); let best = null; for(const x of L){ if(x===e&&L.length>1) continue; const v = leaves(x,at); let a = atan2(back[1],back[0])-atan2(v[1],v[0]); a = ((a%(2*PI))+2*PI)%(2*PI)||2*PI; if(!best||a<best.a) best = {a,x}; } if(!best) return null; const nx = best.x, d = nx===e?-dir:nx.a===at?1:-1; e = nx; dir = d; q = d; if(++n>60) return null; }while(e.id+":"+q!==start_); return area>0?out.filter(t => !edge(t.e).lock):null; }
AGAIN.parts = a => { if(a.o?.pal) partLook(a); }; AGAIN["x.quarters.pal"] = () => touch("s",0,0,SIZE*1.5);
system({k:"quarters",own:["pal"],fresh:() => ({v:1,pal:null}),mend(d){ const X = d.x.quarters; if(X===undefined) return; if(!X||typeof X!=="object") return void delete d.x.quarters; if(X.pal!==null&&!PART_OPTS.pal.includes(X.pal)) X.pal = null; }});
