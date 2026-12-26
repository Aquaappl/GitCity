// ───────── Post-processing: ambient occlusion, cloud shadows, mist, bloom, depth of field, grading ─────────
const post = (() => {
  const cam = new THREE.OrthographicCamera(-1,1,1,-1,0,1), sc = new THREE.Scene(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2,2)); tri.frustumCulled = false; sc.add(tri);
  const V = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", mat = (f,u) => new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false}), T_ = () => ({value:null}), px = {value:new THREE.Vector2()};
  let rt, ao, ds = [];
  const aoM = mat(`varying vec2 v;uniform sampler2D D;uniform mat4 ip;uniform vec2 px;uniform float sc;
    vec3 P(vec2 u){vec4 q=ip*vec4(vec3(u,texture2D(D,u).x)*2.-1.,1.);return q.xyz/q.w;}
    void main(){vec3 p=P(v);float d0=-p.z;if(d0>900.){gl_FragColor=vec4(1.);return;}
      vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float r=sc*2.6/d0,o=0.,w=0.,rot=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
      for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,g=float(i)*2.4+rot;vec2 q=vec2(cos(g)*px.x/px.y,sin(g))*r*sqrt(f);vec3 s=P(v+q)-p;float l=length(s);o+=max(0.,dot(s,n)/(l+.001)-.08)*smoothstep(7.,1.5,l);w+=1.;}
      float A=clamp(1.-1.75*o/w,0.,1.);gl_FragColor=vec4(mix(A,1.,smoothstep(250.,620.,d0)),0.,0.,1.);}`,{D:T_(),ip:{value:null},px:{value:new THREE.Vector2()},sc:{value:1}});
  const dn = mat("varying vec2 v;uniform sampler2D A;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(A,v).rgb*4.;c+=texture2D(A,v+px*vec2(1.,1.)).rgb+texture2D(A,v+px*vec2(-1.,1.)).rgb+texture2D(A,v+px*vec2(1.,-1.)).rgb+texture2D(A,v-px).rgb;c/=8.;c=min(c,vec3(12.));gl_FragColor=vec4(c,1.);}",{A:T_(),px,th:{value:0}});
  const out = mat(`varying vec2 v;uniform sampler2D A,D,O,B0,B1,B2,B3,B4;uniform vec2 px,opx;uniform float foc,nr,fr,bl,dof,ex,mist,shade,t,cover;uniform mat4 ivp;uniform vec3 hor;
    float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
    float Z(vec2 u){float d=texture2D(D,u).x*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}
    void main(){float z=Z(v);vec3 c=texture2D(A,v).rgb;float o=0.,w=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){vec2 u=v+(vec2(float(x),float(y))-.5)*opx;float k=1./(1.+abs(Z(u)-z)*.6);o+=texture2D(O,u).x*k;w+=k;}
      c*=mix(vec3(.10,.12,.2),vec3(1.),o/w);
      if(z<1500.){vec4 q=ivp*vec4(vec3(v,texture2D(D,v).x)*2.-1.,1.);vec3 w3=q.xyz/q.w;
        if(shade>.01){vec2 p=(w3.xz+w3.y*.6)*.0052+t*vec2(.014,.006);float f=vn(p)*.6+vn(p*2.3+4.)*.28+vn(p*5.1)*.12;c*=1.-shade*smoothstep(.56-cover*.35,.7-cover*.3,f)*smoothstep(1500.,500.,z);}
        if(mist>.01){float m=mist*exp(-max(w3.y,0.)/(9.+8.*vn(w3.xz*.012+t*.02)))*(1.-exp(-z*.0055))*(.55+.75*vn(w3.xz*.009-t*.012));c=mix(c,hor*1.08,clamp(m,0.,.92));}}
      float cc=dof*smoothstep(.14,.95,abs(z-foc)/foc)*step(z,1700.);vec3 b0=texture2D(B0,v).rgb,b1=texture2D(B1,v).rgb;c=mix(c,mix(b0,b1,smoothstep(.5,1.,cc)*.7),min(cc*1.5,1.)*.85);
      vec3 g=max(b0-1.,0.)*.4+max(b1-.85,0.)*.6+max(texture2D(B2,v).rgb-.6,0.)*.7+max(texture2D(B3,v).rgb-.45,0.)*.7+max(texture2D(B4,v).rgb-.4,0.)*.6;c+=g*bl;c*=ex;
      float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.1),0.);vec2 q=v-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      {vec3 g_=pow(max(gl_FragColor.rgb,0.),vec3(1./2.2));g_=mix(g_,g_*g_*(3.-2.*g_),.12);float y_=dot(g_,vec3(.2126,.7152,.0722));g_=mix(vec3(y_),g_,.92);g_*=mix(vec3(.97,.995,1.03),vec3(1.025,1.,.965),smoothstep(.15,.75,y_));gl_FragColor.rgb=pow(max(g_,0.),vec3(2.2));}
      #include <colorspace_fragment>
    }`,{A:T_(),D:T_(),O:T_(),B0:T_(),B1:T_(),B2:T_(),B3:T_(),B4:T_(),px,opx:{value:new THREE.Vector2()},foc:{value:100},nr:{value:1.5},fr:{value:2600},bl:{value:1},dof:{value:1},ex:{value:1},mist,shade,t:U.uTime,cover:skyU.cover,hor:skyU.hor,ivp:{value:new THREE.Matrix4()}});
  const pass = (m,t) => { tri.material = m; renderer.setRenderTarget(t); renderer.render(sc,cam); };
  return {size(w,h,q){ if(rt){ rt.dispose(); ao.dispose(); ds.forEach(d => d.dispose()); } const O = {type:THREE.HalfFloatType}; rt = new THREE.WebGLRenderTarget(w,h,{...O,samples:4}); rt.depthTexture = new THREE.DepthTexture(w,h,THREE.UnsignedIntType); const k = q>1?1:2; ao = new THREE.WebGLRenderTarget(floor(w/k),floor(h/k),{depthBuffer:false}); ds = [2,4,8,16,32].map(k => new THREE.WebGLRenderTarget(max(1,floor(w/k)),max(1,floor(h/k)),{...O,depthBuffer:false})); },
    render(){ renderer.setRenderTarget(rt); renderer.render(scene,camera); const sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
      aoM.uniforms.D.value = rt.depthTexture; aoM.uniforms.ip.value = camera.projectionMatrixInverse; aoM.uniforms.px.value.set(1/ao.width,1/ao.height); aoM.uniforms.sc.value = .5/Math.tan(camera.fov*PI/360); pass(aoM,ao);
      let a = rt; for(const d of ds){ dn.uniforms.A.value = a.texture; px.value.set(1/a.width,1/a.height); pass(dn,d); a = d; }
      const u = out.uniforms; u.A.value = rt.texture; u.D.value = rt.depthTexture; u.O.value = ao.texture; ds.forEach((d,i) => u["B"+i].value = d.texture); u.opx.value.set(1/ao.width,1/ao.height); u.foc.value = camera.position.distanceTo(ctl.target); u.ivp.value.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).invert(); u.nr.value = camera.near; u.bl.value = .35+lampU.value*.75; u.dof.value = clamp(.5-u.foc.value/70,0,.4); pass(out,null); renderer.shadowMap.needsUpdate = sh; }};
})();

// ───────── Commits → growth ─────────
let user = "octocat", history_ = [], total = 0, extra = 0, streak = 0, idle = 0, recent = 0, yearly = 0, sampleData = false, T = 0, anim = null, shown = 0, whole = 0, quality = innerWidth<700?1:2, autoQ = true;
const dayNo = s => { const [y,m,d] = s.split("-").map(Number); return Date.UTC(y,m-1,d)/864e5; }, today = () => { const t = new Date(); return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5; };
const damage = gap => { let v = 0; for(let i=0;i<DAMAGE.length;i++) if(gap>=DAMAGE[i][0]){ const [d,p] = DAMAGE[i], n = DAMAGE[i+1]; v = n?lerp(p,n[1],min(1,(gap-d)/(n[0]-d))):p; } return v; };
// Replay the whole history: a gap of a week or more costs progress, and commits after it count double until the loss is made good
let progress = {g:0,debt:0,loss:0};
function tally(day){                                        // up to today, or as it was on an earlier day
  let g = 0, debt = 0, last = null; const hit = gap => { const v = damage(gap); if(v){ const l = g*v; g -= l; debt += l; } return v; }, add = n => { const b = min(n,debt); g += n+b; debt -= b; };
  for(const [d,n] of history_){ if(d>day) break; if(last!==null) hit(d-last); add(n); last = d; } const gap = day===undefined?curIdle():last===null?0:day-last; let loss = 0; if(extra&&day===undefined){ if(damage(gap)) hit(gap); add(extra); if($("ix").value!=="auto") loss = hit(gap); } else loss = hit(gap); progress = {g,debt,loss};
}
// Commits that count for a town after n more of them. A finished town loses its share too, however many commits are left over
const need = C => NEED[C.diff], effective = (C,n=0) => { const b = min(n,progress.debt), g = progress.g+n+b, s = g+progress.debt-b; return s>0?min(s,need(C))*g/s:0; };
const step_ = g => g<=0?0:max(1,floor(W.CAP*min(1,(g/need(W.C))**.8+1e-9))), target = () => step_(effective(W.C)), toCommits = n => need(W.C)*(n/W.CAP)**1.25;
const missing = at => { const goal_ = toCommits(at); let lo = 0, hi = 1; while(effective(W.C,hi)<goal_&&hi<1e6) hi *= 2; while(hi-lo>1){ const m = floor((lo+hi)/2); effective(W.C,m)<goal_?lo = m:hi = m; } return hi; }, width = () => max(1,target()*.012);
function sample(){ const t = new Date(), days = []; for(let i=0;i<760;i++){ const c = i<8?2+floor(hash(i,70)*7):hash(i,71)<.36?0:1+floor(hash(i,72)**2*10)+(hash(i,73)<.2?7:0); if(c){ const d = new Date(t.getFullYear(),t.getMonth(),t.getDate()-i); days.push([`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`,c]); } } return {user:"octocat",days:days.reverse(),sample:true}; }
let copyDay = null, readDay = 0;                                         // the day of the copy that is shown when loading fails
// The days as [day number, contributions] in order, or null if this is no history. No day at all is a history; a single broken row spoils the file, because a town with days missing would look like a loss
const dayOf = s => { if(typeof s!=="string"||!/^\d{4}-\d\d?-\d\d?$/.test(s)) return NaN; const n = dayNo(s), t = new Date(n*864e5); return t.getUTCMonth()+1===+s.split("-")[1]?n:NaN; };
const readDays = d => { if(!Array.isArray(d?.days)) return null; const rows = d.days.map(x => Array.isArray(x)&&Number.isSafeInteger(x[1])&&x[1]>=0?[dayOf(x[0]),x[1]]:[NaN]); return rows.some(x => isNaN(x[0]))?null:rows.filter(x => x[1]).sort((a,b) => a[0]-b[0]); };
// The last good copy, kept apart for every folder: other projects can share the origin
const copyKey = "town-data:"+(location.pathname||"").replace(/[^/]*$/,""), copy = () => { try{ const c = JSON.parse(read(copyKey)); return readDays(c)&&Number.isSafeInteger(c.day)?c:null; }catch(e){ return null; } };
// Without a published data.json there is a sample town, if there never was another. If the file cannot be read, the last good copy, or a message
async function fetchData(){ if(location.protocol==="file:") return sample(); try{ const r = await fetch("data.json",{cache:"no-cache"}); if(r.status===404) return copy()?null:sample(); const d = r.ok&&await r.json(); return readDays(d)&&d; }catch(e){ return null; } }
async function load(){
  const d = await fetchData()||copy(); if(d) return d;
  const p = document.createElement("div"); p.id = "err"; p.className = "hud"; p.setAttribute("role","alert"); p.append(tr("failed"),retry()); document.body.append(p); return new Promise(() => {});
}
function retry(){ const b = document.createElement("button"); b.textContent = tr("retry"); b.onclick = async () => { b.disabled = true; if(await fetchData()) location.reload(); b.disabled = false; }; return b; }
function digest(d){
  user = String(d.user||"GitCity"); sampleData = !!d.sample; copyDay = d.day??null; readDay = copyDay??today(); history_ = readDays(d); total = history_.reduce((s,x) => s+x[1],0); if(!sampleData&&copyDay===null) save(copyKey,JSON.stringify({user:d.user,days:d.days,day:today()}));
  const now = readDay, last = history_.at(-1)?.[0]; idle = last===undefined?0:max(0,now-last); streak = 0; if(last!==undefined&&idle<=1){ const set = new Set(history_.map(x => x[0])); for(let k=last;set.has(k);k--) streak++; }
  recent = history_.filter(x => x[0]>now-30).reduce((s,x) => s+x[1],0); yearly = history_.filter(x => x[0]>now-365).reduce((s,x) => s+x[1],0);
}
// The difficulty that suits this person: about two years of work at the current pace
const fitDiff = () => { const n = max(total*1.4,yearly*2,120); let b = 1; for(let i=1;i<=10;i++) if(abs(Math.log(NEED[i]/n))<abs(Math.log(NEED[b]/n))) b = i; return b; };
const curIdle = () => $("ix").value==="auto"?idle:+$("ix").value, curStreak = () => $("sx").value!=="auto"?+$("sx").value:$("ix").value!=="auto"&&+$("ix").value>1?0:streak, curWx = () => { if($("wx").value!=="auto") return +$("wx").value; const i = extra&&$("ix").value==="auto"?0:curIdle(); return i>=WEATHER.storm?3:i>=WEATHER.rain?2:i>=WEATHER.cloudy?1:0; };
const DIS_TEMP = {typhoon:14,hurricane:14,tornado:9,fire:6};                    // too cold for these: something else strikes
const DIS_WX = {quake:[.5],typhoon:[1,1,.5],hurricane:[1,1,.5],flood:[1,.9],tornado:[.95,.25,.7],sand:[.3],fire:[.35],volcano:[.75],blizzard:[1,0,0,1],meteor:[0],blackout:[0]};
function status(){
  const C = W.C, i = extra&&$("ix").value==="auto"?0:curIdle(), hitNow = i>=DAMAGE[0][0]; tally(); ruinTo = progress.debt>0?step_(min(need(C),progress.g+progress.debt)):0;
  disaster.goal = hitNow?(i>=30?1:i>=14?.8:.55):0; if(hitNow){ const ok = C.dis.filter(k => C.world||(DIS_TEMP[k]??-99)<W.clima.temp), l = ok.length?ok:[W.clima.cold?"blizzard":"flood"]; disaster.kind = l[(floor(i/30)+floor((idle+seed)/7))%l.length]; } else if(disaster.power<.02) disaster.kind = null;
  const w = curWx(), s = curStreak(), t = TRAIN.filter(x => s>=x[0]).at(-1), pr = !!C.parade; clima = W.clima; const auto = hitNow&&$("wx").value==="auto", dw = DIS_WX[disaster.kind]; let g;
  if(auto) g = dw; else if(C.world) g = [0,0,0,0,[0,.35,.7,1][w]]; else if(clima.cold) g = [[0],[.75],[.92,0,0,.55],[1,0,0,1]][w]; else g = [[0],[.75],[.92,.75],[1,1,1]][w]; ["cover","rain","storm","snow","dust"].forEach((k,j) => goal[k] = g[j]||0);
  trains = t&&!pr&&W.rail?t[1]:0; coaches = t?t[2]:0; paraders = pr&&t?[16,34,64][TRAIN.indexOf(t)]:0; if(W.railG) W.railG.visible = trains>0; renderer.shadowMap.needsUpdate = true; setFleet(target(),recent);
  $("stk").textContent = tr("days",{n:num(s)}); const nt = TRAIN.find(x => s<x[0]), wk = C.world?["w0","s1","s1","s2"][w]:clima.cold&&w>1?["","","w2s","w3s"][w]:"w"+w, msg = auto?[]:[tr(wk)];
  if(trains) coaches = min(coaches,floor(W.rail.len/trains/5-.5));   // a short loop has room for shorter trains only
  msg.push(t&&(pr||W.rail)?(pr?tr("parade",{n:paraders}):tr("train",{n:trains,c:coaches})):nt?tr(pr?"paradeNext":"trainNext",{n:nt[0]-s}):""); $("state").textContent = msg.filter(Boolean).join(" · ");
  $("alert").textContent = hitNow?`${tr(disaster.kind)} · ${tr("lost",{p:Math.round(progress.loss*100)})} · ${tr("idle",{n:num(i)})}`:progress.debt>1?tr("rebuild"):i>1?tr("idle",{n:num(i)}):""; $("note").textContent = sampleData?tr("sample"):copyDay!==null?tr("stale",{d:new Date(copyDay*864e5).toLocaleDateString(lang,{timeZone:"UTC"})}):""; if(copyDay!==null) $("note").append(retry());
}
function hud(){
  const N = min(floor(shown),target()), f = N/W.CAP, i = RANKS.findLastIndex(r => f>=r-1e-9), mk = W.marks.find(m => m.at>N), nr = RANKS[i+1], nAt = nr===undefined?Infinity:Math.ceil(nr*W.CAP);
  $("name").textContent = `${cityName(W.type)} · ${tr("r"+i)}`; $("place").textContent = user; document.title = `${user} · ${cityName(W.type)} | GitCity`;
  $("next").textContent = f>=1?tr("full"):mk&&mk.at<=nAt?tr("next",{n:num(missing(mk.at)),x:markName(mk.name)}):tr("next",{n:num(missing(nAt)),x:tr("r"+(i+1))}); $("prog").firstChild.style.width = f*100+"%";
  $("pop").textContent = num(pop); $("bld").textContent = num(built); $("tot").textContent = num(total+extra);
  if(!anim) renderer.domElement.setAttribute("aria-label",[`${user}, ${$("name").textContent}`,...["pop","bld","tot"].map(k => `${tr(k)} ${$(k).textContent}`),$("next").textContent].join(". "));   // the picture in words, once it stands still
}
function paintTown(){ rebuild(min(shown,target()),width(),shown); hud(); }
// Grow from step a to what the commits have earned. Buildings up to step `whole` stand already; the ones still under construction go on
function growTo(a,sec){ dropSince(); whole = anim?a-width():a; if(still||sec<=0){ shown = target(); anim = null; paintTown(); } else { shown = a; anim = {t:0,sec,a,end:target()+width()}; for(const m of W.marks) m.on = m.at<=a; } }
function listMarks(){ const N = target(); $("marks").replaceChildren(...W.marks.map(m => { const b = document.createElement("button"), a = document.createElement("span"), c = document.createElement("span"); a.textContent = markName(m.name); c.textContent = N>=m.at?tr("view"):tr("at",{n:num(missing(m.at))}); b.append(a,c); b.disabled = N<m.at; b.onclick = () => look(m); return b; })); }

const cityMeta = (() => { const src = {radial:5,harbor:5,valley:3,delta:6,plains:4,alpine:2,island:3,desert:5,oldtown:5,fjord:2,tokyo:10,osaka:8,seoul:9,shanghai:10,hongkong:9,singapore:8,sydney:7,dubai:9,cairo:7,rome:7,barcelona:7,paris:8,london:9,ny:10,chicago:9,la:8,sf:8,rio:7,egypt:1,roman:2,medieval:1,edo:2,west:1,future:9,ocean:6,moon:3,mars:4}; return src; })();
const GROUPS = [["radial","harbor","valley","delta","plains","alpine","island","desert","oldtown","fjord"],["tokyo","osaka","seoul","shanghai","hongkong","singapore","sydney","dubai","cairo","rome","barcelona","paris","london","ny","chicago","la","sf","rio"],["egypt","roman","medieval","edo","west"],["moon","mars","ocean","future"]];
function listTowns(){ const fd = fitDiff(), had = $("types").contains(document.activeElement); $("types").replaceChildren(...GROUPS.map((l,g) => { const d = document.createElement("div"), h = document.createElement("h2"), q = document.createElement("div"); h.textContent = tr("g"+g); q.className = "list"; h.style.marginBottom = "6px"; q.append(...[...l].sort((a,b) => cityMeta[a]-cityMeta[b]).map(k => { const b = document.createElement("button"), a = document.createElement("span"), c = document.createElement("span"), df = cityMeta[k]; a.textContent = cityName(k); if(df===fd){ a.className = "fit"; b.title = tr("fit"); } c.textContent = `${df} · ${Math.floor(min(1,(effective({diff:df})/NEED[df])**.8+1e-9)*100)}%`; b.append(a,c); b.setAttribute("aria-pressed",k===kind); b.onclick = () => { if(k!==kind) pickTown(k,seed); else if(guest){ choose(k,seed); saveVisit(); } }; return b; })); d.append(h,q); return d; })); if(had) $("types").querySelector("[aria-pressed=true]")?.focus({preventScroll:true}); }
// The direction, near a three-quarter view of its front, from which the fewest tall buildings stand in front of a landmark
const tmpP = [0,0,0], clearView = (m,D,y,a0) => { let best = [1e9,a0]; const N = shown, near = W.lots.filter(l => stands(l,N)&&hypot(l.x-m.x,l.z-m.z)<D+8).map(l => { let v = 1; while(v<10&&l.ev[v+1]<=N) v++; return [l.x-m.x,l.z-m.z,FLOORS[v]*FH+1,max(l.w,l.d||5)*.62]; }); for(const [px,pz,r,h] of W.marks.filter(q => q!==m.of&&q.on).map(q => [q.x-m.x,q.z-m.z,5,30])) near.push([px,pz,h,r]);
  if(W.rail) for(let s=0;s<W.rail.len;s+=5){ W.rail.at(s,tmpP); if(hypot(tmpP[0]-m.x,tmpP[2]-m.z)<D) near.push([tmpP[0]-m.x,tmpP[2]-m.z,tmpP[1]+4,1.5]); }
  for(const o of [0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.1,-2.1,2.7,3.14]){ const a = a0+o, s = sin(a), c = cos(a); let n = abs(o)*1.2; for(const [x,z,h,r] of near){ const t = x*s+z*c, d = abs(x*c-z*s); if(t<4||t>D*.92||d>r+3+t*.12) continue; const e = lerp(y*.35,y*.5+D*.42,t/(D*.9)); if(h>e) n += 3; else if(h>e*.75) n += .6; } if(W.ground(m.x+s*D*.9,m.z+c*D*.9)>y*.5+D*.42-6) n += 20; if(n<best[0]) best = [n,a]; } return best[1]; };
// What was built since the last visit: a line in the info box, and thin lines along the lots that changed
let since = null;
function dropSince(){ if(!since) return; if(since.lines){ since.lines.removeFromParent(); since.lines.geometry.dispose(); since.lines.material.dispose(); } since = null; $("since").className = ""; $("since").firstChild.textContent = ""; $("since").lastChild.hidden = true; }
function sinceVisit(a){
  const N = target(), lots = new Map(), marks = W.marks.filter(m => m.at>a&&m.at<=N); for(const [,l,v] of W.events.slice(a,N)) if(stands(l,N)) lots.set(l,lots.get(l)||v===1);   // a park is no building: buildLot does not count it either
  if(lots.size||marks.length){ since = {lots:[...lots.keys()],fresh:[...lots].filter(([l,f]) => f&&!l.park).length,parks:[...lots.keys()].filter(l => l.park).length,marks,t:0}; if(!anim) showSince(); }
}
function sinceText(){ if(!since?.lines) return; const {lots,fresh,parks,marks} = since, n = lots.length-fresh-parks; $("since").firstChild.textContent = tr("since",{x:marks.length>2?`${tr("marks")} +${marks.length}`:marks.length?marks.map(m => markName(m.name)).join(" · "):[fresh&&tr("fresh",{n:num(fresh)}),n&&tr("bigger",{n:num(n)}),parks&&tr("parks",{n:num(parks)})].filter(Boolean).map(x => x.replaceAll(" ","\u00a0")).join(" · ")}); }
function showSince(){
  if(!since) return; const P = [], O = [], I = []; for(const l of since.lots){ const c = cos(l.rot), s = sin(l.rot), n = P.length/3; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v],i) => { const p = u*(l.w/2+.1), q = v*(l.d/2+.1), x = l.x+c*p+s*q, z = l.z-s*p+c*q, y = max(.3,W.ground(x,z)+.15), j = (i+1)%4*2; for(const k of [0,1]){ P.push(x,y,z); O.push(k*(c*u+s*v),k*(c*v-s*u)); } I.push(n+i*2,n+i*2+1,n+j,n+j,n+i*2+1,n+j+1); }); }
  const g = new THREE.BufferGeometry(), m = new THREE.MeshBasicMaterial({color:"#ffb52e",transparent:true,depthWrite:false,side:THREE.DoubleSide}); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setAttribute("aO",new THREE.Float32BufferAttribute(O,2)); g.setIndex(I);
  // The lines keep their width on the screen at every distance
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aO;").replace("#include <begin_vertex>",`#include <begin_vertex>\ntransformed.xz+=aO*max(.07,distance(position,cameraPosition)*${(3.6*Math.tan(camera.fov*PI/360)/innerHeight).toFixed(6)});`); };
  since.lines = new THREE.Mesh(g,m); since.lines.frustumCulled = false; W.root.add(since.lines); since.t = T; $("since").className = "on"; sinceText(); $("since").lastChild.hidden = false;
}
// The lines fade after 12 seconds. Seen from afar they show through the buildings in front, or none would be visible. On a small screen the text then gives its place back
function sinceStep(){ if(!since?.lines) return; const t = T-since.t, m = since.lines.material; m.opacity = still?1:smooth(0,.8,t)*smooth(12,9,t); since.lines.visible = t<12; m.depthTest = camera.position.distanceTo(ctl.target)<130; if(t>30&&!$("since").contains(document.activeElement)) $("since").classList.add("old"); }
$("since").lastChild.onclick = () => {
  const {lots,marks} = since; since.t = T; if(marks.length) return look(marks.at(-1));
  let best = []; for(const l of lots){ const q = lots.filter(o => hypot(o.x-l.x,o.z-l.z)<20); if(q.length>best.length) best = q; }   // where most of it happened
  look({x:best.reduce((s,l) => s+l.x,0)/best.length,z:best.reduce((s,l) => s+l.z,0)/best.length,rot:best[0].rot,tall:clamp(FLOORS[max(...best.map(l => l.ev.findLastIndex(e => e<=target())))]*FH,16,45)});
};
// Where to look for a landmark, how high it is there and how wide. City walls, a railway or homes along a crater rim have no middle to look at: there it is the place where most of it stands
function heart(m){ if(!m.g) return {of:m,x:m.x,z:m.z,y:m.tall,w:0}; if(m.heart) return m.heart; // Measure the finished model without changing its size or growth animation.
  const scaleY = m.g.scale.y;
  try {
    m.g.scale.y = m.g.scale.x;
    return m.heart = measureHeart(m);
  } finally {
    m.g.scale.y = scaleY;
    m.g.updateMatrixWorld(true);
  }
}
function measureHeart(m){
  const b = new THREE.Box3().setFromObject(m.g), w = max(b.max.x-b.min.x,b.max.z-b.min.z), off = hypot((b.min.x+b.max.x)/2-m.x,(b.min.z+b.max.z)/2-m.z); if(off<16&&w<180) return {of:m,x:m.x,z:m.z,y:b.max.y,w};
  const P = [], v = new THREE.Vector3(), M = new THREE.Matrix4(); m.g.updateMatrixWorld(true); m.g.traverse(o => { if(!o.isMesh||o.visible===false) return; const n = o.isInstancedMesh?o.count:o.geometry.attributes.position.count, step = max(1,floor(n/260)); for(let i=0;i<n;i+=step){ if(o.isInstancedMesh){ o.getMatrixAt(i,M); v.setFromMatrixPosition(M); } else v.fromBufferAttribute(o.geometry.attributes.position,i); v.applyMatrix4(o.matrixWorld); if(hypot(v.x,v.z)<W.C.limit*1.7) P.push([v.x,v.y,v.z]); } });
  let best = -1, near = P; for(let i=0;i<P.length;i+=max(1,floor(P.length/160))){ const l = P.filter(q => hypot(q[0]-P[i][0],q[2]-P[i][2])<34), n = l.length-hypot(P[i][0],P[i][2])*l.length/2200; if(n>best){ best = n; near = l; } }
  const mid = k => near.reduce((n,q) => n+q[k],0)/near.length; return near.length?{of:m,x:mid(0),z:mid(2),y:max(...near.map(q => q[1])),w:78}:{of:m,x:m.x,z:m.z,y:b.max.y,w}; }
function look(m){ ctl.autoRotate = false; const p = heart(m), y = min(70,p.y), D = max(clamp(y*1.55+20,36,125),p.w>60?min(118,p.w*.72):0), a = clearView(p,D,y,(m.rot||0)+.42), to = new THREE.Vector3(p.x+sin(a)*D*.9,y*.5+D*.42,p.z+cos(a)*D*.9), ta = new THREE.Vector3(p.x,y*.32,p.z); if(still){ camera.position.copy(to); ctl.target.copy(ta); } else fly = {t:0,a:camera.position.clone(),b:to,c:ctl.target.clone(),d:ta}; }
function frameCity(){
  const N = max(60,target()), F = W.C.focus||[0,0], H = W.C.hubs[0], ev_ = W.events.slice(0,N), cx = ev_.length?ev_.reduce((s,e) => s+e[1].x,0)/ev_.length:H[0], cz = ev_.length?ev_.reduce((s,e) => s+e[1].z,0)/ev_.length:H[1], ds = ev_.map(e => hypot(e[1].x-cx,e[1].z-cz)).sort((a,b) => a-b), R = ds.length?ds[floor(ds.length*.9)]:40, por = clamp(1.25/(innerWidth/innerHeight),1,1.8), D = clamp((R*1.12+46)*por,90,400); fly = null;
  const vo = disaster.goal>0&&disaster.kind==="volcano"&&(W.C.peaks||[]).find(p => p[4]===1), base = vo?atan2(cx-vo[0],cz-vo[1])+.12:.473;
  // Look from the side with the fewest hills in the way, and climb only if there is none
  const blocked = (dir,h) => { const X = cx+D*.92*sin(dir), Z = cz+D*.92*cos(dir), Y = D*h; let n = 0; for(const q of [-.62,-.3,0,.3,.62]) for(let t=0;t<.9;t+=.06){ const x = lerp(X,cx+q*D*cos(dir)*.95,t), z = lerp(Z,cz-q*D*sin(dir)*.95,t); if(W.ground(x,z)>Y*(1-t)-(t<.12?12:3)) n++; } return n; };
  let best = [1e9,base,.4]; for(const h of vo?[.3,.4]:[.4,.52,.66]){ for(const o of vo?[0]:[0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6,-2.6,3.14]){ const n = blocked(base+o,h)+abs(o)*.3+(h-.4)*9; if(n<best[0]) best = [n,base+o,h]; } if(best[0]<2) break; }
  if(vo){ const q = min(.42,130/hypot(cx-vo[0],cz-vo[1])); ctl.target.set(lerp(cx,vo[0],q),vo[3]*.36,lerp(cz,vo[1],q)); camera.position.set(cx+D*.95*sin(best[1]),D*.34,cz+D*.95*cos(best[1])); } else { ctl.target.set(cx,0,cz+R*.12); camera.position.set(cx+D*.92*sin(best[1]),D*best[2],cz+D*.92*cos(best[1])); } shadowFit();
}
function shadowFit(){ const D = camera.position.distanceTo(ctl.target), e = clamp(D*.86+20,50,330), c = sun.shadow.camera; if(abs(c.right-e)/e<.12) return; Object.assign(c,{left:-e,right:e,top:e,bottom:-e,near:60,far:1300}); c.updateProjectionMatrix(); dirty = true; }
let kind = "", seed = 1; const seedOf = s => { let h = 7; for(const c of s) h = Math.imul(h,31)+c.charCodeAt(0)|0; return abs(h)%99991; }, save = (k,v) => { try{ localStorage.setItem(k,v); }catch(e){} }, read = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
// What a visitor picked, and the last growth step seen of each town: {"user/town/seed": [step, the highest step seen while the town rebuilds]}. Two older forms are read as well: "town:step", which belongs to the saved seed, and a number instead of the list
// A town that was only opened by a link is a guest: nothing is saved until the visitor picks a town
let guest = false; const isStep = n => Number.isSafeInteger(n)&&n>=0, steps = v => { const [a,b] = Array.isArray(v)?v:[v]; return isStep(a)?[a,isStep(b)?max(a,b):a]:null; };
const choose = (t,s) => { guest = false; if(!sampleData){ save("town-city",t); save("town-seed",s); } }, visitKey = (t,s) => [user,t,s].join("/");
const visits = () => { const v = read("town-seen")||"", [t,n] = v.split(":"); if(CITY[t]) return isStep(+n)&&n?{[visitKey(t,read("town-seed"))]:steps(+n)}:{}; try{ const o = JSON.parse(v); return Array.isArray(o)?{}:Object.fromEntries(Object.entries(o||{}).map(([k,v]) => [k,steps(v)]).filter(e => e[1])); }catch(e){ return {}; } };
function saveVisit(){ if(guest||sampleData||copyDay!==null||extra||$("ix").value!=="auto") return; const v = visits(), k = visitKey(kind,seed), N = target(), p = min(W.CAP,v[k]?.[1]??ruinTo); delete v[k]; v[k] = [N,progress.debt>0?max(N,p):N]; save("town-seen",JSON.stringify(Object.fromEntries(Object.entries(v).slice(-30)))); }
function openCity(type,sd,sec,keepView){ enter(type,sd,makeWorld(type,sd),sec,keepView); }
function enter(type,sd,world,sec,keepView){
  kind = type; seed = sd; if(W) W.dispose(); W = world; W.C.diff = cityMeta[type]; scene.add(W.root); signsFor(W.C); U.uNeon.value = W.C.neon?1:0; U.uSigns.value = W.C.style==="past"||W.C.style==="edo"?0:1; U.uDirt.value.setRGB(...(W.C.dirt||[1,1,1])); anim = null; dirty = true; envKey = ""; applyLight.q = ""; disaster.kind = null; disaster.power = 0; status(); disaster.power = disaster.goal; Object.assign(wx,goal); clima = W.clima; U.uSnow.value = max(clima.snow,wx.snow*.95);
  $("credit").hidden = !W.C.geo; listMarks(); listTowns(); if(!keepView){ ctl.autoRotate = !still; frameCity(); } growTo(0,sec); saveVisit();
}
// Lay out the next town while the current one stays on screen; only the latest request counts
let busy = false, queued = null;
async function switchTo(k,s,sec,keep){ queued = [k,s,sec,keep]; if(busy) return; busy = true; document.body.setAttribute("aria-busy",true); try{ while(queued){ const [a,b,c,d] = queued; queued = null; anim = null; $("toast").textContent = cityName(a); $("toast").classList.add("on"); await yieldMain(); const w = await makeWorldSoon(a,b,() => queued); if(queued){ w?.dispose(); continue; } enter(a,b,w,c,d); toast(cityName(a)); } }finally{ busy = false; document.body.removeAttribute("aria-busy"); } }
function resize(){ const dpr = min(devicePixelRatio,quality>1?2:quality?1.5:1); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth,innerHeight,false); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); if(quality) post.size(floor(innerWidth*dpr),floor(innerHeight*dpr),quality); }
const setQ = q => { quality = q; resize(); };
let sx0 = 0, sz0 = 0, avg = 0;
function step(dt,real=dt){
  T += dt; U.uTime.value = T; renderer.info.reset(); const L = W.C.limit*1.1;
  if(fly){ fly.t += dt/1.6; const k = smooth(0,1,fly.t); camera.position.lerpVectors(fly.a,fly.b,k); ctl.target.lerpVectors(fly.c,fly.d,k); if(fly.t>=1) fly = null; }
  ctl.update(dt); ctl.target.x = clamp(ctl.target.x,-L,L); ctl.target.z = clamp(ctl.target.z,-L,L); { const g = W.ground(camera.position.x,camera.position.z)+1.2; if(camera.position.y<g) camera.position.y = g; }
  shadowFit(); if(hypot(ctl.target.x-sx0,ctl.target.z-sz0)>sun.shadow.camera.right*.12){ sx0 = ctl.target.x; sz0 = ctl.target.z; dirty = true; }
  if(anim){ anim.t += real; const k = min(1,anim.t/anim.sec); shown = lerp(anim.a,anim.end,k*k*(3-2*k)); if(k===1){ shown = target(); anim = null; } paintTown(); if(!anim) showSince(); }
  sinceStep(); closedEnds(U.uN.value);
  weatherStep(T,dt); disasterStep(T,dt); if(dirty){ dirty = false; applyLight(); } refreshEnv(!scene.environment); drive(still?0:T,still?0:dt); for(const m of W.marks) for(const g of m.glow) if(g.red) g.visible = still||T%1.8<1.1;
  camera.position.add(shake); camera.updateMatrixWorld(); dome.position.copy(camera.position); if(quality) post.render(); else { renderer.setRenderTarget(null); renderer.render(scene,camera); } camera.position.sub(shake);
}
let prev = 0;
let game = null;                                            // the town building game while it is open (src/play/)
const play = o => { if(!game&&!busy){ const g = playGame(); g.open(o); game = g; } };
function loop(t){ requestAnimationFrame(loop); const raw = (t-prev)/1000; prev = t; if(raw<=0) return;
  if(raw<3&&autoQ){ avg = lerp(avg,min(raw,.1),.03); if(avg>(anim?.06:.036)&&quality){ setQ(quality-1); avg = 0; } }   // drop the graphics level on devices that stay slow; one long frame, such as laying out a town, is not enough
  if(game) return game.frame(raw); step(min(raw,.1),min(raw,1.5)); }

// ───────── Photo ─────────
// The controls give way to the picture. It is drawn once at a larger size and saved on this device only; the view, the town and the graphics level stay as they are
// It can also be compared with an earlier day: the same view of the town as the commits up to that day had built it, beside the day the history was read. Extra commits and breaks that are only tried out never happened, so they cannot be compared
const dateText = day => new Date(day*864e5).toLocaleDateString(lang,{timeZone:"UTC",year:"numeric",month:"short",day:"numeric"});
const caption = () => [cityName(kind),[$("who").checked?user:"",past?dateText(readDay-past):$("clock").firstChild.textContent.trim()].filter(Boolean).join(" · ")], viewKey = () => `town-view:${kind}:${seed}`;
let turning = false, past = 0, cars = null;                  // cars: the ones on the streets before an earlier day was shown
function showDay(ago){
  cars ??= [fleet,W.fleetKey];
  const now = progress, r = ruinTo; if(ago){ tally(readDay-ago); ruinTo = 0; } const N = target(); progress = now; rebuild(N,width(),N); ruinTo = r; setFleet(N,recent); dirty = true; return `${dateText(readDay-ago)} · ${tr("bld")} ${num(built)}`;
}
function photoMode(on){
  if(on===!$("photo").hidden) return; if(on){ showPanel(null); if(anim){ anim = null; shown = target(); paintTown(); } turning = ctl.autoRotate; ctl.autoRotate = false; } else { ctl.autoRotate = turning; past = 0; if(cars){ showDay(0); [fleet,W.fleetKey] = cars; cars = null; hud(); } }
  const first = history_[0]?.[0]; $("then").value = 0; $("then").parentNode.hidden = first===undefined||first>readDay-30; $("then").options[2].hidden = $("then").options[2].disabled = first>readDay-365;
  const trying = extra>0||$("ix").value!=="auto"; $("then").disabled = trying; $("tryNote").hidden = !trying||$("then").parentNode.hidden; $("again").hidden = !read(viewKey());
  document.body.classList.toggle("photo",on); $("photo").hidden = $("cap").hidden = !on; $("cap").textContent = caption().join("\n"); $(on?"take":"labBtn").focus();
}
function takePhoto(size=1){                                 // too large for this device: once more at half the size
  const days = past?[past,0]:[0], n = days.length, k = min(max(n>1?1:1.5,(n>1?1800:2560)/max(innerWidth,innerHeight)),renderer.capabilities.maxTextureSize/max(innerWidth,innerHeight))*size, w = floor(innerWidth*k), h = floor(innerHeight*k), c = document.createElement("canvas"), g = c.getContext("2d"), fail = () => size===1?takePhoto(.5):toast(tr("picFail")), notes = []; c.width = w*n; c.height = h;
  try{ renderer.setPixelRatio(1); renderer.setSize(w,h,false); if(quality) post.size(w,h,quality); days.forEach((d,i) => { if(n>1) notes.push(showDay(d)); step(0); g.drawImage(renderer.domElement,i*w,0); }); }catch(e){ return fail(); }finally{ if(past) showDay(past); resize(); step(0); }
  const W_ = w*n, u = min(w,h)/100, font = getComputedStyle(document.body).fontFamily, [a,b] = n>1?[cityName(kind),$("who").checked?user:""]:caption(), put = (s,x,y,px,bold,align) => { g.font = `${bold?700:400} ${px*u}px ${font}`; g.textAlign = align; g.fillText(s,x,y); };
  const dark = g.createLinearGradient(0,h-15*u,0,h); dark.addColorStop(0,"#0000"); dark.addColorStop(1,"#0008"); g.fillStyle = dark; g.fillRect(0,h-15*u,W_,15*u);
  g.fillStyle = "#fff"; if(n>1) g.fillRect(w-u*.25,0,u*.5,h); g.shadowColor = "#000a"; g.shadowBlur = u; const m = h>w?1.5:1; notes.forEach((s,i) => put(s,i*w+2.2*u,(2.2+2.6*m)*u,2.6*m,true,"left"));
  put(b,2.2*u,h-2.4*u,2.1*m,false,"left"); put(a,2.2*u,h-(2.4+3*m*(b?1:0))*u,3.6*m,true,"left"); if(!$("credit").hidden) put($("credit").textContent,W_-2.2*u,h-2.4*u,h>w?2.2:1.5,false,"right"); $("cap").textContent = caption().join("\n");
  save(viewKey(),JSON.stringify([...camera.position.toArray(),...ctl.target.toArray()].map(v => +v.toFixed(2)))); $("again").hidden = false;
  c.toBlob(f => { if(!f) return fail(); const l = document.createElement("a"); l.href = URL.createObjectURL(f); l.download = `gitcity-${kind}-${new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,19).replace(/\D/g,"")}.jpg`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href),60000); },"image/jpeg",.93);
}
$("then").onchange = e => { past = +e.target.value; showDay(past); $("cap").textContent = caption().join("\n"); };
// Back to where the last picture of this town was taken
$("again").onclick = () => { let v; try{ v = JSON.parse(read(viewKey())); }catch(e){} if(!Array.isArray(v)||v.length!==6||!v.every(Number.isFinite)) return; const p = new THREE.Vector3(...v), q = new THREE.Vector3(...v.slice(3)); if(still){ camera.position.copy(p); ctl.target.copy(q); } else fly = {t:0,a:camera.position.clone(),b:p,c:ctl.target.clone(),d:q}; };
$("shoot").onclick = () => photoMode(true); $("endPhoto").onclick = () => photoMode(false); $("take").onclick = () => takePhoto(); $("who").onchange = () => $("cap").textContent = caption().join("\n");
addEventListener("keydown",e => { if(e.key==="Escape"&&!$("photo").hidden) photoMode(false); });

// ───────── Controls ─────────
function translate(){ document.documentElement.lang = lang; document.querySelectorAll("[data-t]").forEach(e => e.textContent = tr(e.dataset.t)); $("time").setAttribute("aria-label",tr("time")); }
for(const k in LANGS){ const o = document.createElement("option"); o.value = k; o.textContent = LANGS[k]; $("lx").append(o); } $("lx").value = lang; $("lx").onchange = e => { lang = e.target.value; save("town-lang",lang); translate(); applyLight.q = ""; dirty = true; status(); hud(); listMarks(); listTowns(); sinceText(); };
const pickTown = (k,s) => { choose(k,s); switchTo(k,s,7); }; $("dice").onclick = () => pickTown(kind,floor(Math.random()*99991));
$("time").oninput = e => { followClock = false; setHour(+e.target.value); }; $("now").onclick = () => { followClock = true; clockNow(); }; setInterval(() => followClock&&clockNow(),30000);
$("replay").onclick = () => growTo(0,REPLAY_SECONDS); const refresh = sec => { const a = shown; status(); listMarks(); listTowns(); growTo(min(a,target()),sec); };
$("wx").onchange = $("sx").onchange = status; $("ix").onchange = () => refresh(0); $("ex").onchange = e => { seasonPick = e.target.value; switchTo(kind,seed,0,true); }; $("qx").onchange = e => { autoQ = e.target.value==="auto"; setQ(autoQ?(innerWidth<700?1:2):+e.target.value); };
const PANELS = [["townBtn","town"],["labBtn","lab"]], showPanel = p => PANELS.forEach(([b,q]) => { $(q).hidden = q!==p; $(b).setAttribute("aria-expanded",q===p); }); for(const [b,p] of PANELS) $(b).onclick = e => { showPanel($(p).hidden?p:null); if(!e.detail&&!$(p).hidden) $(p).focus(); };   // opened with the keyboard: go on inside the panel
addEventListener("keydown",e => { if(e.key!=="Escape") return; const o = PANELS.find(([,p]) => !$(p).hidden); if(o){ showPanel(null); $(o[0]).focus(); } });
// On small screens the box shows only the town, its progress and the next goal until it is tapped. The panels stay above the bar however many rows it takes
{ const small = matchMedia("(max-width:35em),(max-height:30em)"), open = on => $("name").setAttribute("aria-expanded",on); open(!small.matches); small.onchange = () => open(!small.matches); $("name").onclick = () => open($("name").getAttribute("aria-expanded")!=="true"); }
new ResizeObserver(() => document.body.style.setProperty("--bar",$("bar").offsetHeight+"px")).observe($("bar"));
renderer.domElement.tabIndex = 0; ctl.listenToKeyEvents(renderer.domElement); ctl.keyPanSpeed = 26;
$("lab").querySelectorAll("[data-add]").forEach(b => b.onclick = () => { const n = +b.dataset.add; extra = n?extra+n:0; if(!n) for(const k of ["ix","sx","wx"]) $(k).value = "auto"; refresh(n>10?4:n?1.5:0); });
// "View" closes a panel that would lie over the landmark, as on phones
$("marks").onclick = e => { if(e.target.closest("button")&&$("town").offsetLeft<innerWidth*.6){ showPanel(null); $("townBtn").focus(); } };
addEventListener("resize",resize);

translate(); digest(await load()); tally(); resize(); clockNow();
{ const q = new URLSearchParams(location.search); let t = q.get("city")||read("town-city")||DEFAULT_CITY, s = q.get("seed")||read("town-seed");
  if(!CITY[t]){ const fd = fitDiff(); t = [...GROUPS[0]].sort((a,b) => abs(cityMeta[a]-fd)-abs(cityMeta[b]-fd))[0]; } s = s!==null&&s!==""&&isFinite(s)?+s:DEFAULT_SEED??seedOf(user); const [a,peak] = visits()[visitKey(t,s)]||[]; guest = q.has("city")||q.has("seed"); if(!guest) choose(t,s);   // the town that was chosen automatically stays the same when the pace changes
  enter(t,s,await makeWorldSoon(t,s),0);
  // On a return visit, build only what is new since last time
  const N = target(); if(a>0){ if(N>a){ growTo(a,clamp((N-a)/12,1.5,8)); if(!guest) sinceVisit(peak); } } else growTo(0,REPLAY_SECONDS); }
window.town = {play,get game(){ return game; },post,dbg:() => ({wrecks:wrecks.length,flames:flames.n,smoke:smoke.n,ruinTo,shown,anim:!!anim,prog:progress,CAP:W.CAP}),step,setHour:h => { followClock = false; setHour(h); },camera,ctl,wx,goal,disaster,renderer,openCity,get W(){ return W; },finish(){ growTo(0,0); },at(f){ extra = 0; const g = need(W.C)*f**1.25; progress = {g,debt:0,loss:0}; ruinTo = 0; setFleet(target(),60); listMarks(); this.finish(); frameCity(); },strike:() => strike(T),setQ,look,refresh};
const OPEN = false;   // the button to the town building game; until the whole game is in, only ?play opens it
$("playBtn").hidden = !OPEN; $("playBtn").onclick = () => play(); if(new URLSearchParams(location.search).has("play")) play();
requestAnimationFrame(t => { prev = t; loop(t+1); });
