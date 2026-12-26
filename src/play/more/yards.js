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
// Keep both fences parallel to the house, even on a bend. Leave wedges
// between neighbouring plots as common grass instead of stretching the fences.
function yardOf(l){
  const most = BEHIND[l.use];
  if(!most||!l.b||l.of||l.size==="M") return null;
  const N = around_(l,most), n = max(4,ceil(l.w/.8));
  let depth = most;
  for(let i=0;i<=n;i++){
    const u = (l.w-.08)*(i/n-.5);
    depth = min(depth,freeBehind(l,u,depth,N)[0]);
    if(depth<1.1) return null;
  }
  return {a:depth,b:depth,l:0,r:0};
}
