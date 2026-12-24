// ───────── Hands on the town: camera, tools, panels ─────────
const ICON = {   // drawn on a 24 x 24 field
  out:'<path d="M12 15V4M8 8l4-4 4 4M5 14v6h14v-6"/>', zone:'<path d="M4 20V11l5-4 5 4v9zM14 20V4h6v16M7 20v-4h4v4"/>', view:'<path d="M5 3l6 16 2.4-6.6L20 10z"/>', road:'<path d="M8 21L10.5 3h3L16 21M12 6v2m0 3v2m0 3v3"/>', doze:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6m4-6v6"/>', undo:'<path d="M9 5L4 10l5 5M4 10h10a6 6 0 010 12h-3"/>', home:'<path d="M3 12l9-8 9 8M6 10v10h12V10"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', pause:'<path d="M8 5v14M16 5v14"/>', ok:'<path d="M4 13l5 5L20 6"/>', no:'<path d="M6 6l12 12M18 6L6 18"/>', up:'<path d="M6 15l6-6 6 6"/>', down:'<path d="M6 9l6 6 6-6"/>'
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
#play .chip{width:.95rem;height:.95rem;border-radius:3px;display:inline-block}#play .plus{color:#9fd68a;font-size:.8125rem}#play .minus{color:#ff9d86;font-size:.8125rem}
#pAsks{display:flex;gap:4px;height:2.2rem;align-items:flex-end}#pAsks button{min-width:.85rem;width:.85rem;min-height:0;height:100%;padding:0;border-radius:3px;align-items:flex-end;overflow:hidden;background:#ffffff1c}#pAsks i{display:block;width:100%}
#play .side{right:var(--gap);top:calc(max(10px,env(safe-area-inset-top)) + 3.6rem);width:min(19rem,calc(100vw - 20px));max-height:calc(100dvh - var(--pbar,8rem) - 6rem);overflow:auto;padding:12px 14px}#play .side h2{margin:0 2.4rem 4px 0;font-size:1rem}#play .side p{margin:4px 0}
#play .x{position:absolute;right:6px;top:6px;min-width:2.2rem;min-height:2.2rem;padding:0;background:none}#play .line{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:3px 0;font-variant-numeric:tabular-nums}#play .line input{flex:1;min-width:0}#play .dim{color:var(--dim)}#play p.good,#play .line.good b{color:#9fd68a}
#play div.bad{background:#5c1f1b99;border-radius:8px;padding:8px 10px;margin:6px 0;display:grid;gap:4px}#play p.bad{color:#ffb09c}#play .side .row{display:flex;gap:6px;margin-top:8px}#play table{width:100%;border-collapse:collapse;font-size:.75rem;font-variant-numeric:tabular-nums}#play th{text-align:left;font-weight:400;padding:3px 4px 3px 0}#play td{text-align:right;padding:3px 0 3px 6px}#play tr:first-child td{color:var(--dim)}#play tr:last-child{border-top:1px solid #ffffff33;font-weight:700}
#pGuide{left:var(--gap);top:calc(var(--ptop,3.6rem) + 18px);width:min(17rem,calc(100vw - 20px));padding:9px 12px}#pGuide p{margin:4px 0}#pGuide .row{display:flex;gap:6px}#play .wide{width:100%;margin-top:6px}#play input[type=text]{flex:1;min-width:0;min-height:2.4rem;border-radius:8px;border:1px solid #ffffff40;background:#0d141b;color:#fff;padding:0 10px;font:inherit}
#play.menu>.hud{visibility:hidden}#pMenu{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;overflow:auto;padding:12px;background:#0b1118a8;pointer-events:auto}#pMenu[hidden]{display:none}#pMenu .box{position:relative;width:min(46rem,100%);padding:16px 18px}#pMenu header{display:flex;justify-content:space-between;align-items:center;gap:10px}#pMenu h2{margin:0;font-size:1.3rem}#pMenu h3{margin:14px 0 6px;font-size:.9375rem}#pMenu p{margin:6px 0}
#pMenu .towns{display:grid;gap:5px;max-height:15rem;overflow:auto}#pMenu .town{display:flex;gap:5px}#pMenu .go{flex:1;flex-direction:column;align-items:flex-start;gap:0;padding:6px 12px;text-align:left;white-space:normal}#pMenu .go span{font-weight:400}#pMenu small{font-weight:400;opacity:.7;font-size:.75rem}
#pVeil{position:absolute;inset:0;display:grid;place-items:center;background:#0b1118a8;pointer-events:auto;z-index:4}#pVeil[hidden]{display:none}#play #pVeil .hud{position:relative;width:min(24rem,calc(100vw - 24px));padding:14px 16px}#pVeil h2{margin:0;font-size:1.0625rem}#pVeil .col{display:grid;gap:6px;margin-top:10px}#pVeil .busy{opacity:.6}#pVeil .main{background:var(--ac);color:#141d26}#pVeil .risk{color:#ffb4a8}#pMenu .maps{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}#pMenu .maps button{flex-direction:column;align-items:flex-start;padding:6px;gap:2px;white-space:normal;text-align:left}#play #pMenu canvas{position:static;width:100%;height:auto;border-radius:6px}#play .pick{display:flex;flex-wrap:wrap;gap:5px}#pMenu .main{background:var(--ac);color:#141d26;min-width:8rem;font-size:1rem}#pMenu summary{cursor:pointer;padding:8px 0}
@media(max-width:35em){#pMenu .maps{grid-template-columns:repeat(2,minmax(0,1fr))}#pMenu .box{padding:12px}#pTop .speed button{min-width:1.8rem;padding:0 3px}#pTop .speed{gap:3px}#play #pTop button{min-height:2.2rem;min-width:2.1rem}#pTop #pAsks button{min-width:.85rem!important}#play .side{top:auto;bottom:calc(var(--pbar,8rem) + 18px);left:10px;right:10px;width:auto;max-height:46dvh}#pTop{gap:3px 9px;padding:6px 9px}#pBar{width:calc(100vw - 16px)}#pHint{max-width:calc(100vw - 9.5rem);left:var(--gap);transform:none}#pTop [data-k=home]{display:none}}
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

// ── The bars
function bar(){
  P.tools.replaceChildren(...["view","road","zone","doze"].map(k => button(k,say(k),() => take(k),{"aria-pressed":P.now===k}))); const o = tool?.options()||[]; P.opts.replaceChildren(...o); P.opts.hidden = !o.length; hint(); requestAnimationFrame(() => P&&measure());
}
const measure = () => { for(const [k,e] of [["--pbar",P.bar],["--ptop",P.top]]) if(e.offsetHeight) document.body.style.setProperty(k,e.offsetHeight+"px"); };
const clockText = () => { const m = month(), h = S.tick%DAY/HOUR; return [say("when",{m:new Date(Date.UTC(2000,m%12,1)).toLocaleDateString(lang,{month:"short",timeZone:"UTC"}),y:floor(m/12)+1}),`${String(floor(h)).padStart(2,"0")}:${String(floor(h%1*6)*10).padStart(2,"0")}`]; };
function hud(){ const [d,t] = clockText(); P.money.textContent = free()?say("freeMode"):cash(S.money/100); P.date.textContent = d; P.time.textContent = t; P.undo.disabled = !(past.length&&past.at(-1).tick===S.tick); }
let speed = 1; const setSpeed = n => { speed = n; [...P.speed.children].forEach((b,i) => b.setAttribute("aria-pressed",i===n)); };

function openPage(){
  document.head.append(P.css = el("style",{textContent:CSS})); document.body.classList.add("playing"); const h = c => el("div",{className:"hud",...c});
  P.root = el("div",{id:"play"},P.top = h({id:"pTop",hidden:true}),P.bar = h({id:"pBar",hidden:true}),P.tip = h({id:"pTip",hidden:true}),P.hint = h({id:"pHint",role:"status",hidden:true}),P.ask = h({id:"pAsk",hidden:true}),P.info = h({className:"hud side",hidden:true}),P.books = h({className:"hud side",hidden:true}),P.why = h({className:"hud side",hidden:true}),P.more = h({className:"hud side",hidden:true}),P.guide = h({id:"pGuide",hidden:true}),P.menu = el("div",{id:"pMenu",hidden:true}),P.veil = el("div",{id:"pVeil",hidden:true}));
  P.top.append(P.wallet = el("button",{title:say("accounts"),on:() => { P.books.hidden = !P.books.hidden; if(!P.books.hidden){ inspect(null); drawBooks(); } }},P.money = el("b"),P.net = el("span")),el("span",{title:say("population")},document.createTextNode("⌂ "),P.pop = el("b")),P.asks = el("div",{id:"pAsks"},...ASKS.map(([k]) => el("button",{on:() => { asked = asked===k?null:k; P.why.hidden = !asked; if(asked) drawWhy(); }},el("i")))),el("span",{},P.date = el("span"),document.createTextNode(" "),P.time = el("b")),P.speed = el("div",{className:"speed",role:"group"},...SPEEDS.map((v,i) => el("button",{on:() => setSpeed(i),title:v?say("speed",{n:v}):say("pause"),"aria-label":v?say("speed",{n:v}):say("pause"),html:v?"▸".repeat(i):svg("pause")}))),P.undo = button("undo",say("undo"),() => doUndo(),{label:false}),button("home",say("home"),() => wholeTown(),{label:false,"data-k":"home"}),button("menu",say("menu"),() => { P.more.hidden = !P.more.hidden; if(!P.more.hidden){ inspect(null); drawMore(); } },{label:false}),P.saved = el("span",{className:"minus",hidden:true}));
  P.bar.append(P.opts = el("div",{className:"row"}),P.tools = el("div",{className:"row",id:"pTools",role:"toolbar"})); P.ask.append(button("ok",say("build"),() => tool.go(),{label:false}),button("no",say("cancel"),() => tool.cancel()||ask(false),{label:false})); document.body.append(P.root); P.sizes = new ResizeObserver(() => P&&measure()); P.sizes.observe(P.top); P.sizes.observe(P.bar);
}
const doUndo = () => { const r = undo(); if(r.ok){ tool.end(); drawPlan(); mark(null); } };
function wholeTown(){ const e = [...S.edges.values()].filter(e => !e.lock), l = e.length?e.map(e => e.p[e.p.length>>1]):[S.start||[0,0]], x = sum(l,p => p[0])/l.length, z = sum(l,p => p[1])/l.length; let r = 26; for(const p of l) r = max(r,min(150,hypot(p[0]-x,p[1]-z))); const d = r*1.7+30; fly = {t:0,a:camera.position.clone(),b:new THREE.Vector3(x+d*.35,d*.72,z+d*.75),c:ctl.target.clone(),d:new THREE.Vector3(x,0,z)}; if(still){ camera.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } }

// ── Mouse, touch and keys. A press that hardly moves is a tap; everything else belongs to the camera
let press = null, last = null, fingers = 0, stroke = false; const keys = new Set();
const L_ = [];                              // listeners, to take them away again
const listen = (t,n,f,o) => { t.addEventListener(n,f,o); L_.push([t,n,f,o]); };
function hands(){
  const c = renderer.domElement;
  listen(c,"pointerdown",e => { fingers++; if(fingers>1&&stroke){ stroke = false; tool.cancel(); } if(tool.paints&&fingers===1&&(e.button===0||e.pointerType==="touch")){ const q = pointAt(e.clientX,e.clientY); if(q){ stroke = true; place(e.clientX,e.clientY); tool.move(q,e,true); } return; } press = fingers===1&&e.isPrimary&&(e.button===0||e.pointerType==="touch")?{x:e.clientX,y:e.clientY,t:e.timeStamp,touch:e.pointerType!=="mouse"}:null; });
  listen(c,"pointermove",e => { if(stroke){ const q = pointAt(e.clientX,e.clientY); if(q){ place(e.clientX,e.clientY); tool.move(q,e,true); } if(e.pointerType==="mouse") last = {x:e.clientX,y:e.clientY,e}; return; } if(press&&hypot(e.clientX-press.x,e.clientY-press.y)>7) press = null; if(e.pointerType==="mouse"){ last = {x:e.clientX,y:e.clientY,e}; } });
  listen(window,"pointerup",e => { fingers = max(0,fingers-1); if(stroke){ stroke = false; tool.drop(); if(e.pointerType!=="mouse") tip(""); return; } const p = press; press = null; if(!p||e.target!==c||p.touch&&e.timeStamp-p.t>700) return; const q = pointAt(e.clientX,e.clientY); if(!q) return; place(e.clientX,e.clientY); tool.tap(q,e,p.touch); }); listen(window,"pointercancel",() => { fingers = 0; press = null; if(stroke){ stroke = false; tool.cancel(); } });
  listen(c,"pointerleave",() => { last = null; }); let down = null; listen(c,"mousedown",e => { if(e.button===2) down = [e.clientX,e.clientY]; }); listen(c,"mouseup",e => { if(e.button===2&&down&&hypot(e.clientX-down[0],e.clientY-down[1])<5) step1Back(); });
  listen(window,"keydown",e => { if(!S||!P.menu.hidden||!P.veil.hidden||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if((e.ctrlKey||e.metaKey)&&k==="z"){ e.preventDefault(); return doUndo(); } if(e.ctrlKey||e.metaKey||e.altKey) return; if(k==="escape") step1Back(); else if(k===" "&&e.target.tagName!=="BUTTON"){ e.preventDefault(); setSpeed(speed?0:1); } else if("123".includes(k)) setSpeed(+k); else if("wasdqe".includes(k)) keys.add(k); }); listen(window,"keyup",e => keys.delete(e.key.toLowerCase())); listen(window,"blur",() => keys.clear()); listen(document,"visibilitychange",() => { if(document.hidden&&S&&slot) save_(); }); listen(window,"beforeunload",e => { if(S&&!dropped&&unsaved()&&(trouble_||!slot)) e.preventDefault(); }); listen(window,"resize",() => S&&bar());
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
// What GitCity looked like is kept, and given back when the game is left. While the menu is open for the first time, the town of GitCity goes on behind it
function open(o){
  back = {W,SEED,LEAF,cam:camera.position.clone(),tar:ctl.target.clone(),hour,followClock,title:document.title,wx:{...wx},goal:{...goal},dis:{...disaster},snow:U.uSnow.value,uN:U.uN.value,town:U.uTown.value,signs:U.uSigns.value,neon:U.uNeon.value,land:U.uLand.value.clone(),dirt:U.uDirt.value.clone(),clima,anim,auto:ctl.autoRotate,mouse:{...ctl.mouseButtons},touches:{...ctl.touches},pan:ctl.screenSpacePanning,near:ctl.minDistance,zoom:ctl.zoomToCursor,fly};
  P = {shapes:{},now:"view"}; openPage(); hands(); if(o) begin(null,o); else openMenu();
}
// A town: d as saved, or a new one as wished
function begin(d,o){
  if(S) endTown(); era++; slot = null; dropped = killed = false; dirtyAt = 0; savedTick = -1; trouble_ = ""; if(d) unpack(d); else newTown(o); back.W.root.visible = false; anim = null; openView(); U.uTown.value = 0; U.uNeon.value = 0; U.uSigns.value = 1; U.uDirt.value.setRGB(1,1,1); clima = V.clima; U.uSnow.value = clima.snow; disaster.kind = null; disaster.power = disaster.goal = 0; monthSeen = month(); drawSeason(); for(const k in wx) wx[k] = goal[k]; followClock = false; ctl.autoRotate = false; fly = null; ctl.mouseButtons = {LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.ROTATE}; ctl.touches = {ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE}; ctl.zoomToCursor = true; sky(true);
  document.title = `${S.name||say("title")} | GitCity`; past = []; P.top.hidden = P.bar.hidden = false; closeMenu(); take(d?"view":"road"); setSpeed(1); const [x,z] = S.start; ctl.target.set(x,0,z); camera.position.set(x+26,46,z+58); if(d){ wholeTown(); if(fly){ camera.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } } shadowFit(); dirty = true; acc = 0; lastAuto = performance.now(); savedNote(); hud(); drawGuide();
}
function endTown(){ tool?.end(); for(const k in P.shapes) show(k,null); P.shapes = {}; closeView(); S = D = null; past = []; asked = null; shown_ = null; for(const k of ["info","books","why","more","guide","ask","tip","hint"]) P[k].hidden = true; }
async function leave(){
  if(!await parting()||!P) return; for(const [t,n,f,o] of L_) t.removeEventListener(n,f,o); L_.length = 0; keys.clear(); if(S) endTown(); P.sizes.disconnect(); P.root.remove(); P.css.remove(); document.body.classList.remove("playing"); for(const k of ["--pbar","--ptop"]) document.body.style.removeProperty(k); P = null; tool = null; slot = null; (await db?.catch(() => null))?.close(); db = null;
  const b = back; back = null; W = b.W; SEED = b.SEED; LEAF = b.LEAF; W.root.visible = true; camera.position.copy(b.cam); ctl.target.copy(b.tar); hour = b.hour; followClock = b.followClock; document.title = b.title; Object.assign(wx,b.wx); Object.assign(goal,b.goal); Object.assign(disaster,b.dis); U.uSnow.value = b.snow; U.uN.value = b.uN; U.uTown.value = b.town; U.uSigns.value = b.signs; U.uNeon.value = b.neon; U.uLand.value.copy(b.land); U.uDirt.value.copy(b.dirt); clima = b.clima; anim = b.anim; ctl.autoRotate = b.auto; ctl.mouseButtons = b.mouse; ctl.touches = b.touches; ctl.screenSpacePanning = b.pan; ctl.minDistance = b.near; ctl.zoomToCursor = b.zoom; fly = b.fly; applyLight.q = ""; envKey = ""; dirty = true; if(followClock) clockNow(); game = null; $("playBtn").focus();
}
const sky = force => { const h = S.tick%DAY/HOUR; if(force||abs(h-hour)>.04){ hour = h; dirty = true; } };
function frame(raw){
  if(!S) return step(min(raw,.1),min(raw,1.5)); autosave();
  const dt = min(raw,.1); T += dt; U.uTime.value = T; renderer.info.reset(); const go = P.menu.hidden&&P.veil.hidden?SPEEDS[speed]:0; acc = min(acc+dt*TPS*go,TPS*go*.25+1); const t0 = performance.now(); while(acc>=1){ acc--; tick(); if(performance.now()-t0>14){ acc = min(acc,2); break; } } sky();
  moveCamera(dt); if(last&&!press&&!stroke&&P.menu.hidden){ const q = pointAt(last.x,last.y); if(q){ place(last.x,last.y); tool.move(q,last.e); } } flushView();
  shadowFit(); if(hypot(ctl.target.x-sx0,ctl.target.z-sz0)>sun.shadow.camera.right*.12){ sx0 = ctl.target.x; sz0 = ctl.target.z; dirty = true; } drawSeason(); weatherStep(T,dt); if(dirty){ dirty = false; applyLight(); } refreshEnv(!scene.environment);
  drawLife(speed?clamp(acc,0,1):0); drawZones(); panels(); camera.updateMatrixWorld(); dome.position.copy(camera.position); if(quality) post.render(); else { renderer.setRenderTarget(null); renderer.render(scene,camera); } hud();
}
return {open,leave,frame,run:c => eval(c)};
