// ───────── Buildings set by hand ─────────
// A building of the catalogue goes beside a road like any plot, or anywhere at any angle. q: {use,k,era,v,look,size,w,d} and either on: {e,q,s} (road, side, middle of the front) or x,z,rot
const priceOf = q => GEAR[q.k]?.price??CARE[q.k]?.price??PRICE_[q.k]??rint(q.w*q.d*(q.use==="green"?5+q.v*3:q.use==="mark"?70:16+q.v*q.v*6));
const spotOf = q => { if(q.on){ const e = edge(q.on.e); return e&&frontage(e,q.on.q)?{...plotAt(e,q.on.q,q.on.s-q.w/2,q.size,q.w,q.d),use:q.use}:null; }
  const l = {x:q.x,z:q.z,rot:q.rot,w:q.w,d:q.d,size:q.size,use:q.use,e:0,s:0,q:1}, H = [...corners(l),[l.x,l.z]].map(p => height(...p)); l.y = rint((sum(H,h => h)/H.length+.1)*100)/100; return l; };
// not: the plot that is being moved. room: whether the spot is free, with the reason if it is not
// What a building needs around it, by name: (plot,order) => the reason why not, or nothing
const SITE = {};
function planPlace(q,not=0){
  const l = spotOf(q); if(!l) return no("gone"); const bad = err => no(err,{l}); if(q.on){ const F = frontage(edge(q.on.e),q.on.q), a = q.on.s-q.w/2, b = q.on.s+q.w/2; if(a<F[0]-.01||b>F[1]+.01||!onGround(edge(q.on.e),q.on.s)) return bad("noplot"); }
  const c = cos(l.rot), s = sin(l.rot), n = max(2,ceil(max(l.w,l.d)/3)), steep = q.size==="M"?5:2.6, near = [...D.roads.near(l.x,l.z,hypot(l.w,l.d)/2+1)].map(edge); for(let i=0;i<=n;i++) for(let j=0;j<=n;j++){ const a = (i/n-.5)*l.w, b = (j/n-.5)*l.d, x = l.x+c*a+s*b, z = l.z-s*a+c*b; if(!inside(x,z,2)) return bad("edge"); if(isWet(x,z)) return bad("wet"); if(abs(height(x,z)-l.y)>steep) return bad("slope"); for(const e of near){ const m = nearest(e,x,z); if(m.d<e.hw+ROADS[e.k].side+.05&&!inTunnel(e,m.s)) return bad("onroad"); } }
  for(const e of near) for(let i=0;i<e.p.length;i++){ const p = e.p[i]; if(buriedAt(p[0],p[1],e.y[i])) continue; const x = p[0]-l.x, z = p[1]-l.z; if(abs(c*x-s*z)<l.w/2+e.hw&&abs(s*x+c*z)<l.d/2+e.hw) return bad("onroad"); }
  const hit = []; for(const id of D.lots.near(l.x,l.z,hypot(l.w,l.d)/2+.3)){ const t = lot(id); if(id===not||!overlap(l,t)) continue; if(t.b||t.pin) return bad("taken"); hit.push(id); }
  const wrong = SITE[q.k]?.(l,q,not); if(wrong) return bad(wrong); if(!q.on) findRoad(l); return {ok:true,l,hit,cost:not?rint(priceOf(q)*.4):priceOf(q),far:!l.e};
}
function placeLot(q){
  const p = planPlace(q); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); for(const id of p.hit) dropLot(id); const l = {id:newId(),...p.l,b:{k:q.k,...(q.era&&{era:q.era}),v:q.v,from:S.tick,done:free()?S.tick:S.tick+rint((q.size==="M"?14:q.size==="L"?5:3.2)*HOUR*(1+q.v*.25)),r:0,to:[],n:0,bad:{}},hand:true,look:q.look};
  S.lots.set(l.id,l); enter(l); fellPlot(l); touch("l",l.x,l.z,max(l.w,l.d)); D.count++; D.homes = D.shops = null; pay(p.cost,"build"); hourly(); return {ok:true,id:l.id,cost:p.cost};
}
// The same building at another place. Those who live and work there stay with it
const orderOf = l => ({use:l.use,k:l.b.k,era:l.b.era,v:l.b.v,look:l.look??l.id,size:l.size,w:l.w,d:l.d});
function moveLot(id,q){ if(STATIONS[lot(id)?.b?.k]) return no("stationfix"); if(lot(id)?.of||[...S.lots.values()].some(l => l.of===id)) return no("annexfix");
  const l = lot(id); if(!l?.b) return no("gone"); const p = planPlace({...orderOf(l),...q},id); if(!p.ok) return p; if(!canPay(p.cost)) return no("money",{cost:p.cost}); for(const i of p.hit) dropLot(i); touch("l",l.x,l.z,max(l.w,l.d)); const look = l.look??l.id; Object.assign(l,p.l,{look,hand:true}); if(q.on===undefined&&!p.l.e) l.e = 0; enter(l); fellPlot(l); touch("l",l.x,l.z,max(l.w,l.d)); D.count++; pay(p.cost,"build"); hourly(); startTraffic(); return {ok:true,id,cost:p.cost};
}
// The same building again and again along the sides of roads. strokes: [{e,q,s0,s1}]. Places that are taken are left out
function planRow(q,strokes){
  const o = []; for(const t of strokes){ const E = edge(t.e), F = E&&frontage(E,t.q); if(!F) continue; let s = max(F[0],t.s0)+q.w/2; const end = min(F[1],t.s1)-q.w/2+.01; for(let i=0;s<=end&&i<400;i++){ const one = {...q,look:(q.look+o.length*37)%9973,on:{e:t.e,q:t.q,s}}, p = planPlace(one); if(p.ok&&!o.some(r => overlap(r.p.l,p.l))){ o.push({p,q:one}); s += q.w+.04; } else s += .5; } } return o;
}
function placeRow(q,strokes){ const l = planRow(q,strokes), cost = sum(l,r => r.p.cost); if(!l.length) return no("noplot"); if(!canPay(cost)) return no("money",{cost}); return {ok:true,ids:l.map(r => placeLot(r.q)).filter(r => r.ok).map(r => r.id),cost}; }
const setPin = (id,on_) => { const l = lot(id); if(!l) return no("gone"); on_?l.pin = true:delete l.pin; return {ok:true}; };
const setLook = (id,n) => { const l = lot(id); if(!l?.b) return no("gone"); l.look = n; touch("s",l.x,l.z,1); return {ok:true}; };
const setName = (kind,id,s) => { s = String(s).trim().slice(0,40); if(kind==="road") for(const [k] of chainOf(id)){ const e = edge(k); s?e.name = s:delete e.name; } else { const l = lot(id); s?l.name = s:delete l.name; } return {ok:true}; };
