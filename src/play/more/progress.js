// ───────── Growing: land, milestones, what a town chooses to be good at, buildings there is only one of ─────────
// S.x.growth = {v,tiles: numbers of the squares of land the town owns, or null for all of it,got: [[milestone,tick],…],points: not spent,skills: {name: 1 or 2},streak: {milestone: months in a row}}
const TILE = 96, TN = 5, tileOf = (x,z) => { const i = floor((x+SIZE)/TILE), j = floor((z+SIZE)/TILE); return i<0||j<0||i>=TN||j>=TN?-1:j*TN+i; }, growth = () => its("growth");
PERMIT.of = (x,z) => { const T_ = S?.x?.growth?.tiles; if(!T_) return true; if(D.tilesAt!==T_.length){ D.tilesAt = T_.length; D.tiles = new Set(T_); } return D.tiles.has(tileOf(clamp(x,-SIZE,SIZE-.01),clamp(z,-SIZE,SIZE-.01))); };
// A new town owns the squares around its first road and those along it to the edge
function firstTiles(){ const [x,z] = S.start, o = new Set(), i0 = floor((x+SIZE)/TILE), j0 = floor((z+SIZE)/TILE); for(let j=-1;j<2;j++) for(let i=-1;i<2;i++) if(i0+i>=0&&i0+i<TN&&j0+j>=0&&j0+j<TN) o.add((j0+j)*TN+i0+i); for(const e of S.edges.values()) for(const p of e.p) if(abs(p[0])<SIZE&&abs(p[1])<SIZE) o.add(tileOf(p[0],p[1])); return [...o].sort((a,b) => a-b); }
const landPrice = () => { const n = growth().tiles?.length||0; return rint(1800*1.34**max(0,n-9)/100)*100; };
const nextTo = (t,T_) => T_.some(q => abs(q%TN-t%TN)+abs(floor(q/TN)-floor(t/TN))===1);
function buyLand(t){ const X = growth(); if(!X.tiles) return no("allland"); if(!(t>=0&&t<TN*TN)||X.tiles.includes(t)) return no("ownland"); if(!nextTo(t,X.tiles)) return no("farland"); const cost = landPrice(); if(!canPay(cost)) return no("money",{cost}); pay(cost,"land"); X.tiles = [...X.tiles,t]; if(X.tiles.length===TN*TN) X.tiles = null; return {ok:true,cost}; }
const allLand = () => { growth().tiles = null; return {ok:true}; };
// What the land has: water, woods, rich ground, slopes, a way out by rail or road
function landHas(t){ const x0 = (t%TN)*TILE-SIZE, z0 = floor(t/TN)*TILE-SIZE, o = {water:0,woods:0,fertile:0,steep:0}; let n = 0; for(let i=0;i<8;i++) for(let j=0;j<8;j++){ const x = x0+(i+.5)*TILE/8, z = z0+(j+.5)*TILE/8; n++; if(isWet(x,z)) o.water++; else { o.woods += thick(x,z)>.35?1:0; o.fertile += fertile(x,z)>.55?1:0; if(hypot(height(x+3,z)-height(x-3,z),height(x,z+3)-height(x,z-3))/6>.09) o.steep++; } } for(const k in o) o[k] = rint(o[k]/n*100); return o; }
// ── Milestones: each is worth a point and money. n months in a row where the state must last
const shareFeet = () => { const j = S.move.last; return j&&j.made+j.foot>80?(j.foot+(j.bus||0))/(j.made+j.foot):0; };
// What the town has earned in the last month: not what was lent, given, or paid back for something bought earlier
const earned_ = () => { const b = S.books.at(-1); return b?rint((b.close-b.open-(b.loan||0)-(b.repay||0)-(b.gifts||0)-max(0,b.build||0)-max(0,b.land||0))/100):0; };
const MILES = {
  people1:[() => D.sum.pop,300,3000], people2:[() => D.sum.pop,1000,8000], people3:[() => D.sum.pop,3000,20000], people4:[() => D.sum.pop,8000,45000], people5:[() => D.sum.pop,20000,90000],
  purse1:[earned_,1500,2000,3], purse2:[earned_,8000,8000,3],
  health:[() => D.sum.pop>400&&S.x?.well?rint(mood().h):0,78,6000,3], happy:[() => D.sum.pop>400&&S.x?.well?rint(mood().m):0,72,6000,3], ways:[() => rint(shareFeet()*100),58,6000,2],
  learning:[() => D.sum.pop>400&&D.pupils?.want?rint(D.pupils.got/D.pupils.want*100):0,97,5000,3], green:[() => D.sum.pop>400&&D.env?rint(meanOf(l => l.b.r?greenAt(l.x,l.z):null)*100):0,46,5000,2], guests:[() => S.x?.guests?.was?.n||0,120,7000,2]
};
function mileState(k){ const [f,to,gift,n=1] = MILES[k], v = f()||0; return {v,to,gift,n,ok:v>=to,run:S.x?.growth?.streak?.[k]||0}; }
function milesMonth(){ const X = growth(); for(const k in MILES){ if(X.got.some(q => q[0]===k)) continue; const s = mileState(k); if(!s.ok){ delete X.streak[k]; continue; } X.streak[k] = (X.streak[k]||0)+1; if(X.streak[k]<s.n) continue; delete X.streak[k]; X.got.push([k,S.tick]); X.points++; if(!free()) book("gifts",s.gift*100); event("mile",k); } }
// ── What points are spent on. Two steps each; the second costs two. Nothing that a town needs to mend a trouble is kept behind them
const SKILLS = {timetable:"ways",bicycles:"ways",repair:"ways",school:"learn",research:"learn",nurses:"care",streetwork:"care",insulation:"nature",cleanriver:"nature",advice:"trade",fame:"trade",rents:"homes"};
const has_ = k => S.x?.growth?.skills[k]||0, rung_ = (k,a,b) => [1,a,b][has_(k)], skillCost = k => has_(k)+1;
function learn(k){ const X = growth(); if(!Object.hasOwn(SKILLS,k)||has_(k)>1) return no("gone"); if(!free()&&X.points<skillCost(k)) return no("points"); if(!free()) X.points -= skillCost(k); X.skills[k] = has_(k)+1; hourly(); return {ok:true,cost:0}; }
onGain("linecost",() => rung_("timetable",.88,.76)); onGain("ill",() => rung_("nurses",.88,.78)); onGain("edu",() => rung_("school",1.06,1.12)); onGain("skill",() => rung_("research",1.06,1.12)); onGain("need",k => k==="power"?rung_("insulation",.92,.84):1); onGain("profit",() => rung_("advice",1.05,1.1)); onGain("pull",() => rung_("fame",1.18,1.35)); onGain("crime",() => rung_("streetwork",.86,.72)); onGain("dirt",() => rung_("cleanriver",.72,.5)); onGain("ride",() => rung_("bicycles",1.35,1.7)); onGain("wear",() => rung_("repair",.82,.66)); onGain("rent",() => rung_("rents",.95,.9));
// ── There is only one of each, and only when the town has earned it
const ONLY = {
  "Town hall":{price:24000,need:() => [D.sum.pop,800],k:"people"}, "Central library":{price:21000,need:() => [rint(S.care.edu||0),55],k:"learn"}, "Botanic house":{price:19000,need:() => [D.env?rint(meanOf(l => l.b.r?greenAt(l.x,l.z):null)*100):0,40],k:"green"}, "Concert hall":{price:46000,need:() => [S.x?.guests?.was?.n||0,90],k:"guests"}, "Market hall":{price:17000,need:() => [firmsNow().filter(l => l.b.biz?.good>1).length,14],k:"firms"}
};
for(const k in ONLY){ CARE[k] = {does:"landmark",price:ONLY[k].price}; SITE[k] = (l,q,not) => whyNot(k,not); } Object.assign(SIGHT,{"Botanic house":{draw:28,price:0,fee:4},"Concert hall":{draw:46,price:0,fee:7},"Market hall":{draw:16,price:0,fee:0},"Town hall":{draw:10,price:0,fee:0},"Central library":{draw:12,price:0,fee:0}});
const theOne = k => [...S.lots.values()].find(l => l.b?.k===k), whyNot = (k,not) => theOne(k)&&theOne(k).id!==not?"onlyone":not||free()||((v,to) => v>=to)(...ONLY[k].need())?null:"notyet";
const upOne = k => { const l = theOne(k); return l&&up(l)&&!l.b.off&&!shut(l)?l:null; };
onGain("come",() => upOne("Town hall")?1.12:1); onGain("skill",() => upOne("Central library")?1.07:1); onGain("visit",l => { const m = upOne("Market hall"); return m&&hypot(m.x-l.x,m.z-l.z)<120?1.3:1; });
FEELS.push((l,add) => { if(!l.b.r) return; const b = upOne("Botanic house"), c = upOne("Concert hall"), t = upOne("Town hall"); let v = 0; if(b) v += 2.2*(1-ramp(hypot(b.x-l.x,b.z-l.z),60,220)); if(c) v += 1.6; if(t) v += .8; if(v>.3) add("m","proud",v,0,"yes"); });
WORTHS.push(l => { let v = 0; for(const k in ONLY){ const q = upOne(k); if(q) v += 7*(1-ramp(hypot(q.x-l.x,q.z-l.z),20,110)); } return v>1?["v_only",min(12,v)]:null; });
BOOKS.push("land");
system({k:"growth",own:["tiles","skills","+points"],talk:["proud"],fresh:() => ({v:1,tiles:null,got:[],points:0,skills:{},streak:{}}),month:milesMonth,
  mend(d){ const X = d.x.growth; if(X===undefined) return; const ok = v => typeof v==="number"&&Number.isFinite(v)&&v>=0; if(!X||X.tiles!==null&&!(Array.isArray(X.tiles)&&X.tiles.length&&X.tiles.every(t => Number.isInteger(t)&&t>=0&&t<TN*TN))||!Array.isArray(X.got)||!ok(X.points)||!X.skills||typeof X.skills!=="object"){ d.x.growth = {v:1,tiles:null,got:[],points:0,skills:{},streak:{}}; return; } if(X.tiles) X.tiles = [...new Set(X.tiles)]; X.got = X.got.filter(q => Array.isArray(q)&&Object.hasOwn(MILES,q[0])&&ok(q[1])); X.points = min(60,rint(X.points)); X.skills = Object.fromEntries(Object.entries(X.skills).filter(([k,v]) => Object.hasOwn(SKILLS,k)&&(v===1||v===2))); X.streak = X.streak&&typeof X.streak==="object"?Object.fromEntries(Object.entries(X.streak).filter(([k,v]) => Object.hasOwn(MILES,k)&&ok(v))):{}; }});
