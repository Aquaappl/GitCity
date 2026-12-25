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
  path:  {hw:.8, lanes:0,v:0,  r:1.5,cost:6, care:.02,side:.15,noise:0, kind:9,grade:.2},
  lane:  {hw:1.3,lanes:1,v:.27,r:3,  cost:9, care:.05,side:.55,noise:.5,kind:1,grade:.14},
  street:{hw:1.65,lanes:1,v:.4,r:4.5,cost:14,care:.08,side:.75,noise:1, kind:1,grade:.13},
  oneway:{hw:1.65,lanes:2,v:.45,r:4.5,cost:15,care:.09,side:.75,noise:1.1,kind:1,grade:.13,dir:1},
  avenue:{hw:3.15,lanes:2,v:.55,r:9, cost:34,care:.2, side:.95,noise:2, kind:8,grade:.11}
};
const CLEAR = 2.7;                        // height between a road and the one it passes over

const rint = v => Math.round(v), sum = (l,f) => l.reduce((n,x) => n+f(x),0);
// Chance that is part of the game: its state is saved. Decoration uses hash() instead and changes nothing
const rand = () => { S.rng = S.rng+0x6D2B79F5|0; let t = Math.imul(S.rng^S.rng>>>15,1|S.rng); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };

let S = null;                             // the town: everything that is saved, nothing else
let D = null;                             // worked out from S when a town is opened: adjacency, curves, places
const newId = () => S.next++;

function newTown({map="river",seed=1,mode="city",name="",style="mix",side=1} = {}){
  S = {v:VERSION,map,seed:seed>>>0,mode,name,tick:9*HOUR,money:mode==="free"?0:START_MONEY*100,rng:(seed*2654435761)|0,next:1,nodes:new Map(),edges:new Map(),lots:new Map(),land:null,felled:new Set(),tax:{...TAX0},turn:0,books:[],side,guide:0,cars:new Map(),walks:new Map(),plan:[],queue:[],move:{now:{made:0,done:0,lost:0,none:0,foot:0,time:[],stood:0,ran:0}},style}; S.month = freshMonth();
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
  D = {roads:new Cells(16),lots:new Cells(12),count:0,arms:new Map(),joints:new Map(),ver:1,dirty:new Set(),wild:{}}; makeLand();
  for(const n of S.nodes.values()) D.arms.set(n.id,[]);
  for(const e of S.edges.values()) shape(e); for(const l of S.lots.values()) enter(l); hourly(); startTraffic(same);
}
// Places whose picture has to be drawn again: "r" roads, "g" ground, "l" plots with their ground, "s" only the buildings, each by the middle of the change
const touch = (what,x,z,r=8) => D.dirty.add([what,x,z,r]);

// Every command answers {ok:true,...} or {ok:false,err}, and changes nothing if it is not ok
const no = (err,more) => ({ok:false,err,...more});
const free = () => S.mode==="free";
const canPay = c => free()||S.money>=c*100;           // c in dollars, S.money in cents
const pay = (c,k) => book(k,-c*100);

// ── A plain copy of the town, for saving and for undo
const pack = () => JSON.parse(JSON.stringify({...S,nodes:[...S.nodes.values()],edges:[...S.edges.values()].map(pickEdge),lots:[...S.lots.values()],cars:[...S.cars.values()],walks:[...S.walks.values()],land:S.land&&[...S.land],felled:[...S.felled]}));
function unpack(d){ S = {...d,nodes:new Map(d.nodes.map(n => [n.id,n])),edges:new Map(d.edges.map(e => [e.id,e])),lots:new Map(d.lots.map(l => [l.id,l])),cars:new Map(d.cars.map(c => [c.id,c])),walks:new Map(d.walks.map(c => [c.id,c])),land:d.land&&Int16Array.from(d.land),felled:new Set(d.felled)}; derive(true); }
// Undo works while the clock stands still: the town of the same moment, before the last order
let past = [], changed = () => {};
// as: a name for orders that follow each other while one thing is being set, like the steps of a slider. They are one step for undo
function order(f,as){ if(past.length&&past[0].tick!==S.tick) past = []; const before = JSON.stringify(pack()), r = f(); if(r.ok){ changed(); if(as&&past.at(-1)?.as===as) return r; past.push({tick:S.tick,s:before,...(as&&{as})}); if(past.length>40) past.shift(); } return r; }
function undo(){ const p = past.at(-1); if(!p||p.tick!==S.tick) return no("late"); past.pop(); const old = S.edges, plots = S.lots, was = new Map([...old.values()].map(e => [e.id,JSON.stringify(pickEdge(e))])); unpack(JSON.parse(p.s)); D.dirty.clear();
  const mark = e => { const c = e.p[e.p.length>>1]; touch("r",c[0],c[1],e.len/2+12); }; for(const e of old.values()) if(!S.edges.has(e.id)||JSON.stringify(pickEdge(S.edges.get(e.id)))!==was.get(e.id)) mark(e); for(const e of S.edges.values()) if(!old.has(e.id)) mark(e); const key = l => l&&[l.use,l.b?.k,l.b?.v,l.b?.done].join(); for(const l of [...plots.values(),...S.lots.values()]) if(key(plots.get(l.id))!==key(S.lots.get(l.id))) touch("l",l.x,l.z,l.w+4); changed(); return {ok:true}; }
