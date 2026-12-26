// ───────── Building a town: rules and state ─────────
// The helpers of src/settings.js are in reach here
const {ceil} = Math;
// The files of src/play/ share one closure (see build.mjs). core, map, roads and the other files without THREE or $ hold the game itself:
// they know nothing of pictures, so that Node can play a town (tools/check/play.test.mjs) and the graphics level never changes a result.
const VERSION = 1;                        // of the saved data
const TPS = 16;                           // ticks a second at normal speed
const HOUR = 120, DAY = 24*HOUR;          // one tick is half a minute. The day on the screen stands for a whole month: the books are closed at midnight
const SIZE = 240;                         // building land reaches this far from the middle, in units of about three metres
const WATER = -1.1;                       // height of every water surface
const SPEEDS = [0,1,3,8];
const month = () => 3+floor(S.tick/DAY);   // counted from January of the first year: a town begins in April
const seasonDay = () => (15+month()*30.4)%365;

// hw: half the carriageway, lanes: in each direction, v: units a tick, r: tightest bend, cost and care a unit of length (building, a month)
const ROADS = {
  path:  {hw:.8, lanes:0,v:0,  r:1.5,cost:6, care:.06,side:.15,noise:0, kind:9,grade:.2},
  lane:  {hw:1.3,lanes:1,v:.27,r:3,  cost:9, care:.13,side:.55,noise:.5,kind:1,grade:.14},
  street:{hw:1.65,lanes:1,v:.4,r:4.5,cost:14,care:.2,side:.75,noise:1, kind:1,grade:.13},
  oneway:{hw:1.65,lanes:2,v:.45,r:4.5,cost:15,care:.22,side:.75,noise:1.1,kind:1,grade:.13,dir:1},
  rail:  {hw:1.75,lanes:0,v:0,  r:17, cost:30,care:.26,side:.3,noise:0, kind:4,grade:.045,rail:1},
  avenue:{hw:3.15,lanes:2,v:.55,r:9, cost:34,care:.5, side:.95,noise:2, kind:8,grade:.11,big:1}
};
// big: a main road, with lights at its junctions, zebra crossings and two rows of trees. More types stand in more/ways.js. Further marks: at: middle of each lane, rank: who gives way, bus: the lane at the kerb is for buses, bays: cars stand along both kerbs, trees: a row on both sides, median: trees in the middle
const isBig = k => !!ROADS[k].big;
const CLEAR = 2.7;                        // height between a road and the one it passes over

const rint = v => Math.round(v), sum = (l,f) => l.reduce((n,x) => n+f(x),0);
// Chance that is part of the game: its state is saved. Decoration uses hash() instead and changes nothing
const rand = () => { S.rng = S.rng+0x6D2B79F5|0; let t = Math.imul(S.rng^S.rng>>>15,1|S.rng); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };

let S = null;                             // the town: everything that is saved, nothing else
let D = null;                             // worked out from S when a town is opened: adjacency, curves, places
const newId = () => S.next++;

function newTown({map="river",seed=1,mode="city",name="",style="mix",side=1} = {}){
  S = {v:VERSION,map,seed:seed>>>0,mode,name,tick:9*HOUR,money:mode==="free"?0:START_MONEY*100,rng:(seed*2654435761)|0,next:1,nodes:new Map(),edges:new Map(),lots:new Map(),land:null,felled:new Set(),things:new Map(),areas:new Map(),opts:{},bat:0,calls:[],soon:[],care:freshCare(),air:[],worth:40,parts:new Map(),stops:new Map(),lines:new Map(),trains:new Map(),wait:[],loans:[],story:[],goals:[],tax:{...TAX0},turn:0,books:[],side,guide:0,x:{},cars:new Map(),walks:new Map(),plan:[],queue:[],move:{now:{made:0,done:0,lost:0,none:0,foot:0,time:[],stood:0,ran:0}},style}; S.month = freshMonth();
  D = null; derive(); firstRoad(); hourly(); return S;
}
const START_MONEY = 40000;

// Smallest first
class Heap{ constructor(){ this.a = []; } get n(){ return this.a.length; } top(){ return this.a[0][0]; }
  push(c,v){ const a = this.a; let i = a.length; a.push([c,v]); while(i){ const p = (i-1)>>1; if(a[p][0]<=a[i][0]) break; const x = a[p]; a[p] = a[i]; a[i] = x; i = p; } }
  pop(){ const a = this.a, o = a[0][1], x = a.pop(); if(a.length){ a[0] = x; let i = 0; for(;;){ const l = i*2+1, r = l+1; let m = i; if(l<a.length&&a[l][0]<a[m][0]) m = l; if(r<a.length&&a[r][0]<a[m][0]) m = r; if(m===i) break; const y = a[m]; a[m] = a[i]; a[i] = y; i = m; } } return o; } }

// Spatial index: cells hold ids, so that a change touches only its own cells
class Cells{ constructor(s){ this.s = s; this.m = new Map(); this.of = new Map(); }
  key(i,j){ return i*4099+j; }
  set(id,boxes){ this.delete(id); const own = new Set(); for(const [x0,z0,x1,z1] of boxes) for(let i=floor(x0/this.s);i<=floor(x1/this.s);i++) for(let j=floor(z0/this.s);j<=floor(z1/this.s);j++){ const k = this.key(i,j); if(own.has(k)) continue; own.add(k); let c = this.m.get(k); if(!c) this.m.set(k,c = new Set()); c.add(id); } this.of.set(id,own); }
  delete(id){ for(const k of this.of.get(id)||[]){ const c = this.m.get(k); c.delete(id); if(!c.size) this.m.delete(k); } this.of.delete(id); }
  near(x,z,r){ const o = new Set(); for(let i=floor((x-r)/this.s);i<=floor((x+r)/this.s);i++) for(let j=floor((z-r)/this.s);j<=floor((z+r)/this.s);j++) for(const id of this.m.get(this.key(i,j))||[]) o.add(id); return o; }
}

function derive(same){
  D = {roads:new Cells(16),lots:new Cells(12),things:new Cells(8),count:0,arms:new Map(),joints:new Map(),ver:1,dirty:new Set(),wild:{}}; makeLand();
  for(const n of S.nodes.values()) D.arms.set(n.id,[]);
  for(const e of S.edges.values()) shape(e); for(const l of S.lots.values()) enter(l); for(const t of S.things.values()) enterThing(t); if(same&&S.last) asLast(); else hourly(); delete S.last; startTraffic(same);
}
// A town that is opened goes on with the count it had when it was saved. Counting anew between two hours would let it take another way than the town that was never closed
function asLast(){ const L = S.last; D.link = linked(); D.isle = null; if(!free()) supply(true); D.sum = L.sum; D.want = L.want; D.counted = L.due?-1:D.count; }
// Places whose picture has to be drawn again: "r" roads, "g" ground, "l" plots with their ground, "s" only the buildings, each by the middle of the change
const touch = (what,x,z,r=8) => D.dirty.add([what,x,z,r]);

// Every command answers {ok:true,...} or {ok:false,err}, and changes nothing if it is not ok
const no = (err,more) => ({ok:false,err,...more});
const free = () => S.mode==="free";
const canPay = c => free()||S.money>=c*100;           // c in dollars, S.money in cents
const pay = (c,k) => book(k,-c*100);

// ── A plain copy of the town, for saving and for undo
const packed = () => JSON.stringify({...S,nodes:[...S.nodes.values()],edges:[...S.edges.values()].map(pickEdge),lots:[...S.lots.values()],cars:[...S.cars.values()],walks:[...S.walks.values()],land:landPairs(S.land),felled:[...S.felled],things:[...S.things.values()],areas:[...S.areas.values()],parts:[...S.parts.values()],stops:[...S.stops.values()],lines:[...S.lines.values()],trains:[...S.trains.values()],...(D?.sum&&{last:{sum:D.sum,want:D.want,due:D.count!==D.counted}})}), pack = () => JSON.parse(packed());
function unpack(d){ S = {...d,nodes:new Map(d.nodes.map(n => [n.id,n])),edges:new Map(d.edges.map(e => [e.id,e])),lots:new Map(d.lots.map(l => [l.id,l])),cars:new Map(d.cars.map(c => [c.id,c])),walks:new Map(d.walks.map(c => [c.id,c])),land:landFrom(d.land),felled:new Set(d.felled),things:new Map(d.things.map(t => [t.id,t])),areas:new Map(d.areas.map(a => [a.id,a])),parts:new Map(d.parts.map(a => [a.id,a])),stops:new Map(d.stops.map(a => [a.id,a])),lines:new Map(d.lines.map(a => [a.id,a])),trains:new Map((d.trains||[]).map(a => [a.id,a]))}; derive(true); if(S.care?.pup?.length===2) D.pupils = {want:S.care.pup[0],got:S.care.pup[1]}; }
// ── Orders of the player can be taken back one by one. While the clock stands still the town of the same moment comes back. After that only what the order changed is put back, and only that part of a thing: roads, plots, plants, ground, and what the player has set. Those who moved in since then leave again, what the town did by itself in the meantime stays
let past = [], changed = () => {};
const KEEP = ["nodes","edges","lots","things","areas","parts","stops","lines"], bare = {nodes:n => ({id:n.id,x:n.x,z:n.z,y:n.y,...pickNode(n),...pickCtl(n)}),edges:e => { const o = pickEdge(e); delete o.tr; delete o.wr; return o; },lots:l => ({...l,b:l.b&&{k:l.b.k,era:l.b.era,v:l.b.v,...ownB(l.b)}}),things:t => t,areas:a => a,parts:a => a,stops:a => a,lines:({day,was,sent,...a}) => a};
const pickNode = ({ext,lock,rule}) => ({...(ext&&{ext}),...(lock&&{lock}),...(rule&&{rule})});
// What the player sets besides the things in KEEP, or an order pays with. MINE: places in S, "tax" or "x.services.fund"; an object is watched key by key. With a + in front it is a sum: what has come in or gone out since then stays. MINE_B: the same for a building, in l.b. SOFT: what an order can change on a plot without touching the building there
// An order that changes anything else has to answer final:true: it can be taken back in its own moment only. One that forgets both is treated like that, see order()
const MINE = ["tax","+waiting"], MINE_B = [], SOFT = new Set(["pin","look","name"]);
const ownB = b => { const o = {}; for(const k of MINE_B) if(b[k]!==undefined) o[k] = b[k]; return o; };
const wayTo = path => { const [p,k] = (path[0]==="+"?path.slice(1):path).split("\n"); return k===undefined?p.split("."):[...p.split("."),k]; }, ownAt = path => { const w = wayTo(path); return w[0]==="x"&&!S.x?.[w[1]]?w.slice(2).reduce((o,k) => o?.[k],blank(w[1])):w.reduce((o,k) => o?.[k],S); };
let blank = () => undefined;              // the state of a system that is not there yet, see systems.js
const ownNow = () => { const o = new Map(); for(const p of MINE){ const v = ownAt(p); if(v&&typeof v==="object"&&!Array.isArray(v)) for(const k in v) o.set(p+"\n"+k,JSON.stringify(v[k])); else if(v!==undefined) o.set(p,JSON.stringify(v)); } return o; };
function putOwn([p,old,now]){ const w = wayTo(p), k = w.pop(), o = w.reduce((q,j) => q?.[j],S); if(!o) return; if(p[0]==="+"){ o[k] = max(0,(o[k]||0)+JSON.parse(old||"0")-JSON.parse(now||"0")); if(!o[k]&&old===undefined) delete o[k]; } else if(old===undefined) delete o[k]; else o[k] = JSON.parse(old); }
// The keys in which two plain things differ
const unlike = (a,b) => [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k => JSON.stringify(a[k])!==JSON.stringify(b[k]));
// All or nothing: an order that fails half way leaves the town as it was, down to the numbers of its things and the state of chance
function rolledBack(before,r){ if(JSON.stringify(pack())===before) return r; const seen_ = [...D.dirty]; unpack(JSON.parse(before)); for(const t of seen_) D.dirty.add(t); return r; }
// What an order would do, to the cent, without doing it
// hit: the plots whose building would be gone afterwards, over everything the order does, each once
function dry(f){
  const before = JSON.stringify(pack()), had = [...S.lots.values()].filter(l => l.b).map(l => [l.id,l.b.k,l.b.r]), r = f(); if(r.ok){ const gone = had.filter(([id,k]) => S.lots.get(id)?.b?.k!==k); r.hit = gone.map(q => q[0]); r.homes = gone.length; r.people = sum(gone,q => q[2]); } rolledBack(before,r); return r;
}
// No order may make a town that could not be opened again
const overfull = was => { for(const k in ROOM) if(S[k]?.size>max(ROOM[k],was[k]||0)) return no("room",{n:ROOM[k]}); return null; };
// as: a name for orders that follow each other while one thing is being set, like the steps of a slider. They are one step for undo
function order(f,as){
  const before = packed(), tick_ = S.tick, light = Object.fromEntries(KEEP.map(k => [k,new Map([...S[k]||[]].map(([id,o]) => [id,JSON.stringify(bare[k](o))]))])), felled = S.felled.size, land = S.land&&S.land.slice(), money = S.money, month_ = {...S.month}, own = ownNow(); let r = f(); if(r.ok) r = overfull({...Object.fromEntries(KEEP.map(k => [k,light[k].size])),felled})||r; if(!r.ok) return rolledBack(before,r); changed(); if(as&&past.at(-1)?.as===as) return r;
  const step = {tick:tick_,s:before,cost:money-S.money,made:{},was:{},keys:{},...(as&&{as})}; let old = null; const full = k => { old ||= JSON.parse(before); return new Map((old[k]||[]).map(o => [o.id,o])); };
  for(const k of KEEP){ const now = S[k]||new Map(), made = [...now.keys()].filter(id => !light[k].has(id)), was = [...light[k]].filter(([id,s]) => !now.has(id)||JSON.stringify(bare[k](now.get(id)))!==s).map(([id]) => id); if(made.length) step.made[k] = made; if(was.length){ const m = full(k); step.was[k] = was.map(id => m.get(id)); step.keys[k] = new Map(was.filter(id => now.has(id)).map(id => { const a = JSON.parse(light[k].get(id)), b = bare[k](now.get(id)), d = unlike(a,b); return [id,k==="lots"&&a.b&&b.b?[...d.filter(q => q!=="b"),...unlike(a.b,b.b).map(q => "b."+q)]:d]; })); } }
  if(S.felled.size!==felled){ const o = new Set(JSON.parse(before).felled); step.felled = [...S.felled].filter(i => !o.has(i)); } if(S.land){ const c = []; for(let i=0;i<S.land.length;i++) if(S.land[i]!==(land?land[i]:0)) c.push(i,land?land[i]:0); if(c.length) step.land = c; }
  { const now = ownNow(), l = [...new Set([...own.keys(),...now.keys()])].filter(p => own.get(p)!==now.get(p)).map(p => [p,own.get(p),now.get(p)]); if(l.length) step.own = l; }
  // What was booked, by heading: it goes back to the same ones
  step.book = Object.keys(S.month).filter(k => k!=="open"&&S.month[k]!==(month_[k]||0)).map(k => [k,S.month[k]-(month_[k]||0)]);
  // Nothing that can be put back piece by piece, and yet the town is another one: only its own moment can bring it back
  const known = Object.keys(step.made).length||Object.keys(step.was).length||step.felled||step.land||step.own; if(!known&&packed()===before) return r; if(r.final||!known) step.final = true;
  for(const p of past) if(p.tick!==S.tick) delete p.s; past.push(step); if(past.length>40) past.shift(); return r;
}
// What a step changed has to be drawn again. AGAIN: the same for what systems know better, by the place in KEEP or in MINE
const AGAIN = {};
const touchAll = (k,o) => { AGAIN[k]?.(o); if(k==="edges"){ const a = S.nodes.get(o.a), b = S.nodes.get(o.b), l = o.p?[o.p[o.p.length>>1],o.len/2+12]:a&&b?[[(a.x+b.x)/2,(a.z+b.z)/2],hypot(a.x-b.x,a.z-b.z)/2+14]:null; if(l) touch("r",l[0][0],l[0][1],l[1]); } else if(k==="lots") touch("l",o.x,o.z,max(o.w,o.d)+4); else if(k==="things"||k==="stops") touch("w",o.x,o.z,2); else if(k==="areas") touch("w",...middle(o.p)),touch("s",...middle(o.p)); };
// Some orders are facts as soon as the clock has moved. The list of what can be taken back ends there: an earlier road must not go because somebody meant the later order. Money from and to the bank is of that kind
const settled = () => past.length>0&&!!past.at(-1).final&&past.at(-1).tick!==S.tick;
const UNDONE = [];                         // (the town before it was taken back): what is no order and must not go with one
// A plot as it was before the order. keys: what the order changed there
function lotBack(o,keys){
  const l = S.lots.get(o.id), empty_ = b => b&&{...b,to:[],n:0}; if(!l) return void S.lots.set(o.id,{...o,b:empty_(o.b)});
  const mine = keys.filter(k => k.startsWith("b.")&&MINE_B.includes(k.slice(2))).map(k => k.slice(2)), rest = keys.filter(k => !k.startsWith("b.")||!mine.includes(k.slice(2)));
  if(rest.every(k => SOFT.has(k))) for(const k of rest) k in o?l[k] = o[k]:delete l[k];
  else { const b = l.b; if(b&&(!o.b||o.b.k!==b.k)) empty(l); const nb = o.b&&b&&o.b.k===b.k?b:empty_(o.b); for(const k of rest) if(!(k in o)&&!k.startsWith("b.")) delete l[k]; Object.assign(l,o,{b:nb}); }
  if(l.b&&o.b&&l.b.k===o.b.k) for(const k of mine) o.b[k]===undefined?delete l.b[k]:l.b[k] = o.b[k];
}
function undo(){
  if(settled()) past = []; const p = past.pop(); if(!p) return no("late"); if(p.land){ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for(let i=0;i<p.land.length;i+=2){ const x = p.land[i]%N1*STEP-HALF, z = floor(p.land[i]/N1)*STEP-HALF; a = min(a,x); b = min(b,z); c = max(c,x); d = max(d,z); } p.box = [(a+c)/2,(b+d)/2,max(c-a,d-b)/2+4]; }
  const marks = [], note_ = (k,o) => o&&marks.push([k,o]); for(const k of KEEP){ for(const id of p.made[k]||[]) note_(k,S[k].get(id)); for(const o of p.was[k]||[]) note_(k,S[k].get(o.id)); }
  if(p.tick===S.tick){ const was = S; unpack(JSON.parse(p.s)); Object.assign(S,{name:was.name,opts:was.opts}); for(const f of UNDONE) f(was); } else {
    for(const id of p.made.lots||[]) if(S.lots.get(id)?.b) empty(S.lots.get(id)); for(const o of p.was.lots||[]) lotBack(o,p.keys.lots.get(o.id)||[]);
    for(const o of p.was.edges||[]){ const e = S.edges.get(o.id); if(e&&e.b!==o.b) for(const id of p.made.edges||[]){ const q = S.edges.get(id); if(q&&q.a===e.b&&q.b===o.b) joinWays(e,q); } }
    for(const k of KEEP){ if(k==="lots") continue; for(const id of p.made[k]||[]) S[k].delete(id); for(const o of p.was[k]||[]){ const q = S[k].get(o.id); if(!q){ S[k].set(o.id,{...o}); continue; } const n = k==="edges"?pickEdge(q):{...q}; for(const j of p.keys[k].get(o.id)||[]) j in o?n[j] = o[j]:delete n[j]; if(k==="edges"&&p.keys[k].get(o.id)?.includes("k")&&o.wr) n.wr = max(n.wr||0,o.wr); S[k].set(o.id,n); } } for(const id of p.made.lots||[]) S.lots.delete(id);
    for(const i of p.felled||[]) S.felled.delete(i); if(p.land) for(let i=0;i<p.land.length;i+=2) S.land[p.land[i]] = p.land[i+1]; for(const q of p.own||[]) putOwn(q); delete S.last; for(const [k,c] of p.book) book(k,-c); derive(true); }
  D.dirty.clear(); for(const [k,o] of marks) touchAll(k,o); for(const k of KEEP) for(const o of p.was[k]||[]) touchAll(k,S[k].get(o.id)||o); if(p.box) touch("r",...p.box),touch("l",...p.box); for(const [q] of p.own||[]) AGAIN[q]?.(); changed(); return {ok:true};
}
