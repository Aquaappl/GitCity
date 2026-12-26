// ───────── What lies behind the houses ─────────
// A plot is as deep as its building needs; the land behind it, as far as half the way to the next plot, looks used: gardens, courts, yards. It belongs to nobody: whoever builds a road or a house there simply takes it. Nothing is saved and no rule asks for it
const BEHIND = {low:11,rows:9,old:9,flats:11,towers:11,mixed:8,shops:8,office:9,works:9,depot:10,civic:8};
// Distance from a point to the ground of a plot
const toLot = (l,x,z) => { const c = cos(l.rot), s = sin(l.rot), a = x-l.x, b = z-l.z; return hypot(max(0,abs(c*a-s*b)-l.w/2),max(0,abs(s*a+c*b)-l.d/2)); };
// The roads and the plots that can matter to the land behind a plot, each looked up once
function around_(l,most){ const c = cos(l.rot), s = sin(l.rot), v = -l.d/2-most/2, x = l.x+s*v, z = l.z+c*v, R = hypot(l.w/2+3,most/2)+.3; return {roads:[...D.roads.near(x,z,R+4)].map(edge).filter(e => nearest(e,x,z).d<R+e.hw+ROADS[e.k].side+.5),lots:[...D.lots.near(x,z,R+most)].filter(id => id!==l.id).map(lot),areas:[...S.areas.values()].filter(a => { const [u,w,r] = middle(a.p); return hypot(u-x,w-z)<R+r+1; })}; }
// How far the land behind a plot is free at place u of its rear edge, and the plot that ends it
function freeBehind(l,u,most,N){
  const c = cos(l.rot), s = sin(l.rot), at = t => { const v = -l.d/2-t; return [l.x+c*u+s*v,l.z-s*u+c*v]; }, shut_ = t => {
    const [x,z] = at(t); if(!inside(x,z,2)||isWet(x,z)||abs(height(x,z)-l.y)>1.1+t*.16) return -1; for(const e of N.roads){ const n = nearest(e,x,z); if(n.d<e.hw+ROADS[e.k].side+.5&&!buriedAt(x,z,on(e,n.s)[4])) return -1; }
    for(const q of N.lots){ const d = toLot(q,x,z); if(d<t-.2||d<.12) return q.id; } return N.areas.some(a => within(x,z,a.p))?-1:0; };
  let t = 0, by = 0; while(t<most){ const n = min(most,t+.7); by = shut_(n); if(by){ let a = t, b = n; for(let i=0;i<4;i++){ const m = (a+b)/2, q = shut_(m); q?(b = m,by = q):a = m; } return [a,by]; } t = n; } return [most,0];
}
// Beside the end of a garden: as far as the middle between this plot and the next one, if there is one
function wider(l,q,t,N){ const c = cos(l.rot), s = sin(l.rot), v = -l.d/2-t; for(let k=0;k<=3;k+=.1){ const u = q*(l.w/2+k), x = l.x+c*u+s*v, z = l.z-s*u+c*v, own = hypot(k,t); if(!inside(x,z,2)||isWet(x,z)||N.areas.some(a => within(x,z,a.p))) return [0,0]; for(const e of N.roads) if(nearest(e,x,z).d<e.hw+ROADS[e.k].side+.5) return [0,0]; for(const o of N.lots) if(toLot(o,x,z)<=own+.02) return [max(0,k-.04),o.id]; } return [0,0]; }
// The land behind a plot: {a,b: how deep it is at the left and at the right end,l,r: how much further than the plot it reaches there to either side, where houses stand in a bow,right: the plot next to it on the right, by: the plot behind it, 0 none} or null. The rear line is straight and nowhere deeper than the land is free
function yardOf(l){
  const most = BEHIND[l.use]; if(!most||!l.b||l.of||l.size==="M") return null; const N = around_(l,most), n = max(3,min(7,ceil(l.w/1.6)+1)), U_ = Array.from({length:n},(_,i) => -l.w/2+.12+(l.w-.24)*i/(n-1)), R = U_.map(u => freeBehind(l,u,most,N)); const k = clamp((R.at(-1)[0]-R[0][0])/l.w,-.6,.6); const base = min(...R.map((q,i) => q[0]-k*U_[i])); let a = base-k*l.w/2, b = base+k*l.w/2; if(min(a,b)<1.1){ const m = min(...R.map(q => q[0])); if(m<1.4) return null; a = b = m; } const [r,right] = wider(l,1,b,N); return {a,b,l:wider(l,-1,a,N)[0],r,right,by:max(0,R[n>>1][1])};
}
