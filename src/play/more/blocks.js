// ───────── Blocks and twin roads ─────────
// Several roads at one stroke: a grid from three points, or a road with a second one beside it. Each is an ordinary road afterwards.
// q: {a,b: the ends of the first side,c: how far it goes to one side,k: outer roads,in: inner roads,u: length of a block along a-b,v: its depth}
const BLOCK_ = {min:12,max:80,most:12};
function gridLines(q){
  const dx = q.b.x-q.a.x, dz = q.b.z-q.a.z, W_ = hypot(dx,dz); if(W_<8) return no("short"); const d = [dx/W_,dz/W_], n = [-d[1],d[0]], H = (q.c.x-q.a.x)*n[0]+(q.c.z-q.a.z)*n[1]; if(abs(H)<8) return no("short");
  const nu = clamp(rint(W_/q.u),1,BLOCK_.most), nv = clamp(rint(abs(H)/q.v),1,BLOCK_.most), P = (i,j) => ({x:q.a.x+dx*i/nu+n[0]*H*j/nv,z:q.a.z+dz*i/nu+n[1]*H*j/nv}), L = []; for(let j=0;j<=nv;j++) L.push({a:P(0,j),b:P(nu,j),k:j&&j<nv?q.in||q.k:q.k}); for(let i=0;i<=nu;i++) L.push({a:P(i,0),b:P(i,nv),k:i&&i<nu?q.in||q.k:q.k}); return {ok:true,lines:L,nu,nv,u:W_/nu,v:abs(H)/nv};
}
// Whether a road lies there already: then that side of the grid is taken as it is
const lieson = l => { for(let i=1;i<8;i++){ const x = lerp(l.a.x,l.b.x,i/8), z = lerp(l.a.z,l.b.z,i/8); if(![...D.roads.near(x,z,1.5)].some(id => !isRail(edge(id))&&nearest(edge(id),x,z).d<1.1)) return false; } return true; };
const endAt = (p,k) => { const s = snap(p.x,p.z,1.6,!!ROADS[k].rail); return s; };
// Lays the lines one after the other. What cannot be built is left out and told: {made,left: [line,why],cost}
function layLines(L){
  const left = [], edges = []; let made = 0, cost = 0, kept = 0; for(const l of L){ if(!l.c&&lieson(l)){ kept++; continue; } const r = buildRoad({a:endAt(l.a,l.k),b:endAt(l.b,l.k),c:l.c||null,k:l.k,lift:l.lift}); if(!r.ok){ if(r.err==="money") return r; left.push([l,r]); continue; } made++; cost += r.cost; edges.push(...r.edges); } if(!made) return left[0]?.[1]||no("same"); return {ok:true,made,kept,left,cost,edges};
}
const layGrid = q => { const g = gridLines(q); return g.ok?{...g,...layLines(g.lines)}:g; };
// The line beside a road from a to b (bend c), gap from middle to middle, side 1 or -1
function besideLine(a,b,c,gap,side){
  const nrm = (p,q) => { const l = hypot(q.x-p.x,q.z-p.z)||1; return [-(q.z-p.z)/l*side*gap,(q.x-p.x)/l*side*gap]; }, C = c&&{x:c[0],z:c[1]}, n0 = nrm(a,C||b), n1 = nrm(C||a,b), A = {x:a.x+n0[0],z:a.z+n0[1]}, B = {x:b.x+n1[0],z:b.z+n1[1]}; if(!C) return {a:A,b:B,c:null};
  // The bend of the second line lies where its two ends run together
  const u = [C.x-a.x,C.z-a.z], v = [b.x-C.x,b.z-C.z], q = u[0]*v[1]-u[1]*v[0]; if(abs(q)<1e-3*hypot(...u)*hypot(...v)) return {a:A,b:B,c:[C.x+(n0[0]+n1[0])/2,C.z+(n0[1]+n1[1])/2]}; const t = ((B.x-A.x)*v[1]-(B.z-A.z)*v[0])/q; return {a:A,b:B,c:[A.x+u[0]*t,A.z+u[1]*t]};
}
function layTwin(q){ const a = anchor(q.a,0), b = anchor(q.b,0); if(!a||!b) return no("gone"); const first = buildRoad(q); if(!first.ok) return first; let cost = first.cost, made = 1; const left = []; for(const s of q.sides){ const l = besideLine(a,b,q.c,q.gap,s), r = buildRoad({a:endAt(l.a,q.k2||q.k),b:endAt(l.b,q.k2||q.k),c:l.c,k:q.k2||q.k,lift:q.lift}); if(r.ok){ cost += r.cost; made++; } else if(r.err==="money") return r; else left.push([{...l,k:q.k2||q.k},r]); } if(made<2) return left[0][1]; return {ok:true,cost,made,left,nodes:first.nodes,edges:first.edges}; }
