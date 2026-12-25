// ───────── On foot: the town from the pavement, at the height of somebody's eyes ─────────
// Drag to look, W A S D or the arrows to walk, a tap to go there. Houses and water stop you, bridges and tunnels carry you. The clock runs on. Nothing of it is saved
LOOKS.push("#play.afoot>.hud:not(#pFoot){visibility:hidden!important}#pFoot{left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));max-width:calc(100vw - 16px);width:max-content;padding:8px 10px;display:flex;gap:8px;align-items:center}#pFoot>div{min-width:min(13rem,42vw);line-height:1.35}#pFoot b,#pFoot small{display:block}#pFoot small{opacity:.8}#pFoot button{flex:none;min-width:2.75rem;min-height:2.75rem;padding:0 10px}");
const EYE_ = .58, STRIDE = 2.1;              // eyes and steps, in units and units a second
let foot_ = null;                          // {x,z,y,a: where to look,p: up or down,to: where to go,f: angle of the lens,was: the view before,at: when the words were last set}
const afoot = () => !!foot_;
// The pavement nearest to a place, and the way the street goes there
function kerbAt(x,z){ let b = null; for(const e of S.edges.values()){ if(isRail(e)||e.lift==="under"&&ROADS[e.k].big) continue; const n = nearest(e,x,z); if(!b||n.d<b.d) b = {d:n.d,s:n.s,e}; } if(!b||b.d>40) return null;
  const e = b.e, s = clamp(b.s,min(2.6,e.len/2),max(e.len-2.6,e.len/2)), o = on(e,s), q = (x-o[0])*-o[3]+(z-o[1])*o[2]<0?-1:1, w = e.hw+ROADS[e.k].side*.66; return {x:o[0]-o[3]*w*q,z:o[1]+o[2]*w*q,a:atan2(o[2],o[3]),e,q}; }
// The ground under the feet: a road, a pavement, a deck, a lawn. was: the height before, so that nobody jumps from below a bridge onto it
function treadAt(x,z,was){ let y = null; for(const id of D.roads.near(x,z,6)){ const e = edge(id); if(isRail(e)) continue; const n = nearest(e,x,z), R = ROADS[e.k]; if(n.d>e.hw+R.side+.06) continue; const v = on(e,n.s)[4]+(n.d>e.hw?KERB:TOP); if(y===null||abs(v-was)<abs(y-was)) y = v; } const g = floorAt(x,z); if(y===null||abs(g-was)<abs(y-was)-1.2&&!isWet(x,z)) return isWet(x,z)?null:g; return y; }
const inLot = (l,x,z,m=0) => { const c = cos(l.rot), s = sin(l.rot), a = x-l.x, b = z-l.z; return abs(c*a-s*b)<l.w/2-m&&abs(s*a+c*b)<l.d/2-m; };
const wallAt = (x,z) => { for(const id of D.lots.near(x,z,1)){ const l = lot(id); if(l?.b&&l.use!=="green"&&inLot(l,x,z,.12)) return l; } return null; };
const goes = (x,z) => { const q = foot_, w = wallAt(x,z); return inside(x,z,3)&&(!w||w===wallAt(q.x,q.z))&&treadAt(x,z,q.y)!==null; };
function setFoot(x,z,a){ const k = kerbAt(x,z); if(!k) return toast(say("ca_nostreet")); const l = wallAt(x,z)||null; let turn_ = a??k.a;
  // In front of a building one stands on the other side of its street and looks at it
  if(l&&l.e===k.e.id){ const o = on(k.e,nearest(k.e,x,z).s), w = k.e.hw+ROADS[k.e.k].side*.5, s = (l.x-o[0])*-o[3]+(l.z-o[1])*o[2]<0?1:-1, side_ = l.w*.35; k.x = o[0]-o[3]*w*s+o[2]*side_; k.z = o[1]+o[2]*w*s+o[3]*side_; turn_ = atan2(l.x-k.x,l.z-k.z); }
  if(!foot_){ inspect(null); if(OV.k) setMap(OV.k); for(const p of ["books","more","why","guide",...SIDES]) if(P[p]) P[p].hidden = true; take("foot"); foot_ = {was:{p:camera.position.clone(),t:ctl.target.clone(),n:camera.near}}; if(!P.foot){ P.foot = el("div",{id:"pFoot",className:"hud"}); P.root.append(P.foot); } P.foot.hidden = false; P.root.classList.add("afoot"); SHOOT.lead = true; ctl.enabled = false; fly = null; camera.near = .16; }
  Object.assign(foot_,{x:k.x,z:k.z,y:treadAt(k.x,k.z,on(k.e,nearest(k.e,k.x,k.z).s)[4])??floorAt(k.x,k.z),a:turn_,p:l?.14:.03,to:null,f:innerWidth<innerHeight?66:54,at:0}); setLens(foot_.f); drawFoot(true); stepFoot(0); }
function offFoot(){ if(!foot_) return; const w = foot_.was, x = foot_.x, z = foot_.z; foot_ = null; SHOOT.lead = false; ctl.enabled = true; camera.near = w.n; setLens(FOV0); if(P?.root){ P.root.classList.remove("afoot"); if(P.foot) P.foot.hidden = true; }
  // Back in the air above the place where the walk ended, turned as before
  if(S){ const d = w.p.clone().sub(w.t), y = max(height(x,z),0); if(d.length()>140) d.setLength(140); ctl.target.set(x,y,z); camera.position.copy(ctl.target).add(d); dirty = true; } }
function stepFoot(dt){
  const q = foot_, k = n => keys.has(n)?1:0, turn_ = k("q")+k("arrowleft")-k("e")-k("arrowright"), on_ = k("w")+k("arrowup")-k("s")-k("arrowdown"), side_ = k("d")-k("a"); q.a += turn_*dt*1.7; let u = sin(q.a)*on_-cos(q.a)*side_, v = cos(q.a)*on_+sin(q.a)*side_, n = hypot(u,v);
  if(n) q.to = null; else if(q.to){ u = q.to[0]-q.x; v = q.to[1]-q.z; n = hypot(u,v); if(n<.15){ q.to = null; n = 0; } }
  if(n&&dt){ const s = min(q.to?n:1e9,STRIDE*(q.to?1.5:1)*min(dt,.1)), a = u/n*s, b = v/n*s, x = q.x, z = q.z; if(goes(x+a,z+b)){ q.x += a; q.z += b; } else if(abs(a)>1e-4&&goes(x+a,z)) q.x += a; else if(abs(b)>1e-4&&goes(x,z+b)) q.z += b; else q.to = null; q.w = (q.w||0)+s; }
  const y = treadAt(q.x,q.z,q.y)??q.y; q.y += (y-q.y)*(dt?min(1,dt*9):1); const h = q.y+EYE_+(still?0:sin((q.w||0)*7)*.006), c = cos(q.p); camera.position.set(q.x,h,q.z); ctl.target.set(q.x+sin(q.a)*c*12,h+sin(q.p)*12,q.z+cos(q.a)*c*12); dirty = true; if(performance.now()-q.at>300) drawFoot(); }
EYES.push(dt => { if(foot_) stepFoot(dt); });
// What stands in front of the eyes, as far as a street is wide
const facing = () => { const q = foot_; for(let d=.8;d<26;d+=.7){ const x = q.x+sin(q.a)*d, z = q.z+cos(q.a)*d; for(const id of D.lots.near(x,z,1)){ const l = lot(id); if(l?.b&&inLot(l,x,z)) return l; } } return null; };
function tellLot(l){ const b = l.b, o = []; if(!up(l)) return say("building_"); if(b.r){ o.push(say("ft_live",{n:nf(b.r)})); const t = [...b.to].sort((x,y) => y[1]-x[1])[0], w = t&&lot(t[0]); if(t) o.push(say("ft_most",{k:w?.b?nameLot(w):say("go_outside")})); } if(b.n) o.push(say("ft_staff",{n:nf(b.n)})); return o.join(" · "); }
function drawFoot(all){ const q = foot_; if(!q||!P.foot) return; q.at = performance.now(); const l = facing(), k = kerbAt(q.x,q.z), road = k?k.e.name||say("k_"+k.e.k):"", a = l?nameLot(l):road, b = l?[tellLot(l),k?.e.name].filter(Boolean).join(" · "):S.name||"";
  if(all||!P.foot.firstChild) P.foot.replaceChildren(el("div",{},el("b",{}),el("small",{})),el("button",{className:"run",on:() => { setSpeed(speed?0:1); drawFoot(); }}),el("button",{textContent:say("ca_picture"),on:savePicture}),el("button",{html:svg("no"),"aria-label":say("close"),on:() => take("view")}));
  const [t,s] = P.foot.firstChild.children, r = P.foot.children[1], v = say(speed?"ca_pause":"ca_run"); q.told ||= performance.now(); const sub = performance.now()-q.told<6000?say("ft_how"):b; if(t.textContent!==a) t.textContent = a; if(s.textContent!==sub) s.textContent = sub; if(r.textContent!==v) r.textContent = v; }
TOOLS.foot = {walks:true,start(){},options:() => [],move(){},tap(q){ if(foot_&&hypot(q.x-foot_.x,q.z-foot_.z)<90) foot_.to = [q.x,q.z]; },cancel(){ if(!foot_) return false; take("view"); return true; },key(k){ if(foot_&&k.startsWith("arrow")){ keys.add(k); return true; } return false; },end(){ offFoot(); }};
// Looking about: one finger or the mouse. Two fingers and the wheel change the lens
const lookers = new Map(); let pinch_ = 0;
EYES.push(() => { if(!foot_||foot_.heard) return; foot_.heard = true; if(P.footHears) return; P.footHears = true; const c = renderer.domElement;
  listen(c,"pointerdown",e => { if(foot_) lookers.set(e.pointerId,[e.clientX,e.clientY]); }); for(const n of ["pointerup","pointercancel"]) listen(window,n,e => { lookers.delete(e.pointerId); pinch_ = 0; });
  listen(c,"pointermove",e => { const p = lookers.get(e.pointerId); if(!foot_||!p) return; const k = camera.fov*PI/180/innerHeight; if(lookers.size===1){ foot_.a += (e.clientX-p[0])*k; foot_.p = clamp(foot_.p+(e.clientY-p[1])*k,-1.1,1.25); } p[0] = e.clientX; p[1] = e.clientY; if(lookers.size===2){ const [a,b] = [...lookers.values()], d = hypot(a[0]-b[0],a[1]-b[1]); if(pinch_>9) setLens(clamp(camera.fov*pinch_/max(9,d),14,80)); pinch_ = d; } });
  listen(c,"wheel",e => { if(foot_) setLens(clamp(camera.fov*exp(clamp(e.deltaY,-120,120)*.0012),14,80)); },{passive:true}); });
ENTRIES.push(["ft_title",() => { P.more.hidden = true; const V_ = ctl.target.clone().sub(camera.position); const k = kerbAt(ctl.target.x,ctl.target.z), a = k&&(sin(k.a)*V_.x+cos(k.a)*V_.z<0?k.a+PI:k.a); setFoot(k?.x??ctl.target.x,k?.z??ctl.target.z,a); }]);
INFO.push(l => up(l)&&l.e?[el("button",{className:"wide",textContent:say("ft_here"),on:() => setFoot(l.x,l.z)})]:[]); CLOSED.push(() => { offFoot(); lookers.clear(); P && (P.footHears = false); });
