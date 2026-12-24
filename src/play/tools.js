// ───────── Tools ─────────
// A tool answers move(place,event), tap(place,event,touch), go() (confirm), cancel() (one step back, false if there is none), end(), hint(), options()
// ── The road tool: start, bend if it is a curve, end
const RT = {k:"street",curve:false,lift:0,snap:true,a:null,c:null,ready:null,plan:null};
const GUIDE = PI/12;
function aim(p,e){
  const s = RT.lift?{x:p.x,z:p.z}:snap(p.x,p.z,reach(p,16)); if(!RT.a||s.n!==undefined||s.e!==undefined||!RT.snap||e?.shiftKey) return s;
  // Help with angles: multiples of 15 degrees to a road at the start, or to the last leg of the curve
  const A = anchor(RT.a,0), f = RT.c?{x:RT.c[0],z:RT.c[1]}:A; if(!A) return s; const l = hypot(p.x-f.x,p.z-f.z); if(l<4) return s; let base = null; if(RT.a.n!==undefined){ const id = arms(RT.a.n)?.[0]; if(id) base = leaves(edge(id),RT.a.n); } else if(RT.a.e!==undefined){ const o = on(edge(RT.a.e),RT.a.s); base = [o[2],o[3]]; } const b0 = base?atan2(base[1],base[0]):0, g = atan2(p.z-f.z,p.x-f.x), q = b0+Math.round((g-b0)/GUIDE)*GUIDE; if(abs(g-q)>.075) return s; const L = l*cos(g-q); return {x:f.x+cos(q)*L,z:f.z+sin(q)*L,guide:true};
}
const roadTool = {
  hint:() => !RT.a?"tipStart":RT.curve&&!RT.c?"tipBend":"tipEnd",
  move(p,e){ RT.at = aim(p,e); RT.plan = null; if(RT.a&&(!RT.curve||RT.c)) RT.plan = planRoad({a:RT.a,b:RT.at,c:RT.c,k:RT.k,lift:[RT.a.lift||0,RT.lift]}); else if(RT.a){ const A = anchor(RT.a,0); if(A) RT.plan = {ok:true,half:true,line:bez([A.x,A.z],null,[RT.at.x,RT.at.z])}; } drawPlan(); },
  tap(p,e,touch_){ this.move(p,e); if(!RT.a){ RT.a = {...RT.at,lift:RT.lift}; this.move(p,e); return; } if(RT.curve&&!RT.c){ RT.c = [RT.at.x,RT.at.z]; this.move(p,e); return; } if(touch_){ RT.ready = RT.plan; ask(RT.plan.ok); return; } this.go(); },
  go(){ const p = RT.plan; if(!p) return; if(!p.ok) return refuse(p); const r = order(() => buildRoad(p.q)); if(!r.ok) return refuse(r); note(`−${cash(r.cost)}`); RT.a = {n:r.nodes.at(-1),lift:RT.lift}; RT.c = RT.ready = RT.plan = null; ask(false); drawPlan(); },
  cancel(){ ask(false); if(RT.ready){ RT.ready = null; RT.plan = null; drawPlan(); return true; } if(RT.c){ RT.c = null; drawPlan(); return true; } if(RT.a){ RT.a = null; RT.plan = null; drawPlan(); return true; } return false; },
  end(){ RT.a = RT.c = RT.plan = RT.ready = RT.at = null; },
  options(){ return [...["lane","street","oneway","avenue","path"].map(k => el("button",{textContent:say("k_"+k),"aria-pressed":RT.k===k,on:() => { RT.k = k; bar(); }})),el("button",{textContent:say("straight"),"aria-pressed":!RT.curve,on:() => { RT.curve = false; RT.c = null; bar(); }}),el("button",{textContent:say("curved"),"aria-pressed":RT.curve,on:() => { RT.curve = true; bar(); }}),
    ...[0,3,6].map(h => el("button",{textContent:h?say("high",{m:h*METRES}):say("ground_"),"aria-pressed":RT.lift===h,on:() => { RT.lift = h; bar(); }}))]; }
};
const dozeTool = { hint:() => "tipDoze",
  // A building in front of a road comes first
  move(p,e){ const l = e&&buildingAt(e.clientX,e.clientY); this.lot = l?l.id:0; this.at = l?0:snapRoad(p); if(l){ show("mark",plates([[l,null]]),"#ff6a4d"); const r = planClear(l.id); return tip(r.ok?`${nameLot(l)}${l.b.r?" · "+say("people",{n:l.b.r}):""}\n−${cash(r.cost)}`:say("e_"+r.err),!r.ok); } mark(this.at?edge(this.at):null); const r = this.at&&planRemove(this.at); tip(r?r.ok?`${say(nameOf(this.at))} · ${say("m",{n:nf(r.len*METRES)})}\n−${cash(r.cost)}`:say("e_"+r.err):"",r&&!r.ok); },
  tap(p,e,touch_){ this.move(p,e); if(!this.at&&!this.lot) return refuse({err:"none"}); if(touch_) return ask((this.lot?planClear(this.lot):planRemove(this.at)).ok); this.go(); }, go(){ const id = this.at, l = this.lot; if(!id&&!l) return; const r = order(() => l?clearLot(l):removeRoad(id)); if(!r.ok) return refuse(r); note(`−${cash(r.cost)}`); this.at = this.lot = 0; mark(null); tip(""); ask(false); }, cancel(){ const a = this.at; this.at = null; mark(null); ask(false); tip(""); return !!a&&!P.ask.hidden; }, end(){ this.at = null; mark(null); }, options:() => [] };
const nameOf = id => "k_"+edge(id).k, snapRoad = p => { let best = null, d = reach(p,14); for(const id of D.roads.near(p.x,p.z,d+4)){ const e = edge(id), q = nearest(e,p.x,p.z).d-e.hw; if(q<d){ d = q; best = id; } } return best; };
// ── Zoning: paint the sides of roads. A stroke is shown while it is drawn and built when the button is let go
const ZT = {use:"low",wide:false,stroke:[],plan:null};
const sideAt = p => { let best = null; for(const id of D.roads.near(p.x,p.z,15)){ const e = edge(id); if(!frontage(e,1)) continue; const n = nearest(e,p.x,p.z), g = n.d-e.hw; if(g<13&&(!best||g<best.g)){ const o = on(e,n.s); best = {g,e:id,s:n.s,q:(p.x-o[0])*-o[3]+(p.z-o[1])*o[2]>0?1:-1}; } } return best; };
const zoneTool = { paints:true, hint:() => ZT.use==="none"?"tipUnzone":"tipZone",
  add(p,l,m=5){ const a = sideAt(p); if(!a) return l; const e = edge(a.e), n = ZT.wide?{e:a.e,q:a.q,s0:0,s1:e.len}:{e:a.e,q:a.q,s0:max(0,a.s-m),s1:min(e.len,a.s+m)}, o = l.find(t => t.e===n.e&&t.q===n.q&&t.s0<=n.s1&&n.s0<=t.s1); if(o){ o.s0 = min(o.s0,n.s0); o.s1 = max(o.s1,n.s1); } else l.push(n); return l; },
  move(p,e,down){ if(down) this.add(p,ZT.stroke); const l = down?ZT.stroke:this.add(p,[]); this.draw(l); },
  draw(l){ if(!l.length){ show("plan",null); tip(""); return; } const none = ZT.use==="none", plan = none?null:planZone(l,ZT.use), R = none?[...S.lots.values()].filter(t => !t.b&&l.some(k => k.e===t.e&&k.q===t.q&&t.s>=k.s0-t.w/2&&t.s<=k.s1+t.w/2)):[...plan.add,...plan.turn.map(lot)]; show("plan",R.length?plates(R.map(t => [t,none?[1,.3,.2]:null])):null,none?"#ff6a4d":USES[ZT.use].color); tip(none?say("nPlots",{n:R.length}):R.length?`${say("u_"+ZT.use)} · ${say("nPlots",{n:R.length})}`:say("e_noplot"),!R.length&&!none); },
  drop(){ const l = ZT.stroke; ZT.stroke = []; if(!l.length) return; const r = order(() => ZT.use==="none"?unzone(l):zone(l,ZT.use)); show("plan",null); if(!r.ok&&ZT.use!=="none") refuse(r); }, tap(){}, go(){}, cancel(){ if(ZT.stroke.length){ ZT.stroke = []; show("plan",null); return true; } return false; }, end(){ ZT.stroke = []; show("plan",null); },
  options(){ return [...ZONES,"none"].map(k => el("button",{on:() => { ZT.use = k; bar(); },"aria-pressed":ZT.use===k,html:k==="none"?svg("no"):`<i class="chip" style="background:${USES[k].color}"></i>`},el("span",{textContent:say("u_"+k)}))).concat(el("button",{textContent:say("wholeSide"),"aria-pressed":ZT.wide,on:() => { ZT.wide = !ZT.wide; bar(); }})); } };
// Flat coloured plates on the ground, one a plot
function plates(l){ const P = [], C = [], I = []; for(const [t,col] of l){ const b = P.length/3, y = t.y+.32; corners(t,-.12).forEach(([x,z]) => { P.push(x,y,z); C.push(...(col||[1,1,1])); }); I.push(b,b+2,b+1,b,b+3,b+2); } const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); if(l.some(x => x[1])) g.setAttribute("color",new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); return g; }
let zonesAt = -1;
function drawZones(){ const on_ = P.now==="zone", key = on_?D.count+D.ver*1e4+S.lots.size*1e7:0; if(key===zonesAt) return; zonesAt = key; show("zones",null); if(!on_||!S.lots.size) return; show("zones",plates([...S.lots.values()].filter(t => USES[t.use]).map(t => [t,lin(USES[t.use].color)])),"#ffffff"); const m = P.shapes.zones.material; m.vertexColors = true; m.opacity = .5; m.depthTest = true; }

// ── Looking: choose a building or a road to learn about it
function buildingAt(px,py){ V2.set(px/innerWidth*2-1,1-py/innerHeight*2); RAY.setFromCamera(V2,camera); const o = RAY.ray.origin, d = RAY.ray.direction; let best = null; for(const l of S.lots.values()){ if(!l.b) continue; const c = cos(l.rot), s = sin(l.rot), x = o.x-l.x, z = o.z-l.z, O = [c*x-s*z,o.y-l.y,s*x+c*z], G = [c*d.x-s*d.z,d.y,s*d.x+c*d.z], m = [[-l.w/2,l.w/2],[-.2,tallness(l)],[-l.d/2,l.d/2]]; let a = 0, b = 1e9; for(let i=0;i<3;i++){ const u = (m[i][0]-O[i])/G[i], v = (m[i][1]-O[i])/G[i]; a = max(a,min(u,v)); b = min(b,max(u,v)); } if(a<=b&&(!best||a<best.a)) best = {a,l}; } return best?.l; }
const viewTool = {hint:() => "", move(){}, tap(p,e){ const l = buildingAt(e.clientX,e.clientY); if(l) return inspect({lot:l.id}); const r = snapRoad(p); inspect(r?{edge:r}:null); }, cancel(){ if(!P.info.hidden){ inspect(null); return true; } return false; }, end(){}, options:() => [] };
// ── Shaping the ground. The land follows the brush; the stroke becomes one order when it ends
const LT = {mode:"up",size:9,power:.5,to:null,was:null,freed:null};
const landTool = { paints:true, hint:() => "tipLand_"+LT.mode,
  move(p,e,down){ circle(p,LT.size,"#ffffff"); const h = height(p.x,p.z)-WATER; if(!down) return tip(`${say("height_")} ${nf(h*METRES,1)} m`); if(!LT.freed){ LT.was = S.land?S.land.slice():new Int16Array(N1*N1); LT.freed = new Map(); LT.level = LT.to!==null?LT.to/METRES+WATER:height(p.x,p.z); LT.at = performance.now(); } const t = performance.now(), k = clamp((t-LT.at)/1000,.016,.12); LT.at = t; brushLand(LT.mode,p.x,p.z,LT.size,LT.mode==="up"||LT.mode==="down"?k*LT.power*16:k*LT.power*9,LT.level,LT.freed); touch("t",p.x,p.z,LT.size+3); LT.p = p; if(t-(LT.told||0)>120){ LT.told = t; const l = this.change(); LT.cost = l.length?(S.land = LT.now,this.price(l)):0; } tip([`${say("height_")} ${nf(h*METRES,1)} m`,!free()&&LT.cost&&cash(LT.cost)].filter(Boolean).join(" · ")); },
  // The brush goes on working while the hand rests
  still(){ if(LT.freed&&LT.p) this.move(LT.p,null,true); },
  change(){ LT.now = S.land; const l = []; for(let i=0;i<LT.now.length;i++) if(LT.now[i]!==LT.was[i]) l.push(i,LT.now[i]); return l; }, price(l){ S.land = LT.was; const c = earthPrice(l); S.land = LT.now; return c; },
  drop(){ if(!LT.freed) return; const l = this.change(); S.land = LT.was; LT.freed = LT.p = null; tip(""); if(!l.length) return refuse({err:"fixed"}); const r = order(() => shapeLand(l)); if(!r.ok){ refuse(r); D.dirty.clear(); this.redraw(l); } else if(!free()) note(`−${cash(r.cost)}`); }, redraw(l){ for(let i=0;i<l.length;i+=2) touch("g",l[i]%N1*STEP-HALF,floor(l[i]/N1)*STEP-HALF,3); },
  tap(){}, go(){}, cancel(){ if(!LT.freed) return false; const l = this.change(); S.land = LT.was; LT.freed = LT.p = null; this.redraw(l); tip(""); return true; }, end(){ this.cancel(); show("dots",null); },
  options(){ const b = (k,m) => el("button",{textContent:say("l_"+k),"aria-pressed":LT.mode===k,on:() => { LT.mode = k; bar(); }}), step_ = (label,val,f) => el("span",{className:"step"},el("button",{textContent:"−","aria-label":label+" −",on:() => { f(-1); bar(); }}),el("span",{textContent:`${label} ${val}`}),el("button",{textContent:"+","aria-label":label+" +",on:() => { f(1); bar(); }}));
    return [b("up"),b("down"),b("level"),b("smooth"),step_(say("brushSize"),nf(LT.size*2*METRES)+" m",d => { LT.size = clamp(LT.size+d*(LT.size<8?1:3),3,32); }),step_(say("strength"),nf(LT.power*100)+"%",d => { LT.power = clamp(rint((LT.power+d*.1)*10)/10,.1,1); }),LT.mode==="level"&&step_(say("height_"),LT.to===null?say("whereYouStart"):nf(LT.to)+" m",d => { LT.to = LT.to===null?6:LT.to+d*1; if(LT.to<-12||LT.to>110) LT.to = null; }),LT.mode==="level"&&LT.to!==null&&el("button",{textContent:say("whereYouStart"),on:() => { LT.to = null; bar(); }})].filter(Boolean); }
};
const TOOLS = {view:viewTool,road:roadTool,zone:zoneTool,place:placeTool,green:greenTool,land:landTool,doze:dozeTool};
function take(k){ tool?.end(); tool = TOOLS[k]; P.now = k; if(k!=="view") inspect(null); setPaint(); if(k==="place"||k==="green") drawCat(); V.lines.value = k==="land"?1:0; zonesAt = -1; ask(false); tip(""); drawPlan(); mark(null); bar(); }

const setPaint = () => { ctl.mouseButtons.LEFT = tool.paints?-1:THREE.MOUSE.PAN; ctl.touches.ONE = tool.paints?-1:THREE.TOUCH.PAN; };

// ── What a tool shows on the ground
const planMat = new THREE.MeshBasicMaterial({color:"#7fd0ff",transparent:true,opacity:.62,depthTest:false,side:THREE.DoubleSide,fog:false,toneMapped:false});
function ribbonOf(l,hw,ys){ const Q = [], I = []; l.p.forEach((p,i) => { const a = l.p[max(0,i-1)], b = l.p[min(l.p.length-1,i+1)], d = hypot(b[0]-a[0],b[1]-a[1])||1, x = -(b[1]-a[1])/d*hw, z = (b[0]-a[0])/d*hw, y = (ys?ys(i):max(height(p[0],p[1]),WATER))+.35; Q.push(p[0]-x,y,p[1]-z,p[0]+x,y,p[1]+z); if(i){ const k = i*2; I.push(k-2,k-1,k,k-1,k+1,k); } }); const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(Q,3)); g.setIndex(I); return g; }
function show(slot,geo,color){ const o = P.shapes[slot]; if(o){ V.root.remove(o); o.geometry.dispose(); o.material.dispose(); } P.shapes[slot] = null; if(!geo) return; const m = planMat.clone(); m.color.set(color); const q = new THREE.Mesh(geo,m); q.renderOrder = 5; q.frustumCulled = false; V.root.add(q); P.shapes[slot] = q; }
function mark(e,color="#ff6a4d"){ show("mark",e&&ribbonOf(e,e.hw+.4,i => e.y[i]),color); }
function dots(){ const l = tool===roadTool?[RT.a&&anchor(RT.a,RT.a.lift||0),RT.at].filter(Boolean):[]; if(!l.length) return show("dots",null); const Q = [], I = []; for(const p of l){ const y = (p.y??max(height(p.x,p.z),WATER))+.4, r = ROADS[RT.k].hw+.3, joined = p.n!==undefined||p.e!==undefined, b = Q.length/3, m = 28; for(let i=0;i<=m;i++){ const a = i/m*2*PI; for(const R of [joined?r*.2:r*.7,r]) Q.push(p.x+cos(a)*R,y,p.z+sin(a)*R); if(i){ const k = b+i*2; I.push(k-2,k-1,k,k-1,k+1,k); } } } const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(Q,3)); g.setIndex(I); show("dots",g,"#ffffff"); }
function drawPlan(){
  const p = RT.plan, R = ROADS[RT.k]; hint(); dots(); if(tool!==roadTool||!p||!p.line){ show("plan",null); if(tool===roadTool) tip(""); return; }
  const y0 = p.pieces&&(i => { const s = p.line.L[i]; let a = p.pieces.length-1; for(let k=0;k<p.pieces.length;k++) if(s<=p.stops[k+1].s+.01){ a = k; break; } const w = p.pieces[a]; return valueAt(w.h,(s-p.stops[a].s)/(p.stops[a+1].s-p.stops[a].s||1)); }); show("plan",ribbonOf(p.line,R.hw+R.side,y0),p.half?"#c9d6df":p.ok&&canPay(p.cost)?"#69c7ff":"#ff6a4d");
  if(p.half) return tip(""); const e = p.ok?canPay(p.cost)?null:{err:"money",cost:p.cost}:p; tip(p.ok?[`${cash(p.cost)} · ${say("m",{n:nf(p.len*METRES)})}`,[p.grade>.03&&say("grade",{n:nf(p.grade*100)}),p.joins&&say("joins",{n:p.joins})].filter(Boolean).join(" · "),p.homes&&say("tearDown",{n:p.homes,p:p.people}),e&&why(e)].filter(Boolean).join("\n"):why(p),!!e);
}
const why = r => say("e_"+r.err,{g:nf((r.grade||0)*100),h:nf((r.need||0)*METRES),c:cash(r.cost||0),n:nf(r.n||0)});
function tip(s,bad){ P.tip.hidden = !s; P.tip.textContent = s; P.tip.classList.toggle("bad",!!bad); }
function hint(){ const k = tool?.hint?.(); P.hint.hidden = !k; P.hint.textContent = k?say(k):""; }
function ask(on){ P.ask.hidden = on===false&&!RT.ready; P.ask.firstChild.disabled = on===false; if(on===false&&!RT.ready) P.ask.hidden = true; }
const refuse = r => { toast(why(r)); }, note = s => toast(s);
