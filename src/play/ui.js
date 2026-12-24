// ───────── Hands on the town: camera, tools, panels ─────────
const ICON = {   // drawn on a 24 x 24 field
  view:'<path d="M5 3l6 16 2.4-6.6L20 10z"/>', road:'<path d="M8 21L10.5 3h3L16 21M12 6v2m0 3v2m0 3v3"/>', doze:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6m4-6v6"/>', undo:'<path d="M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-3"/>', home:'<path d="M3 12l9-8 9 8M6 10v10h12V10"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', pause:'<path d="M8 5v14M16 5v14"/>', ok:'<path d="M4 13l5 5L20 6"/>', no:'<path d="M6 6l12 12M18 6L6 18"/>', up:'<path d="M6 15l6-6 6 6"/>', down:'<path d="M6 9l6 6 6-6"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]||""}</svg>`;
const CSS = `
.playing :is(#info,#bar,#town,#lab,#photo,#cap,#credit){display:none!important}
#play{position:fixed;inset:0;pointer-events:none;font-size:.875rem;--gap:max(10px,env(safe-area-inset-left))}
#play .hud{position:absolute;pointer-events:auto}#play button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:2.5rem;min-width:2.5rem}
#play svg{width:1.35rem;height:1.35rem;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
#play button[aria-pressed=true]{background:var(--ac);color:#141d26}
#pTop{left:var(--gap);top:max(10px,env(safe-area-inset-top));display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:7px 12px;max-width:calc(100vw - 20px)}
#pTop b{font-variant-numeric:tabular-nums;font-size:1rem}#pTop .speed{display:flex;gap:4px}#pTop .speed button{min-width:2.2rem;min-height:2.2rem;padding:0 7px}
#pBar{left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;padding:7px;max-width:calc(100vw - 16px)}
#pBar .row{flex-wrap:nowrap;overflow-x:auto;gap:5px;scrollbar-width:none;margin:0}#pBar .row::-webkit-scrollbar{display:none}#pBar .row>*{flex:none}#pTools button{flex-direction:column;gap:1px;font-size:.6875rem;min-width:3.6rem;min-height:3.1rem}
#pTip{max-width:min(19rem,80vw);padding:6px 10px;pointer-events:none!important;white-space:pre-line;font-variant-numeric:tabular-nums;transform:translate(16px,14px);left:0;top:0;width:max-content}#pTip.bad{background:#5c1f1be8}
#pAsk{right:var(--gap);bottom:calc(var(--pbar,8rem) + 20px);display:flex;gap:8px;padding:8px}#pAsk button{min-width:3.4rem;min-height:3.2rem}
#pHint{left:50%;transform:translateX(-50%);bottom:calc(var(--pbar,8rem) + 18px);padding:6px 12px;pointer-events:none!important;max-width:86vw;text-align:center}
@media(max-width:35em){#pTop{gap:3px 9px;padding:6px 9px}#pBar{width:calc(100vw - 16px)}#pHint{bottom:auto;top:calc(var(--ptop,4rem) + 18px)}}
`;
let P = null, tool = null, back = null;     // P: the elements of the page, back: what GitCity looked like before
const el = (t,o={},...kids) => { const e = document.createElement(t); for(const k in o) k==="html"?e.innerHTML = o[k]:k==="on"?e.onclick = o[k]:k in e&&k!=="role"?e[k] = o[k]:e.setAttribute(k,o[k]); e.append(...kids.filter(x => x!==null&&x!==undefined)); return e; };
const button = (icon,text,on,more={}) => el("button",{on,title:text,"aria-label":text,...more,html:icon?svg(icon):""},...(more.label===false?[]:[el("span",{textContent:text})]));

// ── Pointing: where the line of sight through a point of the screen meets the ground
const RAY = new THREE.Raycaster(), V2 = new THREE.Vector2();
function pointAt(px,py){
  V2.set(px/innerWidth*2-1,1-py/innerHeight*2); RAY.setFromCamera(V2,camera); const o = RAY.ray.origin, d = RAY.ray.direction; if(d.y>-.015) return null;
  let a = max(0,(o.y-70)/-d.y), b = (o.y+8)/-d.y, h = t => o.y+d.y*t-max(height(o.x+d.x*t,o.z+d.z*t),WATER); if(b>1600) return null; const n = 90; let t = a; for(let i=0;i<=n;i++){ t = lerp(a,b,i/n); if(h(t)<=0){ let u = max(a,t-(b-a)/n); for(let k=0;k<12;k++){ const m = (u+t)/2; h(m)<=0?t = m:u = m; } break; } } return {x:o.x+d.x*t,z:o.z+d.z*t,far:t};
}
const reach = (p,px) => clamp(p.far*Math.tan(camera.fov*PI/360)*2/innerHeight*px,.7,9);   // px on the screen, in units on the ground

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
  find(p){ const s = snapRoad(p); return s; },
  move(p){ this.at = this.find(p); mark(this.at?edge(this.at):null); const r = this.at&&planRemove(this.at); tip(r?r.ok?`${say(nameOf(this.at))} · ${say("m",{n:nf(r.len*METRES)})}\n−${cash(r.cost)}`:say("e_"+r.err):"",r&&!r.ok); },
  tap(p,e,touch_){ this.move(p); if(!this.at) return refuse({err:"none"}); if(touch_) return ask(planRemove(this.at).ok); this.go(); }, go(){ const id = this.at; if(!id) return; const r = order(() => removeRoad(id)); if(!r.ok) return refuse(r); note(`−${cash(r.cost)}`); this.at = null; mark(null); tip(""); ask(false); }, cancel(){ const a = this.at; this.at = null; mark(null); ask(false); tip(""); return !!a&&!P.ask.hidden; }, end(){ this.at = null; mark(null); }, options:() => [] };
const nameOf = id => "k_"+edge(id).k, snapRoad = p => { let best = null, d = reach(p,14); for(const id of D.roads.near(p.x,p.z,d+4)){ const e = edge(id), q = nearest(e,p.x,p.z).d-e.hw; if(q<d){ d = q; best = id; } } return best; };
const TOOLS = {view:{hint:() => "",move(){},tap(){},cancel:() => false,end(){},options:() => []},road:roadTool,doze:dozeTool};
function take(k){ tool?.end(); tool = TOOLS[k]; P.now = k; ask(false); tip(""); drawPlan(); mark(null); bar(); }

// ── What a tool shows on the ground
const planMat = new THREE.MeshBasicMaterial({color:"#7fd0ff",transparent:true,opacity:.62,depthTest:false,side:THREE.DoubleSide,fog:false,toneMapped:false});
function ribbonOf(l,hw,ys){ const Q = [], I = []; l.p.forEach((p,i) => { const a = l.p[max(0,i-1)], b = l.p[min(l.p.length-1,i+1)], d = hypot(b[0]-a[0],b[1]-a[1])||1, x = -(b[1]-a[1])/d*hw, z = (b[0]-a[0])/d*hw, y = (ys?ys(i):max(height(p[0],p[1]),WATER))+.35; Q.push(p[0]-x,y,p[1]-z,p[0]+x,y,p[1]+z); if(i){ const k = i*2; I.push(k-2,k-1,k,k-1,k+1,k); } }); const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(Q,3)); g.setIndex(I); return g; }
function show(slot,geo,color){ const o = P.shapes[slot]; if(o){ V.root.remove(o); o.geometry.dispose(); o.material.dispose(); } P.shapes[slot] = null; if(!geo) return; const m = planMat.clone(); m.color.set(color); const q = new THREE.Mesh(geo,m); q.renderOrder = 5; q.frustumCulled = false; V.root.add(q); P.shapes[slot] = q; }
function mark(e,color="#ff6a4d"){ show("mark",e&&ribbonOf(e,e.hw+.4,i => e.y[i]),color); }
function dots(){ const l = tool===roadTool?[RT.a&&anchor(RT.a,RT.a.lift||0),RT.at].filter(Boolean):[]; if(!l.length) return show("dots",null); const Q = [], I = []; for(const p of l){ const y = (p.y??max(height(p.x,p.z),WATER))+.4, r = ROADS[RT.k].hw+.3, joined = p.n!==undefined||p.e!==undefined, b = Q.length/3, m = 28; for(let i=0;i<=m;i++){ const a = i/m*2*PI; for(const R of [joined?r*.2:r*.7,r]) Q.push(p.x+cos(a)*R,y,p.z+sin(a)*R); if(i){ const k = b+i*2; I.push(k-2,k-1,k,k-1,k+1,k); } } } const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(Q,3)); g.setIndex(I); show("dots",g,"#ffffff"); }
function drawPlan(){
  const p = RT.plan, R = ROADS[RT.k]; hint(); dots(); if(tool!==roadTool||!p||!p.line){ show("plan",null); if(tool===roadTool) tip(""); return; }
  const y0 = p.pieces&&(i => { const s = p.line.L[i]; let a = p.pieces.length-1; for(let k=0;k<p.pieces.length;k++) if(s<=p.stops[k+1].s+.01){ a = k; break; } const w = p.pieces[a]; return valueAt(w.h,(s-p.stops[a].s)/(p.stops[a+1].s-p.stops[a].s||1)); }); show("plan",ribbonOf(p.line,R.hw+R.side,y0),p.half?"#c9d6df":p.ok&&canPay(p.cost)?"#69c7ff":"#ff6a4d");
  if(p.half) return tip(""); const e = p.ok?canPay(p.cost)?null:{err:"money",cost:p.cost}:p; tip(p.ok?[`${cash(p.cost)} · ${say("m",{n:nf(p.len*METRES)})}`,[p.grade>.03&&say("grade",{n:nf(p.grade*100)}),p.joins&&say("joins",{n:p.joins})].filter(Boolean).join(" · "),e&&why(e)].filter(Boolean).join("\n"):why(p),!!e);
}
const why = r => say("e_"+r.err,{g:nf((r.grade||0)*100),h:nf((r.need||0)*METRES),c:cash(r.cost||0)});
function tip(s,bad){ P.tip.hidden = !s; P.tip.textContent = s; P.tip.classList.toggle("bad",!!bad); }
function hint(){ const k = tool?.hint?.(); P.hint.hidden = !k; P.hint.textContent = k?say(k):""; }
function ask(on){ P.ask.hidden = on===false&&!RT.ready; P.ask.firstChild.disabled = on===false; if(on===false&&!RT.ready) P.ask.hidden = true; }
const refuse = r => { toast(why(r)); }, note = s => toast(s);

// ── The bars
function bar(){
  P.tools.replaceChildren(...["view","road","doze"].map(k => button(k,say(k),() => take(k),{"aria-pressed":P.now===k}))); const o = tool?.options()||[]; P.opts.replaceChildren(...o); P.opts.hidden = !o.length; hint(); requestAnimationFrame(() => P&&document.body.style.setProperty("--pbar",P.bar.offsetHeight+"px"));
}
const clockText = () => { const m = month(), h = S.tick%DAY/HOUR; return [new Date(Date.UTC(2000+floor(m/12),m%12,1)).toLocaleDateString(lang,{month:"short",timeZone:"UTC"})+" "+(floor(m/12)+1),`${String(floor(h)).padStart(2,"0")}:${String(floor(h%1*6)*10).padStart(2,"0")}`]; };
function hud(){ const [d,t] = clockText(); P.money.textContent = free()?say("freeMode"):cash(S.money); P.date.textContent = d; P.time.textContent = t; P.undo.disabled = !(past.length&&past.at(-1).tick===S.tick); }
let speed = 1; const setSpeed = n => { speed = n; [...P.speed.children].forEach((b,i) => b.setAttribute("aria-pressed",i===n)); };

function openPage(){
  document.head.append(P.css = el("style",{textContent:CSS})); document.body.classList.add("playing"); const h = c => el("div",{className:"hud",...c});
  P.root = el("div",{id:"play"},P.top = h({id:"pTop"}),P.bar = h({id:"pBar"}),P.tip = h({id:"pTip",hidden:true}),P.hint = h({id:"pHint",role:"status",hidden:true}),P.ask = h({id:"pAsk",hidden:true}));
  P.top.append(P.money = el("b"),el("span",{},P.date = el("span"),document.createTextNode(" "),P.time = el("b")),P.speed = el("div",{className:"speed",role:"group"},...SPEEDS.map((v,i) => el("button",{on:() => setSpeed(i),title:v?say("speed",{n:v}):say("pause"),"aria-label":v?say("speed",{n:v}):say("pause"),html:v?"▸".repeat(i):svg("pause")}))),P.undo = button("undo",say("undo"),() => doUndo(),{label:false}),button("home",say("home"),() => wholeTown(),{label:false}),el("button",{textContent:say("back"),on:() => leave()}));
  P.bar.append(P.opts = el("div",{className:"row"}),P.tools = el("div",{className:"row",id:"pTools",role:"toolbar"})); P.ask.append(button("ok",say("build"),() => tool.go(),{label:false}),button("no",say("cancel"),() => tool.cancel()||ask(false),{label:false})); document.body.append(P.root);
}
const doUndo = () => { const r = undo(); if(r.ok){ tool.end(); drawPlan(); mark(null); } };
function wholeTown(){ const e = [...S.edges.values()].filter(e => !e.lock), l = e.length?e.map(e => e.p[e.p.length>>1]):[D.start||[0,0]], x = sum(l,p => p[0])/l.length, z = sum(l,p => p[1])/l.length; let r = 26; for(const p of l) r = max(r,min(150,hypot(p[0]-x,p[1]-z))); const d = r*1.7+30; fly = {t:0,a:camera.position.clone(),b:new THREE.Vector3(x+d*.35,d*.72,z+d*.75),c:ctl.target.clone(),d:new THREE.Vector3(x,0,z)}; if(still){ camera.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } }

// ── Mouse, touch and keys. A press that hardly moves is a tap; everything else belongs to the camera
let press = null, last = null, count = 0; const keys = new Set();
const L_ = [];                              // listeners, to take them away again
const listen = (t,n,f,o) => { t.addEventListener(n,f,o); L_.push([t,n,f,o]); };
function hands(){
  const c = renderer.domElement;
  listen(c,"pointerdown",e => { count++; press = count===1&&e.isPrimary&&(e.button===0||e.pointerType==="touch")?{x:e.clientX,y:e.clientY,t:performance.now(),touch:e.pointerType!=="mouse"}:null; });
  listen(c,"pointermove",e => { if(press&&hypot(e.clientX-press.x,e.clientY-press.y)>7) press = null; if(e.pointerType==="mouse"){ last = {x:e.clientX,y:e.clientY,e}; } });
  listen(window,"pointerup",e => { count = max(0,count-1); const p = press; press = null; if(!p||e.target!==c||performance.now()-p.t>700) return; const q = pointAt(e.clientX,e.clientY); if(!q) return; place(e.clientX,e.clientY); tool.tap(q,e,p.touch); }); listen(window,"pointercancel",() => { count = 0; press = null; });
  listen(c,"pointerleave",() => { last = null; }); let down = null; listen(c,"mousedown",e => { if(e.button===2) down = [e.clientX,e.clientY]; }); listen(c,"mouseup",e => { if(e.button===2&&down&&hypot(e.clientX-down[0],e.clientY-down[1])<5) step1Back(); });
  listen(window,"keydown",e => { if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if((e.ctrlKey||e.metaKey)&&k==="z"){ e.preventDefault(); return doUndo(); } if(e.ctrlKey||e.metaKey||e.altKey) return; if(k==="escape") step1Back(); else if(k===" "&&e.target.tagName!=="BUTTON"){ e.preventDefault(); setSpeed(speed?0:1); } else if("123".includes(k)) setSpeed(+k); else if("wasdqe".includes(k)) keys.add(k); }); listen(window,"keyup",e => keys.delete(e.key.toLowerCase())); listen(window,"blur",() => keys.clear());
}
const step1Back = () => { if(!tool.cancel()&&P.now!=="view") take("view"); };
const place = (x,y) => { P.tip.style.left = clamp(x,0,innerWidth-min(300,innerWidth*.8))+"px"; P.tip.style.top = clamp(y,0,innerHeight-90)+"px"; };
const F = new THREE.Vector3(), Q3 = new THREE.Vector3();
function moveCamera(dt){
  if(keys.size){ const d = camera.position.distanceTo(ctl.target)*dt*.9; F.subVectors(ctl.target,camera.position).setY(0).normalize(); Q3.set(-F.z,0,F.x); const v = new THREE.Vector3(); if(keys.has("w")) v.add(F); if(keys.has("s")) v.sub(F); if(keys.has("d")) v.add(Q3); if(keys.has("a")) v.sub(Q3); v.multiplyScalar(d); camera.position.add(v); ctl.target.add(v); const r = (keys.has("q")?1:0)-(keys.has("e")?1:0); if(r) camera.position.sub(ctl.target).applyAxisAngle(camera.up,r*dt*1.5).add(ctl.target); fly = null; }
  if(fly){ fly.t += dt/1.1; const k = smooth(0,1,fly.t); camera.position.lerpVectors(fly.a,fly.b,k); ctl.target.lerpVectors(fly.c,fly.d,k); if(fly.t>=1) fly = null; }
  const y = max(height(ctl.target.x,ctl.target.z),0); camera.position.y += (y-ctl.target.y)*min(1,dt*5); ctl.target.y += (y-ctl.target.y)*min(1,dt*5); ctl.target.x = clamp(ctl.target.x,-SIZE-20,SIZE+20); ctl.target.z = clamp(ctl.target.z,-SIZE-20,SIZE+20); ctl.update(dt); const g = max(floorAt(camera.position.x,camera.position.z),WATER)+1.4; if(camera.position.y<g) camera.position.y = g;
}

// ── Opening, one picture, leaving
let acc = 0, seen = "";
function open(o){
  back = {W,SEED,LEAF,cam:camera.position.clone(),tar:ctl.target.clone(),hour,followClock,title:document.title,wx:{...wx},goal:{...goal},dis:{...disaster},snow:U.uSnow.value,uN:U.uN.value,town:U.uTown.value,signs:U.uSigns.value,neon:U.uNeon.value,land:U.uLand.value.clone(),dirt:U.uDirt.value.clone(),clima,auto:ctl.autoRotate,mouse:{...ctl.mouseButtons},touches:{...ctl.touches},pan:ctl.screenSpacePanning,near:ctl.minDistance,zoom:ctl.zoomToCursor,fly};
  back.W.root.visible = false; newTown(o); openView(); Object.assign(U,{}); U.uTown.value = 0; U.uNeon.value = 0; U.uSigns.value = 1; U.uDirt.value.setRGB(1,1,1); clima = V.clima; U.uSnow.value = clima.snow; disaster.kind = null; disaster.power = disaster.goal = 0; for(const k in wx) wx[k] = goal[k] = 0; followClock = false; ctl.autoRotate = false; fly = null; ctl.mouseButtons = {LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.ROTATE}; ctl.touches = {ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE}; ctl.zoomToCursor = true; document.title = say("title")+" | GitCity"; sky(true);
  P = {shapes:{},now:"view"}; openPage(); hands(); past = []; take("road"); setSpeed(1); const [x,z] = D.start; ctl.target.set(x,0,z); camera.position.set(x+26,46,z+58); shadowFit(); dirty = true; hud();
}
function leave(){
  for(const [t,n,f,o] of L_) t.removeEventListener(n,f,o); L_.length = 0; keys.clear(); for(const k in P.shapes) show(k,null); P.root.remove(); P.css.remove(); document.body.classList.remove("playing"); document.body.style.removeProperty("--pbar"); closeView(); P = null; tool = null; S = D = null; past = [];
  const b = back; back = null; W = b.W; SEED = b.SEED; LEAF = b.LEAF; W.root.visible = true; camera.position.copy(b.cam); ctl.target.copy(b.tar); hour = b.hour; followClock = b.followClock; document.title = b.title; Object.assign(wx,b.wx); Object.assign(goal,b.goal); Object.assign(disaster,b.dis); U.uSnow.value = b.snow; U.uN.value = b.uN; U.uTown.value = b.town; U.uSigns.value = b.signs; U.uNeon.value = b.neon; U.uLand.value.copy(b.land); U.uDirt.value.copy(b.dirt); clima = b.clima; ctl.autoRotate = b.auto; ctl.mouseButtons = b.mouse; ctl.touches = b.touches; ctl.screenSpacePanning = b.pan; ctl.minDistance = b.near; ctl.zoomToCursor = b.zoom; fly = b.fly; applyLight.q = ""; envKey = ""; dirty = true; if(followClock) clockNow(); game = null; $("bar").querySelector("button")?.focus();
}
const sky = force => { const h = S.tick%DAY/HOUR; if(force||abs(h-hour)>.04){ hour = h; dirty = true; } };
function tick(){ S.tick++; }
function frame(raw){
  const dt = min(raw,.1); T += dt; U.uTime.value = T; renderer.info.reset(); acc = min(acc+dt*TPS*SPEEDS[speed],TPS*SPEEDS[speed]*.25+1); const t0 = performance.now(); while(acc>=1){ acc--; tick(); if(performance.now()-t0>14){ acc = min(acc,2); break; } } sky();
  moveCamera(dt); if(last&&!press){ const q = pointAt(last.x,last.y); if(q){ place(last.x,last.y); tool.move(q,last.e); } } flushView();
  shadowFit(); if(hypot(ctl.target.x-sx0,ctl.target.z-sz0)>sun.shadow.camera.right*.12){ sx0 = ctl.target.x; sz0 = ctl.target.z; dirty = true; } weatherStep(T,dt); if(dirty){ dirty = false; applyLight(); } refreshEnv(!scene.environment);
  camera.updateMatrixWorld(); dome.position.copy(camera.position); if(quality) post.render(); else { renderer.setRenderTarget(null); renderer.render(scene,camera); } hud();
}
return {open,leave,frame,run:c => eval(c)};
