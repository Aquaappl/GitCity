// ───────── Shaping the ground ─────────
// S.land holds what was changed, in centimetres of the units used here, on the grid of map.js. Roads and houses keep the ground they stand on; it rises or falls away beside them. Ground below the level of the river becomes water: there is one water level everywhere, and nothing flows
const LOWEST = -6.5, HIGHEST = 42, STEEPEST = 2.3;     // the last: between neighbouring points of the grid
const slot_ = v => (v+HALF)/STEP;
// How freely a point may move (0 to 1), and the highest it may reach under a bridge
function loose(x,z){
  let m = smooth(SIZE-2,SIZE-16,max(abs(x),abs(z))), cap = HIGHEST; if(m<=0||PERMIT.of&&!PERMIT.of(x,z)) return [0,cap]; const h = height(x,z); for(const id of D.roads.near(x,z,9)){ const e = edge(id), n = nearest(e,x,z), d = n.d-e.hw-ROADS[e.k].side; if(d>7) continue; const y = on(e,n.s)[4]; if(y-h>2.3||isWet(x,z)&&y-h>1.2){ if(d<1.5) cap = min(cap,y-2.3); } else m = min(m,smooth(1.2,7,d)); }
  for(const id of D.lots.near(x,z,7)){ const l = lot(id); if(!l.b) continue; const c = cos(l.rot), s = sin(l.rot), a = x-l.x, b = z-l.z, d = hypot(max(0,abs(c*a-s*b)-l.w/2),max(0,abs(s*a+c*b)-l.d/2)); m = min(m,smooth(.9,6,d)); } return [m,cap];
}
// One touch of the brush. mode: up, down, level (towards the height `to`), smooth. free_: what loose() said, kept for the length of a stroke
function brushLand(mode,x,z,r,k,to,freed = new Map()){
  S.land ||= new Int16Array(N1*N1); const i0 = max(1,ceil(slot_(x-r))), i1 = min(N1-2,floor(slot_(x+r))), j0 = max(1,ceil(slot_(z-r))), j1 = min(N1-2,floor(slot_(z+r))), next = []; for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){
    const X = i*STEP-HALF, Z = j*STEP-HALF, d = hypot(X-x,Z-z)/r; if(d>=1) continue; const n = j*N1+i; let f = freed.get(n); if(!f) freed.set(n,f = loose(X,Z)); if(!f[0]) continue; const w = (1-d*d)**2, h = grid(i,j); let v = mode==="up"?h+k*w:mode==="down"?h-k*w:mode==="level"?lerp(h,to,min(1,w*k*1.6)):lerp(h,(grid(i-1,j)+grid(i+1,j)+grid(i,j-1)+grid(i,j+1))/4,min(1,w*k*2)); v = lerp(h,v,f[0]); v = clamp(v,LOWEST,max(h,f[1])); if(v>h&&v>f[1]) v = h;
    const near = [grid(i-1,j),grid(i+1,j),grid(i,j-1),grid(i,j+1)], hi = min(...near)+STEEPEST, lo = max(...near)-STEEPEST; if(v>h) v = max(h,min(v,hi)); else v = min(h,max(v,lo)); next.push(n,rint((v-D.base[n])*100)); }
  for(let i=0;i<next.length;i+=2) S.land[next[i]] = next[i+1]; return next.length/2;
}
const landPairs = a => { const o = []; if(a) for(let i=0;i<a.length;i++) if(a[i]) o.push(i,a[i]); return o; };
const landFrom = l => { if(!l||!l.length) return null; const a = new Int16Array(N1*N1); for(let i=0;i<l.length;i+=2) a[l[i]] = l[i+1]; return a; };
const earthPrice = l => { let v = 0; for(let i=0;i<l.length;i+=2) v += abs(l[i+1]-(S.land?S.land[l[i]]:0)); return rint(v/100*STEP*STEP*1.5); };
// l: [point, new value, ...]. The whole change of a stroke, as one order
function shapeLand(l){
  if(!l.length) return no("fixed"); const cost = earthPrice(l); if(!canPay(cost)) return no("money",{cost}); S.land ||= new Int16Array(N1*N1); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for(let i=0;i<l.length;i+=2){ S.land[l[i]] = l[i+1]; const x = l[i]%N1*STEP-HALF, z = floor(l[i]/N1)*STEP-HALF; a = min(a,x); b = min(b,z); c = max(c,x); d = max(d,z); }
  const x = (a+c)/2, z = (b+d)/2, R = hypot(c-a,d-b)/2+3; for(const id of D.things.near(x,z,R)){ const t = S.things.get(id); if(!THINGS[t.k].wet&&height(t.x,t.z)<-.45) dropThing(id); } for(const i of wildNear(x,z,R)){ const t = wildTree(i); if(height(t.x,t.z)<-.45) S.felled.add(i); }
  for(const id of D.lots.near(x,z,R)){ const t = lot(id); if(!t.b&&!t.pin&&corners(t).some(([u,v]) => abs(height(u,v)-t.y)>2.4||isWet(u,v))) dropLot(id); } touch("r",x,z,R); touch("w",x,z,R); D.ver++; pay(cost,"build"); return {ok:true,cost};
}
