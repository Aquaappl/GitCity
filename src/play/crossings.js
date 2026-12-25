// ───────── Junctions as the player sets them ─────────
// Saved at a node: ctl: yield, stop or light (left out: by the type of the roads), green: longest green in ticks, main: roads that go first
const pickCtl = n => ({...(n.ctl&&{ctl:n.ctl}),...(n.green&&{green:n.green}),...(n.main&&{main:n.main}),...(n.ban&&{ban:n.ban})});
const CTL = ["auto","yield","stop","light"];
const isMain = (n,e) => n.main?n.main.includes(e):false;
function setCtl(id,k){ const n = node(id); if(!n||joint(id).list.length<3) return no("few"); k==="auto"?delete n.ctl:n.ctl = k; delete n.lit; D.lights = null; D.phase.delete(id); touch("r",n.x,n.z,4); return {ok:true}; }
const setGreen = (id,t) => { const n = node(id); if(!n) return no("gone"); n.green = clamp(rint(t),60,700); return {ok:true}; };
// The two arms that lie most nearly in one line through the junction and include e go first
function setMain(id,e){ const n = node(id), l = joint(id).list, a = l.find(q => q.e===e); if(!a) return no("gone"); let best = null; for(const b of l) if(b!==a){ const d = angleOf(a.d,b.d); if(!best||d>best.d) best = {d,e:b.e}; } if(n.main&&n.main.includes(e)) delete n.main; else n.main = [e,best.e]; return {ok:true}; }

// A roundabout in place of a junction: a one-way ring, the arms end on it. The plan says what has to go
function planRing(id,R=7.4){
  const n = node(id), J = n&&joint(id); if(!J) return no("gone"); const all = arms(id).map(edge), L = J.list; if(L.length<3||all.length!==L.length) return no("few"); if(all.some(e => e.lock||e.k==="path")) return no("lock"); if(L.some(a => a.len<R+7)) return no("close"); if(all.some(e => abs(on(e,e.a===id?R:e.len-R)[4]-n.y)>1.1)) return no("steep",{grade:.1});
  const at = L.map(a => { const e = edge(a.e), s = e.a===id?R:e.len-R, o = on(e,s), g = atan2(o[1]-n.z,o[0]-n.x); return {e:a.e,s,x:n.x+cos(g)*R,z:n.z+sin(g)*R,g}; }).sort((a,b) => a.g-b.g); const P = []; at.forEach((p,i) => { const q = at[(i+1)%at.length], d = ((q.g-p.g)%(2*PI)+2*PI)%(2*PI)||2*PI; P.push({...p,arm:true}); const k = ceil(d/1.75); for(let j=1;j<k;j++){ const g = p.g+d*j/k; P.push({g,x:n.x+cos(g)*R,z:n.z+sin(g)*R}); } });
  const pairs = P.map((p,i) => [p,P[(i+1)%P.length]]); if(pairs.some(([p,q]) => hypot(p.x-q.x,p.z-q.z)<6.2)) return no("angle"); if(P.some(p => !inside(p.x,p.z,4)||isWet(p.x,p.z))) return no("water");
  const lines = pairs.map(([p,q]) => { const d = ((q.g-p.g)%(2*PI)+2*PI)%(2*PI), m = p.g+d/2, r = R/cos(d/2); return {p,q,c:[r2(n.x+cos(m)*r),r2(n.z+sin(m)*r)]}; }), w = ROADS.oneway, hit = [...new Set(lines.flatMap(l => lotsUnder(bez([l.p.x,l.p.z],l.c,[l.q.x,l.q.z]),w.hw+w.side+.05)))], homes = hit.filter(k => lot(k).b); if(homes.some(k => lot(k).pin)) return no("pinned"); return {ok:true,id,R,P,lines,hit,homes:homes.length,people:sum(homes,k => lot(k).b.r),cost:rint(2*PI*R*ROADS.oneway.cost+260+sum(homes,k => clearing(lot(k))))};
}
function makeRing(id,R){
  const p = planRing(id,R); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); for(const k of p.hit) dropLot(k); const n = node(id), y = n.y, ids = p.P.map(q => addNode(q.x,q.z,y).id);
  p.P.forEach((q,i) => { if(!q.arm) return; const e = edge(q.e), first = e.a===id, a = xz(node(e.a)), b = xz(node(e.b)), m = e.L.length-1, u = q.s/e.len*m, j = min(m-1,floor(u)), t = lerp(e.t[j],e.t[j+1],u-j), g = first?part(a,e.c,b,t,1):part(a,e.c,b,0,t), H = e.h, f = q.s/e.len, f0 = first?f:0, f1 = first?1:f, k = max(1,rint((H.length-1)*(f1-f0))); D.arms.set(id,arms(id).filter(x => x!==e.id)); const h = Array.from({length:k+1},(_,v) => valueAt(H,lerp(f0,f1,v/k))); h[first?0:k] = y; if(first) e.a = ids[i]; else e.b = ids[i]; e.c = g.c&&g.c.map(r2); e.h = h; delete e.tr; delete e.vm; shape(e); });
  S.nodes.delete(id); D.arms.delete(id); D.joints.delete(id); const ring = p.lines.map((l,i) => { const e = {id:newId(),a:ids[i],b:ids[(i+1)%ids.length],c:l.c,k:"oneway",h:[y,y],...(S.side>0?{flip:true}:{})}; S.edges.set(e.id,e); shape(e); fellRoad(e); return e.id; }); p.P.forEach((q,i) => { if(q.arm){ const w = node(ids[i]); w.ctl = "yield"; w.main = [ring[i],ring[(i+ring.length-1)%ring.length]]; } }); for(const l of S.lots.values()) if(!l.e||edge(l.e)) findRoad(l); relink(); touch("r",n.x,n.z,p.R+8); pay(p.cost,"build"); return {ok:true,cost:p.cost};
}
