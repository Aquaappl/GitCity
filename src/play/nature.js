// ───────── Woods, seasons, weather ─────────
// Wild trees follow from the seed, one cell of the ground each. Only those that were felled are saved: a road that is taken away again leaves a gap in the wood
const CELL = 3.1, WOOD = floor(SIZE*2/CELL);
const thick = (x,z) => { const s = S.seed%61, a = vnoise(x/46+20+s,z/46)*.7+vnoise(x/15+s,z/15+8)*.3, w = D.wetFar(x,z); return max(smooth(.53,.68,a)*.86,smooth(-16,-9,w)*smooth(-3.4,-6,w)*.34,.012); };   // woods, a thin line along the banks, and single trees
function wildTree(i){
  if(i in D.wild) return D.wild[i]; const a = i%WOOD, b = floor(i/WOOD), q = S.seed*977+i, x = (a+.12+.76*hash(q,41))*CELL-SIZE, z = (b+.12+.76*hash(q,42))*CELL-SIZE; let t = null;
  if(hash(q,43)<thick(x,z)&&D.wetFar(x,z)<-3.2) t = {x,z,fir:vnoise(x/60+S.seed%13,z/60+70)+D.base[floor((z+HALF)/STEP)*N1+floor((x+HALF)/STEP)]*.016>.56,q}; return D.wild[i] = t;
}
// The trees within r of a place, by number
function wildNear(x,z,r){ const o = [], c = v => clamp(floor((v+SIZE)/CELL),0,WOOD-1); for(let b=c(z-r);b<=c(z+r);b++) for(let a=c(x-r);a<=c(x+r);a++){ const i = b*WOOD+a, t = !S.felled.has(i)&&wildTree(i); if(t&&hypot(t.x-x,t.z-z)<=r) o.push(i); } return o; }
const fellAt = (x,z,r) => { const l = wildNear(x,z,r); for(const i of l) S.felled.add(i); for(const id of D.things.near(x,z,r)){ const t = S.things.get(id); if(hypot(t.x-x,t.z-z)<r+THINGS[t.k].rad-1.1) dropThing(id); } return l.length; };
// A plot is cleared when work on it begins, not when it is marked out
function fellPlot(l){ const c = cos(l.rot), s = sin(l.rot); for(const i of wildNear(l.x,l.z,hypot(l.w,l.d)/2+1.5)){ const t = wildTree(i), a = t.x-l.x, b = t.z-l.z; if(abs(c*a-s*b)<l.w/2+1.3&&abs(s*a+c*b)<l.d/2+1.3) S.felled.add(i); } for(const id of D.things.near(l.x,l.z,hypot(l.w,l.d)/2+1)){ const t = S.things.get(id), a = t.x-l.x, b = t.z-l.z; if(abs(c*a-s*b)<l.w/2+.1&&abs(s*a+c*b)<l.d/2+.1) dropThing(id); } }
const fellRoad = e => { for(let i=0;i<e.p.length;i++) if(!buriedAt(e.p[i][0],e.p[i][1],e.y[i])) fellAt(e.p[i][0],e.p[i][1],e.hw+ROADS[e.k].side+1.3); };

const SKY_ = {};
// The weather follows from the seed and the clock as well: cover, rain, thunder between 0 and 1. Cold months bring snow instead of rain
function weatherAt(t){ const d = t/DAY+(S.seed%97)*7, summer = .5-.5*cos(2*PI*(seasonDay()-17)/365), v = (vnoise(d*2.3,S.seed%31)*.62+vnoise(d*7.1,3)*.38)*smooth(.3,1.4,t/DAY); return {cover:smooth(.4,.74,v),rain:smooth(.66,.78,v),storm:summer>.6?smooth(.79,.86,v):0}; }
