// ───────── The catalogue: every building of GitCity to set by hand ─────────
// Modern buildings go by their use, those of other times and places by theirs. The names of buildings are their keys in saved towns
const SHELVES = ["home","shop","office","work","civic","green","mark","medieval","edo","roman","egypt","west","future","space"];
const SORT = [["civic",/school|church|chapel|mosque|temple|hospital|fire station|library|police|kindergarten|civic|car park|substation|bath|guildhall|convent|cloister|jail|Fencing|Priests|shrine|Graveyard|Guard post|mausoleum|tomb|Riding|mobility|heat and battery|harbour office|reactor|antenna|power and cable|landing pad|Water tower/i],
  ["green",/garden|grove|pond|orchard|vineyard|paddy|paddies|field|plot|corral|pen$|well |fountain|green$|court$|Firebreak|vacant|burnt|solar tables|radiator/i],["works",/yard|works|smith|warehouse|storehouse|granar|barn|mill|kiln|tanner|cooper|carpenter|weaver|potter|stable|brick(yard)|brewery|brewhouse|fullery|farm|olive|hangar|plant|store shed|tank|garage|wind pump|Storage|workshop|laboratory|undertaker|dyer|wheelwright|Boat|greenhouse|growing/i],
  ["shops",/shop|store|taverna|market|inn\b|saloon|hotel|bak|eating|barber|bank|office|arcade|dry goods|commercial|restaurant|stalls|tents|Tea house|cinema|tower|tubes|boxes/i]];
let shelf_ = null; const markOf = new Map(), eraOf = {};
function catalogueAll(){
  if(shelf_) return shelf_; const out = Object.fromEntries(SHELVES.map(k => [k,[]])); for(const c in CITY){ const C = CITY[c](), era = C.types||C.era||(TYPES[C.style]?C.style:"modern"); eraOf[era] ||= c; for(const m of C.marks||[]){ const k = String(m[1]).split("|")[0]; if(m[4]>0&&!markOf.has(k)&&![...markOf.values()].some(o => String(o.f)===String(m[5]))) markOf.set(k,{f:m[5],name:m[1],city:c}); } }
  const own = Object.fromEntries(ZONES.flatMap(u => KINDS[u].map(k => [k[0],u])).reverse()), shelfOf = {low:"home",flats:"home",towers:"home",mixed:"home",shops:"shop",office:"office",works:"work",depot:"work",civic:"civic",green:"green"};
  for(const era in TYPES) for(const t of TYPES[era]){ if(/site with a crane|under scaffolding/.test(t.n)) continue; const modern = era==="modern", hit = SORT.find(s => s[1].test(t.n))?.[0]; let use = t.park?"green":modern&&own[t.n]||(modern&&hit==="shops"&&/tower|tubes|boxes/i.test(t.n)?"office":hit)||(modern?t.v[1]<4?"low":"flats":"old"); out[modern?shelfOf[use]:era].push({k:t.n,use,size:t.s,v:t.park?[1,1]:t.v,...(modern?{}:{era})}); }
  for(const [k] of markOf) out.mark.push({k,use:"mark",size:"M",v:[3,3]}); for(const k of ["home","work","shop","office"]) out[k].sort((a,b) => ZONES.indexOf(a.use)-ZONES.indexOf(b.use)); return shelf_ = out;
}
const nameOf_ = (k,era) => { if(era==="thing") return say("t_"+k); const m = markOf.get(k); if(m) return markName(m.name); const n = lang==="ja"?NAMES_JA[k]||k:k; return n[0].toUpperCase()+n.slice(1); };
// Colours and materials of another time
const eraC = era => { if(!era||era==="modern"||!TYPES[era]) return V.C; catalogueAll(); const k = "era_"+era; if(V[k]) return V[k]; const C = {...CITY[eraOf[era]]()}; for(const q of ["house","tile","flat","office"]) C[q] = (C[q]||[]).map(lin); C.types = era; return V[k] = C; };
// A landmark on its own, without the town it was made for
function markGroup(name){ catalogueAll(); const m = markOf.get(name), C = CITY[m.city](), k = new Kit(), o = {name}; k.S = 1; k.w = {C,ground:() => 0,water:() => -99,clima:V.clima,root:new THREE.Group(),nodes:[],edges:[],lots:[],trees:[],wild:[],wildM:[]}; ({f:m.f}).f(k); o.g = raise(k,o); return o; }
const sizeOf_ = {}; const markSize = name => { if(sizeOf_[name]) return sizeOf_[name]; const o = markGroup(name), b = new THREE.Box3().setFromObject(o.g), w = clamp(ceil(2*max(-b.min.x,b.max.x)),6,56), d = clamp(ceil(2*max(-b.min.z,b.max.z)),6,56); drop_(o); return sizeOf_[name] = [w,d,b.max.y]; };
const drop_ = o => { o.g.traverse(q => { if(q.isInstancedMesh) q.dispose(); q.geometry?.dispose(); if(q.isSprite) q.material.dispose(); }); o.mat?.dispose(); o.fire?.dispose(); o.g.removeFromParent(); };
// One building of an order at the origin, looking along +z
function modelOf(q){ if(q.thing) return thingModel(q); if(q.use==="mark") return markGroup(q.k); const g = new THREE.Group(), s = shelves(); drawPlot({id:q.look,look:q.look,use:q.use,x:0,z:0,y:.02,rot:0,w:q.w,d:q.d,size:q.size,e:0,b:{k:q.k,era:q.era,v:q.v,done:-1}},s.F); bake(g,s.got); return {g}; }

// ── Small pictures, made when they come into sight
const shots = new Map(); let studio = null, todo = [];
function picture(it,cv){
  const key = (it.era||"")+it.k, W_ = 132, H_ = 96; if(!shots.has(key)){
    if(!studio){ const sc = new THREE.Scene(), a = new THREE.DirectionalLight(0xfff1dc,3.1), b = new THREE.HemisphereLight(0xcfe0f2,0x8a8468,1.5); a.position.set(5,8,6); sc.add(a,b); studio = {sc,cam:new THREE.PerspectiveCamera(24,W_/H_,.5,900),rt:new THREE.WebGLRenderTarget(W_*2,H_*2,{samples:4}),px:new Uint8Array(W_*H_*16)}; studio.rt.texture.colorSpace = THREE.SRGBColorSpace; }
    const {sc,cam,rt,px} = studio, q = firstOrder(it), o = modelOf(q), lit = U.uLit.value, snow = U.uSnow.value; sc.add(o.g); const b = new THREE.Box3().setFromObject(o.g), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length()/2; cam.position.set(c.x+r*2.6,c.y+r*2.3,c.z+r*3.6); cam.lookAt(c); cam.updateMatrixWorld(); sc.environment = scene.environment; U.uLit.value = U.uSnow.value = 0;
    const was = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x32414e,1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc,cam); renderer.readRenderTargetPixels(rt,0,0,W_*2,H_*2,px); renderer.setRenderTarget(was); renderer.setClearColor(col,al); renderer.shadowMap.autoUpdate = au; U.uLit.value = lit; U.uSnow.value = snow; drop_(o);
    const im = new ImageData(W_*2,H_*2); for(let y=0;y<H_*2;y++) for(let x=0;x<W_*2;x++){ const f = ((H_*2-1-y)*W_*2+x)*4, t = (y*W_*2+x)*4; for(let k=0;k<3;k++) im.data[t+k] = px[f+k]; im.data[t+3] = 255; } shots.set(key,im); }
  cv.width = W_*2; cv.height = H_*2; cv.getContext("2d").putImageData(shots.get(key),0,0);
}
function drawShots(){ if(!todo.length) return; const t = performance.now(); while(todo.length&&performance.now()-t<12){ const [it,cv] = todo.shift(); if(cv.isConnected) try{ picture(it,cv); }catch(e){ cv.closest("button").hidden = true; } } dirty = true; }

// ── The tool
const CT = {shelf:"home",it:null,size:"S",v:1,w:7,look:1,free:false,rot:0,row:false,move:0,q:null,plan:null,find:""};
const sizesOf = it => it.size==="M"?["M"]:["N","S","L"].filter(s => it.size.includes(s));
const firstOrder = it => { if(it.thing) return it; const size = sizesOf(it).includes("S")?"S":sizesOf(it).at(-1), [w,d] = it.use==="mark"?markSize(it.k):[WIDTH[size][0]+WIDTH[size][1]*.6,DEPTH[size]]; return {use:it.use,k:it.k,era:it.era,v:clamp(it.v[0]+(it.v[1]>it.v[0]?1:0),1,10),look:7,size,w,d}; };
const orderNow = () => CT.move?orderOf(lot(CT.move)):CT.it&&{use:CT.it.use,k:CT.it.k,...(CT.it.era&&{era:CT.it.era}),v:CT.v,look:CT.look,size:CT.size,w:CT.w,d:CT.d};
function choose(it){ const o = firstOrder(it); Object.assign(CT,{it,size:o.size,v:o.v,w:rint(o.w*10)/10,d:o.d,look:1+floor(Math.random()*9999),move:0}); ghost(null); if(innerWidth<560) CT.shut = true; bar(); drawCat(); }
// Take the building l as the model for the next ones
function another(l){ const it = Object.values(catalogueAll()).flat().find(i => i.k===l.b.k&&(i.era||"")===(l.b.era||"")); if(!it) return; take("place"); choose(it); Object.assign(CT,{size:l.size,v:l.b.v,w:l.w,d:l.d,look:l.look??l.id}); CT.shelf = it.use==="mark"?"mark":it.era||SHELVES.find(s => catalogueAll()[s].includes(it)); bar(); drawCat(); }
function startMove(l){ take("place"); CT.it = null; CT.move = l.id; CT.rot = l.rot; CT.free = !l.e; ghost(null); bar(); drawCat(); }
// The spot a pointer means: beside a road, close to its neighbours, or where it points
function spotAt(p,o){
  if(!CT.free){ let to = null; const h = o.w/2; for(const id of D.roads.near(p.x,p.z,14+o.d)){ const e = edge(id), n = nearest(e,p.x,p.z); if(n.d-e.hw>9+o.d) continue; const a = on(e,n.s), q = (p.x-a[0])*-a[3]+(p.z-a[1])*a[2]>0?1:-1, F = frontage(e,q); if(!F||F[1]-F[0]<o.w) continue; const s = clamp(n.s,F[0]+h,F[1]-h), c = plotAt(e,q,s-h,o.size,o.w,o.d), g = hypot(c.x-p.x,c.z-p.z); if(!to||g<to.g) to = {g,e:id,q,s,F}; }
    if(to){ let {s} = to, best = 1.1; for(const l of S.lots.values()) if(l.e===to.e&&l.q===to.q&&l.b&&l.id!==CT.move) for(const v of [l.s+l.w/2+h+.02,l.s-l.w/2-h-.02]) if(abs(v-to.s)<best&&v>=to.F[0]+h&&v<=to.F[1]-h){ best = abs(v-to.s); s = v; } return {on:{e:to.e,q:to.q,s}}; } }
  return {x:rint(p.x*20)/20,z:rint(p.z*20)/20,rot:CT.rot};
}
let model = null, modelKey = "";
function ghost(o,l,ok){ const key = o?JSON.stringify(o):""; if(key!==modelKey){ if(model) drop_(model); model = null; modelKey = key; if(o){ try{ model = modelOf(o); model.g.traverse(m => { m.castShadow = false; }); V.root.add(model.g); }catch(e){ modelKey = ""; } } } if(model&&l){ model.g.position.set(l.x,l.y+(o.use==="mark"?0:0),l.z); model.g.rotation.y = l.rot; } }
const placeTool = {
  get paints(){ return CT.row&&!!CT.it&&!CT.free; }, hint:() => CT.move?"tipMove":!CT.it?"tipChoose":CT.row&&!CT.free?"tipRow":CT.free?"tipFree":"tipPlace",
  move(p,e,down){ const o = orderNow(); if(!o){ tip(""); return; } if(down&&this.paints){ CT.rowNow ||= []; zoneTool.add(p,CT.rowNow,o.w/2); const r = planRow(o,CT.rowNow); ghost(o,null); if(model) model.g.visible = false; show("plan",r.length?plates(r.map(t => [t.p.l,null])):null,"#69c7ff"); return tip(r.length?[say("nPlots",{n:r.length}),!free()&&cash(sum(r,t => t.p.cost))].filter(Boolean).join("\n"):say("e_noplot"),!r.length); }
    CT.q = {...o,...spotAt(p,o)}; const r = CT.plan = planPlace(CT.q,CT.move), l = r.l; ghost(o,l); if(model) model.g.visible = !!l; const poor = r.ok&&!canPay(r.cost); show("plan",l?plates([[l,null]]):null,r.ok&&!poor?"#69c7ff":"#ff6a4d"); tip(r.ok?[free()?"":cash(r.cost),r.far&&say("noStreet"),poor&&say("e_money",{c:cash(r.cost)})].filter(Boolean).join("\n"):why(r),!r.ok||poor); },
  tap(p,e,touch_){ if(!orderNow()) return; this.move(p,e); if(touch_){ CT.ready = CT.plan; return ask_ok(CT.plan.ok); } this.go(); },
  go(){ const r = CT.plan; if(!r) return; if(!r.ok) return refuse(r); const m = CT.move, x = order(() => m?moveLot(m,pick_(CT.q)):placeLot(CT.q)); if(!x.ok) return refuse(x); note(x.cost&&!free()?`−${cash(x.cost)}`:say("done_")); CT.ready = null; ask(false); if(m){ take("view"); return inspect({lot:m}); } CT.look = CT.look*7%9973+1; CT.plan = null; show("plan",null); tip(""); ghost(null); drawCat(); },
  drop(){ const r = CT.rowNow, o = orderNow(); CT.rowNow = null; show("plan",null); tip(""); if(!r?.length) return refuse({err:"noplot"}); const x = order(() => placeRow(o,r)); if(!x.ok) return refuse(x); CT.look = CT.look*7%9973+1; note(free()?say("done_"):`−${cash(x.cost)}`); },
  cancel(){ ask(false); show("plan",null); tip(""); ghost(null); if(CT.rowNow){ CT.rowNow = null; return true; } if(CT.ready){ CT.ready = null; return true; } if(CT.it){ CT.it = null; CT.shut = false; bar(); drawCat(); return true; } return false; },
  end(){ ghost(null); CT.move = 0; CT.rowNow = CT.ready = CT.plan = null; P.cat.hidden = true; P.root.classList.remove("cat"); show("plan",null); },
  key(k,e){ if(k==="r"){ turn(e.shiftKey?-1:1); return true; } if(k==="f"){ CT.free = !CT.free; bar(); return true; } return false; },
  options(){ const it = CT.it, b = (k,on,more={}) => el("button",{textContent:say(k),on,...more}), step_ = (label,val,f) => el("span",{className:"step"},el("button",{textContent:"−","aria-label":label+" −",on:() => { f(-1); }}),el("span",{textContent:`${label} ${val}`}),el("button",{textContent:"+","aria-label":label+" +",on:() => { f(1); }})), redo = () => { ghost(null); bar(); };
    return [!CT.move&&el("button",{textContent:say("catalogue"),"aria-pressed":!CT.shut,on:() => { CT.shut = !CT.shut; bar(); drawCat(); }}),(it||CT.move)&&b("besideRoad",() => { CT.free = !CT.free; bar(); },{"aria-pressed":!CT.free}),it&&!CT.free&&b("inRow",() => { CT.row = !CT.row; setPaint(); bar(); },{"aria-pressed":CT.row}),(it||CT.move)&&CT.free&&step_(say("angle"),rint(CT.rot*180/PI)%360+"°",turn),
      it&&it.v[1]>it.v[0]&&step_(say("floors_"),CT.v,d => { CT.v = clamp(CT.v+d,...it.v); redo(); }),it&&sizesOf(it).length>1&&step_(say("plot"),{N:"S",S:"M",L:"L"}[CT.size],d => { const l = sizesOf(it), i = clamp(l.indexOf(CT.size)+d,0,l.length-1); CT.size = l[i]; CT.w = rint((WIDTH[CT.size][0]+WIDTH[CT.size][1]*.6)*10)/10; CT.d = DEPTH[CT.size]; redo(); }),it&&it.size!=="M"&&step_(say("width"),nf(CT.w*METRES,1)+" m",d => { const [a,q] = WIDTH[CT.size]; CT.w = clamp(rint((CT.w+d*.4)*10)/10,a,a+q+1.4); redo(); }),it&&it.use!=="mark"&&b("anotherLook",() => { CT.look = CT.look*7%9973+1; redo(); })].filter(Boolean); }
};
const pick_ = q => q.on?{on:q.on}:{x:q.x,z:q.z,rot:q.rot};
const ask_ok = ok => { P.ask.hidden = false; P.ask.firstChild.disabled = !ok; };
function turn(d){ CT.rot = ((CT.rot+d*PI/12)%(2*PI)+2*PI)%(2*PI); CT.free = true; bar(); }
// Shelves with pictures
function drawCat(){
  const mine = P.now==="green", T_ = mine?GT:CT, shelves_ = mine?GSHELVES:SHELVES, on_ = (P.now==="place"&&!CT.move||mine)&&!T_.shut; P.cat.hidden = !on_; P.root.classList.toggle("cat",on_); if(!on_) return; const all = mine?greens():catalogueAll(), f = CT.find.trim().toLowerCase(), list = f?shelves_.flatMap(s => all[s]).filter(i => (nameOf_(i.k,i.era)+" "+i.k).toLowerCase().includes(f)):all[T_.shelf], key = T_.shelf+f+lang; [...P.cat.querySelectorAll(".item")].forEach(b => b.setAttribute("aria-pressed",b.it===T_.it)); if(P.cat.key===key) return; P.cat.key = key; const grid_ = el("div",{className:"grid"});
  P.catEye?.disconnect(); P.catEye = new IntersectionObserver(l => { for(const x of l) if(x.isIntersecting&&!x.target.drawn){ x.target.drawn = true; todo.push([x.target.it,x.target.firstChild]); } },{root:P.cat,rootMargin:"80px"}); todo = [];
  for(const it of list){ const b = el("button",{className:"item",on:() => mine?chooseGreen(it):choose(it),"aria-pressed":it===T_.it,title:nameOf_(it.k,it.era)},el("canvas",{width:132,height:96}),el("span",{textContent:nameOf_(it.k,it.era)})); b.it = it; grid_.append(b); P.catEye.observe(b); }
  const box = P.cat.querySelector("input")||el("input",{type:"text",placeholder:say("search"),"aria-label":say("search"),oninput:e => { CT.find = e.target.value; drawCat(); }}); const had = document.activeElement===box; P.cat.replaceChildren(el("div",{className:"tabs"},...shelves_.map(k => el("button",{textContent:say("s_"+k),"aria-pressed":!f&&k===T_.shelf,on:() => { T_.shelf = k; CT.find = box.value = ""; drawCat(); P.cat.scrollTop = 0; }}))),box,list.length?grid_:el("p",{className:"dim",textContent:say("nothing")})); if(had) box.focus();
}
