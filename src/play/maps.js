// ───────── Maps over the town, and what is wrong in it ─────────
// OV.k: the map that is shown. Each says how to colour a building or a road and what to write beside it
const OV = {k:null,key:""}, OKAY = [.36,.72,.44], LACK = [.95,.3,.22], SRC = [1,.8,.25], NONE_ = [.45,.5,.55];
const netMap = k => ({lot:l => gear(l)?.does===k?SRC:needOf(l,k)>0?D.grid[k].out.has(l.id)?LACK:OKAY:null,text(){ const g = D.grid[k], own = max(0,g.cap-BOUGHT[k].cap); return [row_(say("n_need"),nf(g.need)),row_(say("n_cap"),nf(g.cap)),row_(say("n_bought"),nf(g.bought)),g.store?row_(say("n_store"),`${nf(S.bat||0)} / ${nf(g.store)}`):null,row_(say("n_cost"),cash(g.cost/100)+say("aMonth")),g.short?el("p",{className:"bad",textContent:say("n_short",{n:g.short})}):el("p",{className:"good",textContent:say("n_fine")}),el("p",{className:"dim",textContent:say("n_about")}),el("button",{className:"wide",textContent:say("n_build"),on:() => { take("place"); CT.shelf = "civic"; CT.shut = false; bar(); drawCat(); }})]; }});
const OVERLAYS = {power:netMap("power"),water:netMap("water"),sewage:netMap("sewage")};
function setMap(k){ OV.k = OV.k===k?null:k; OV.key = ""; show("map",null); show("mapR",null); P.map.hidden = !OV.k; if(OV.k){ inspect(null); drawMap(); } if(P.now==="view") bar(); }
function drawMap(){
  if(!OV.k) return; const m = OVERLAYS[OV.k], key = [OV.k,floor(S.tick/(HOUR/2)),D.ver,D.count].join(); if(key===OV.key) return; OV.key = key; const L = []; if(m.lot) for(const l of S.lots.values()){ if(!l.b) continue; const c = m.lot(l); if(c) L.push([l,c]); } show("map",L.length?plates(L):null,"#ffffff"); if(P.shapes.map){ const q = P.shapes.map.material; q.vertexColors = true; q.opacity = .62; }
  if(m.road){ const g = [], C = []; for(const e of S.edges.values()){ const c = m.road(e); if(!c) continue; const r = ribbonOf(e,e.hw,i => e.y[i]); g.push(r); r.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({length:r.attributes.position.count},() => c).flat(),3)); } show("mapR",g.length?mergeGeometries(g):null,"#ffffff"); if(P.shapes.mapR){ const q = P.shapes.mapR.material; q.vertexColors = true; q.opacity = .8; } }
  P.map.replaceChildren(el("button",{className:"x",html:svg("no"),"aria-label":say("close"),on:() => setMap(OV.k)}),el("h2",{textContent:say("map_"+OV.k)}),...m.text().filter(Boolean));
}
// ── What is wrong, most urgent first. One line a kind; pressing it leads from one place to the next
const URGENT = ["road","power","water","sewage","staff","job"], SEEN = {};
const ALERT = {road:l => !!l.b.bad.road&&S.tick-l.b.bad.road>HOUR,staff:l => S.tick-l.b.bad.staff>HOUR*14,job:l => S.tick-l.b.bad.job>HOUR*18};
function drawAlerts(){
  const N = {}; for(const l of S.lots.values()) if(l.b) for(const k in l.b.bad) if(!ALERT[k]||ALERT[k](l)) (N[k] ||= []).push(l); const l = URGENT.filter(k => N[k]&&(N[k].length>1||k==="road"||D.sum.built<12)).slice(0,3), key = l.map(k => k+N[k].length).join()+lang; if(P.alerts.key===key) return; P.alerts.key = key;
  P.alerts.replaceChildren(...l.map(k => el("button",{on:() => { const a = N[k].filter(q => S.lots.has(q.id)), q = a[SEEN[k] = ((SEEN[k]??-1)+1)%a.length]; if(!q) return; goTo(q.x,q.z); if(OVERLAYS[k]&&OV.k!==k) setMap(k); else if(!OVERLAYS[k]){ take("view"); inspect({lot:q.id}); } }},el("i",{textContent:"!"}),el("span",{textContent:`${say("b_"+k)} · ${nf(N[k].length)}`})))); P.alerts.hidden = !l.length;
}
const goTo = (x,z,d) => { const k = d||clamp(camera.position.distanceTo(ctl.target),30,90), v = camera.position.clone().sub(ctl.target).setLength(k); v.y = max(v.y,k*.4); fly = {t:0,a:camera.position.clone(),b:new THREE.Vector3(x,0,z).add(v),c:ctl.target.clone(),d:new THREE.Vector3(x,max(height(x,z),0),z)}; if(still){ camera.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } };
