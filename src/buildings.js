// ───────── Buildings ─────────
// Plain boxes that are known by their colour and size: a hedge, a shipping container, a crate in the yard of a works. Their surface is drawn in render.js
const HEDGES = new Set(["#566045","#4f6237"]), partOf_ = (l,col,y,sx,sy,sz) => HEDGES.has(col)&&sy>.15?144:sz>2.2&&sz<2.6&&sx>.8&&sx<1&&sy>.85&&sy<1.1?143:signHues().has(col)&&min(sx,sz)<.21&&min(sy,max(sx,sz))>.28?146:l.ind&&y<.12&&sy>.2&&sy<.9&&sx>.4&&sx<1.4&&sz>.4&&sz<1?145:0;
let boards_; const signHues = () => boards_ ||= new Set([...SGN,...SGN.map(hex)]);       // colours of boards, as they are written and as pick() gives them
const HEX = {}, hex = h => HEX[h]||(HEX[h] = lin(h));
let pop = 0, built = 0;
// Whether a lot has a building at step N. A landmark that opens takes the lots on its ground (l.until); their later steps stay in the count but show nothing
const stands = (l,N) => l.ev[1]<=N&&!(N>=l.until);
function buildLot(l,N,w,head){
  let v = 0; while(v<10&&l.ev[v+1]<=N) v++; if(!stands(l,N)) return;
  const C = W.C, g = anim&&l.ev[v]>whole?clamp((head-l.ev[v]+1)/w,0,1):1, ease = 1-(1-g)**3, {id,x,z,rot} = l, c = cos(rot), s = sin(rot), q = rnd(id,30), q2 = rnd(id,31), q3 = rnd(id,32), w0 = l.w, seed = q;
  const B = (lx,y,lz,sx,sy,sz,col,st=0,sd=seed) => W.boxes.put(x+c*lx+s*lz,y,z-s*lx+c*lz,rot,sx,max(.01,sy),sz,col,sd,st);
  const T = (lx,lz,k) => { const h = hash(id*9+k,33), e = (.7+h*.45)*(v>1?1:ease); if(!C.world) W.lotTrees.put(x+c*lx+s*lz,.1,z-s*lx+c*lz,h*6,e,e*1.15,e,C.sakura&&h<C.sakura?SAKURA[k%3]:LEAF[floor(h*5)]); };
  built++; const floors = FLOORS[v]; pop += l.park?0:v<2?3:C.style==="edo"||C.style==="past"?v*7:C.style==="space"?v*4:floors*(l.com?6:9);
  // ── Catalogue: pick a building type that suits this lot, its size, its level and its surroundings
  const cat = TYPES[C.types]; if(cat){ const P = l.kind||(l.kind = {}); let t = P[v]; if(t===undefined){ const ok = []; let sum = 0; for(const k of cat){ if(!k.s.includes(l.size)||!!k.park!==!!l.park||v<k.v[0]||v>k.v[1]) continue; const p = typeof k.p==="function"?k.p(l,C):k.p??1; if(p>0){ sum += p; ok.push([sum,k]); } } const r = rnd(id,90+(v>4?1:0))*sum; t = P[v] = ok.length?(ok.find(o => o[0]>=r)||ok.at(-1))[1]:null; }
    if(t){ if(l.park) built--; const w = l.w, d = l.d, e = v===1?ease:lerp(.45,1,ease), r = i => rnd(id,200+i), put = (I,lx,y,lz,a,sx,sy,sz,col,sd,st,pt) => I.put(x+c*lx+s*lz,y,z-s*lx+c*lz,rot+a,sx,max(.01,sy),sz,col,sd,st,pt), H = h => typeof h==="string"?hex(h):h;
      t.f({w,d,F:d/2,v,e,id,r,l,C,com:l.com,near:l.c,
        pick:(a,i) => H(a[min(a.length-1,floor(rnd(id,200+i)*a.length))]),
        B:(lx,y,lz,sx,sy,sz,col,st=0,sd=seed,a=0) => put(W.boxes,lx,y,lz,a,sx,sy,sz,H(col),st||sd!==seed?sd:(sd+y*.37+abs(lx)*.13)%1,st||partOf_(l,col,y,sx,sy,sz)||(y>.6&&sy>.25&&sy<.56&&min(sx,sz)<.065&&max(sx,sz)>.55&&max(...H(col))<.056?140:0),0),   // a thin dark board standing in the air is a railing
        SL:(lx,y,lz,sx,sy,sz,pitch,col,a=0,st=0,sd=seed) => put(W.boxes,lx,y,lz,a,sx,sy,sz,H(col),sd,st,pitch),
        O:(lx,y,lz,dia,h,col,st=0,sd=seed) => put(W.cyls,lx,y,lz,0,dia,h,dia,H(col),sd,st,0),
        P:(lx,y,lz,dia,h,col) => put(W.posts,lx,y,lz,0,dia,h,dia,H(col),0,0,0),
        G:(lx,y,lz,sx,h,sz,col,turn) => put(W.roofs,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        HR:(lx,y,lz,sx,h,sz,col,turn) => put(W.hips,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        EA:(lx,y,lz,sx,h,sz,col,turn) => put(W.east,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        PG:(lx,y,lz,sx,h,sz,col) => put(W.squares,lx,y,lz,0,sx,h,sz,H(col)),
        LO:(k,lx,y,lz,sx,h,sz,col,st=0,sd=seed) => put(W.lofts[k],lx,y,lz,0,sx,h,sz,H(col),sd,st,0),
        DM:(lx,y,lz,dia,h,col,st=0,sd=seed) => put(W.domes,lx,y,lz,0,dia,h,dia,H(col),sd,st,0),
        VT:(lx,y,lz,span,h,len,col,st=0,turn) => put(W.vaults,lx,y,lz,turn?PI/2:0,span,h,len,H(col),seed,st,0),   // turn: the vault runs along x
        T:(lx,lz,k=0,sc=1) => { if(C.world) return; const h = hash(id*9+k,33), g = (.7+h*.45)*sc*(v>1?1:ease); W.lotTrees.put(x+c*lx+s*lz,.1,z-s*lx+c*lz,h*6,g,g*1.15,g,C.sakura&&h<C.sakura?SAKURA[k%3]:LEAF[floor(h*5)]); },
        car:(lx,lz,a=0,i=0) => { const q = W.autos?.(rnd(id,260+i)); if(q) return put(q.list,lx,.1,lz,a,1,1,1,q.col,0,0); const p = W.C.world?ROVER:CAR, k = pick(p,rnd(id,260+i)); put(W.boxes,lx,.28,lz,a,.76,.27,1.66,k,0,0); put(W.boxes,lx,.55,lz-.06*cos(a),a,.62,.24,.86,hex("#1a222a"),0,0); }
      }); return; } }
  // No entry fits: a plain block, so that a lot never stays empty
  const h = min(FLOORS[v],4)*FH*ease; if(l.park){ built--; B(0,0,0,w0*.9,.12,l.d*.9,GRASS); T(0,0,1); } else { B(0,0,0,w0*.86,h,l.d*.76,pick(C.flat,q),1); B(0,h,0,w0*.4,.5,1.2,STONE); }
}
// Rebuild every instance for growth step N; w is how many steps one construction animation lasts.
// head is N while the town grows, then runs w steps further, so that the last buildings are finished too
function rebuild(N,w,head){
  const L = [W.boxes,W.cyls,W.posts,W.roofs,W.hips,W.squares,W.east,W.domes,W.vaults,...W.lofts,W.lotTrees]; for(const i of L) i.n = 0; pop = built = 0;
  W.built_ = 0; for(const l of W.lots) if(stands(l,N)){ W.built_++; buildLot(l,N,w,head); }
  if(!anim) ruins(floor(min(N,W.CAP))); for(const i of L) i.done(); U.uN.value = N; U.uTown.value = min(1,W.built_/W.lots.length);
  W.streetTrees.m.count = upto(W.trees,p => p[3]<=N); const lamps = upto(W.lamps,p => p[3]<=N); W.poles.m.count = W.pools.m.count = lamps; W.bulbs.geometry.setDrawRange(0,lamps); W.parkedM.m.count = upto(W.parked,p => p[3]<=N); W.wildM.forEach((m,k) => m.m.count = upto(W.wild[k],p => p[3]>N));
  for(const m of W.marks){ const on = N>=m.at; if(on&&!m.on&&anim&&m.at) toast(tr("done",{x:markName(m.name)})); m.on = on; m.g.visible = on; const k = on&&anim&&m.at>whole?1-(1-clamp((head-m.at)/min(max(4,w*3),anim.end-m.at),0,1))**3:1; m.g.scale.set(m.k||1,(m.k||1)*max(.02,k),m.k||1); }
  renderer.shadowMap.needsUpdate = true;
}
let toastT; function toast(s){ $("toast").textContent = s; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"),2600); }

// ───────── Traffic, people, trains ─────────
// All trains follow one timetable, each a little later than the one before: they leave a station, cruise, brake and wait at the next. Returns the place of the first coach at time t.
// Where the trains would run up to each other (a short loop with many trains) the stops get shorter, and as a last resort they pass through
let table = null;
const timetable = () => { const R = W.rail; if(table&&table.R===R&&table.n===trains&&table.k===coaches) return table.at; const v = 11, a = 2.4, tail = (coaches-1)*2.5, lap = R.len+(R.loop?0:coaches*5), stop = R.stops.map(s => s+tail); let at = t => (t*9)%lap, gap = lap/9/trains;
  for(const wait of [4.5,2.5]){ const from = R.loop?stop:[0,...stop], legs = from.map((s,i) => { const d = (from[i+1]??(R.loop?stop[0]+lap:lap))-s, up = min(v,Math.sqrt(d*a)); return {s,d,up,w:R.loop||i?wait:0,run:d/up+up/a}; }), T = legs.reduce((n,l) => n+l.w+l.run,0), go = t => { t %= T; for(const l of legs){ if(t<l.w) return l.s; t -= l.w; if(t<l.run){ const u = min(t,l.run-t), ramp = l.up/a, x = u<ramp?a*u*u/2:l.up*(u-ramp/2); return l.s+(t<l.run/2?x:l.d-x); } t -= l.run; } return legs[0].s; }, h = T/trains; let near = 1e9;
    for(let i=0;i<T;i+=.25){ const d = go(i+h)-go(i); near = min(near,trains<2?1e9:i+h<T?d:d+lap); } if(near>coaches*5+2){ at = go; gap = h; break; } }
  table = {R,n:trains,k:coaches,at:(t,i) => at(t+i*gap)}; return table.at; };
let fleet = [], trains = 0, coaches = 0, paraders = 0;
function setFleet(N,recent){
  const key = [N,recent,disaster.power>0].join(); if(W.fleetKey===key) return; W.fleetKey = key;   // a new weather or streak preview keeps the cars where they are
  fleet = []; let id = 0; const calm = disaster.power>0?.45:1, mk = o => { const k = id++; return {...o,k,col:(W.C.world?ROVER:CAR)[floor(hash(k,52)*(W.C.world?ROVER:CAR).length)],big:hash(k,53)<.1,f:.88+hash(k,51)*.24}; };
  if(W.C.car){ W.paths.forEach(([p,n,v]) => { n = Math.round(n*calm); for(let i=0;i<n;i++) fleet.push(mk({p,s:(i+hash(id,50)*.7)/n*p.len,v})); }); W.enter.forEach(([p,n]) => { for(let i=0;i<n;i++) fleet.push(mk({p,s:(i+hash(id,50)*.7)/n*p.len,v:10,fade:true})); }); }
  for(const r of W.ramps){ r.n = Math.round(min(r.most,r.base+floor(recent/8)+floor(N/200))*calm); for(let i=0;i<r.n;i++){ while(id%2||id%16===0) id++; let s = (i+hash(id,50)*.7)/r.n*r.len; for(let k=0;k<6&&!laneFree(r,s,T);k++) s += 5; fleet.push(mk({e:r,dir:1,s,v:6,x:null,off:0})); } }
  if(W.air) W.air.forEach((p,j) => { const n = clamp(floor(N/160)-j,0,10); for(let i=0;i<n;i++) fleet.push(mk({p,s:i/n*p.len+hash(id,50)*5,v:13,air:true})); });
  const ed = W.edges.filter(e => e.at<=N&&e.len>8&&hypot(e.p[0][0],e.p[0][1])<W.C.limit*1.15), n = min(W.C.car?230:300,floor(ed.length*(W.C.car?.9:1.8)*(.6+min(1,recent/80)*.6)*calm));
  const taken = new Map(); for(let i=0;i<n&&ed.length;i++){ const e = ed[floor(hash(i,54)*ed.length)]; const c = mk({e,dir:hash(i,55)<.5?1:-1,s:hash(i,56)*e.len,v:W.C.car?6:.9,x:null,off:W.C.car?0:(hash(i,57)-.5)*1.6}); fleet.push(W.C.car?startPlace(c,i,ed,taken):c); }
  for(const c of fleet) if(c.p) c.f = 1;                    // one speed per lane: nobody drives through the car in front
}
// Small street users follow open blocks. Buses use the local vehicle routing.
function streetLife(t,N,flood){
  if(W.C.types!=="modern"||!W.C.car) return;
  if(!W.life){
    // Roads with a hairpin bend have no clear pavement to follow
    const chord=(e,s)=>{ const [x,z]=along(e,s-1.5,P4); along(e,s+1.5,P4); return hypot(P4[0]-x,P4[1]-z); };
    const edges=W.edges.filter(e=>e.len>17&&e.at<Infinity&&e.L.slice(1,-1).every(s=>chord(e,s)>2.5)).sort((a,b)=>a.at-b.at);
    const mesh=new Inst(W.root,unitBox(),new THREE.MeshStandardMaterial(),1800,false,false);
    const wheels=new Inst(W.root,new THREE.TorusGeometry(.14,.024,4,10).rotateY(PI/2),mesh.m.material,160,false,false);
    W.life={mesh,wheels,edges};
  }
  const {mesh,wheels,edges}=W.life;
  mesh.n=wheels.n=0;
  if(flood) return;
  let count=0;
  for(const e of edges){
    if(e.at>N||count>=150) break;
    if(hypot(camera.position.x-e.a.x,camera.position.z-e.a.z)>115+e.len||camera.position.y>130) continue;
    const bike=e.w===2&&e.i%2===0, span=e.len-9, p=(t*(bike?2.4:.85)+hash(e.i,74)*2*span)%(2*span);
    // At each end a bike rides a half circle to the other side; a walker stays on the same pavement and turns round
    const dir=p<span?1:-1, k=min(p,2*span-p), end=k<span/2?-1:1, turn=bike?W.C.side:1, wide=bike?e.hw-.21:.03;
    const reach=min(bike?wide:.4,span/PI), q=min(k,span-k)/reach, a=min(q,PI/2);
    const s=4.5+span/2+end*(span/2-reach*(max(q,PI/2)-cos(a)));
    // Take the direction over a short stretch, so that nobody jumps where the road bends
    const [x,z]=along(e,s,P4), [x0,z0]=along(e,s-1.5,P4), [x1,z1]=along(e,s+1.5,P4);
    if(W.C.water(x,z)>-1) continue;
    const l=hypot(x1-x0,z1-z0)||1, dx=(x1-x0)/l, dz=(z1-z0)/l;
    const r=atan2(dx*dir,dz*dir)-turn*dir*end*(PI/2-a), off=(bike?0:(hash(e.i,75)<.5?1:-1)*(e.hw+.4))+turn*dir*wide*sin(a);
    const X=x+dz*off,Z=z-dx*off,y=bike?.47:.35,u=sin(r),v=cos(r);
    mesh.put(X,y,Z,r,.21,.29,.15,PEOPLE[e.i%PEOPLE.length]);
    mesh.put(X,y+.3,Z,r,.15,.16,.15,hex("#bd9271"));
    for(const q of [-1,1]){
      const stride=bike?.07:.09;
      const d=q*stride*sin(7*t+e.i);
      mesh.put(X+q*v*.055+u*d,y-.25,Z-q*u*.055+v*d,r,.075,.25,.09,hex("#293041"));
      if(bike) wheels.put(X+q*u*.32,.28,Z+q*v*.32,r,1,1,1,hex("#242428"));
    }
    if(bike) mesh.put(X,.36,Z,r,.08,.08,.68,hex("#b35430"));
    count++;
  }
}
function cityBus(c,night){
  const {mesh}=W.life, {x,z,r}=c;
  if(night){
    const u=sin(r),v=cos(r);
    W.beams.put(x+u*3.9,.28,z+v*3.9,r,2.2,1,4.4,[.9,.82,.6]);
    W.beams.put(x-u*1.8,.57,z-v*1.8,r,1,1,1,[1,.06,.03]);
  }
  mesh.put(x,.29,z,r,.91,.42,3.4,hex("#167e89"));
  mesh.put(x,.71,z,r,.89,.44,3.35,hex("#263846"));
  mesh.put(x,1.15,z,r,.92,.11,3.41,hex("#e6e1cb"));
  for(const d of [-1.17,1.17]){
    mesh.put(x+sin(r)*d,.15,z+cos(r)*d,r,.95,.32,.39,hex("#202122"));
  }
  for(const d of [-.8,0,.8]) mesh.put(x+sin(r)*d,.7,z+cos(r)*d,r,.91,.46,.06,hex("#b6b9ab"));
}

const P0 = [0,0,0], P1 = [0,0,0], P2 = [0,0,0], P3 = [0,0,0], P4 = [0,0,0,0];
function drive(t,dt){
  updateJunctions(t,U.uN.value);
  const lanes = W.C.car ? trafficQueues() : null;
  const C = W.C, cars = W.cars, beams = W.beams, N = U.uN.value, night = U.uLit.value>.05&&C.car, flood = disaster.kind==="flood"&&disaster.power>.4; cars.n = beams.n = 0; if(W.drones) W.drones.n = 0;
  const put = (x,y,z,r,c,pt=0,k=1) => { const a = C.car?(c.big?1.35:1)*k:(.85+c.f*.25), b = C.car&&c.big&&!c.air?1.5:1; cars.put(x,y,z,r,a,a*b,a*b,C.car?c.col:PEOPLE[c.k%PEOPLE.length],0,0,pt); if(night){ const u = sin(r), w = cos(r); beams.put(x+u*2.6,y+.13,z+w*2.6,r,2.2,1,4.4,c.air?[.3,.5,.7]:[.9,.82,.6]); beams.put(x-u*1.1,y+.42,z-w*1.1,r,1,1,1,[1,.06,.03]); } else if(!C.car&&U.uLit.value>.3&&c.k%3===0) beams.put(x+.2,y+.12,z,0,1.6,1,1.6,[.9,.45,.15]); };
  streetLife(t,N,flood);
  for(const c of fleet){
    if(c.p){ const s = c.s+t*c.v*c.f; c.p.at(s,P0); c.p.at(s+.9,P1); const dx = P1[0]-P0[0], dz = P1[2]-P0[2]; if(hypot(dx,dz)>3) continue; if(c.air){ W.drones.put(P0[0],P0[1],P0[2],atan2(dx,dz),1.15,1.15,1.15,[1,1,1]); if(night) beams.put(P0[0],P0[1]-.3,P0[2],0,1.1,1,1.1,[.6,.8,1]); continue; } let k = 1; const q = ((s%c.p.len)+c.p.len)%c.p.len; if(c.fade) k = clamp(min(q,c.p.len-q)/3,.01,1); put(P0[0],P0[1]+(C.neon&&!c.air?.25:0),P0[2],atan2(dx,dz),c,(P1[1]-P0[1])/.9,k); continue; }
    // In town, vehicles wander from road to road, using only the ones that are open
    if(c.e.at>N) continue;                                   // its road is not open yet during the replay
    const s0 = c.s, from = c.e; if(c.e.up) c.s = max(c.s,min(c.followLimit,c.s+dt*rampSpeed(c,t,lanes))); else if(C.car) driveStreet(c,t,dt,N,lanes); else stroll(c,t,dt,N);
    if(c.e===from&&useRamp(c,s0,lanes)){ if(rampAt(c,dt)&&!(flood&&P0[1]<1)) put(c.x,P0[1]+(C.neon?.25:0),c.z,c.r,c,(P1[1]-P0[1])/.9); continue; }
    if(flood) continue; const e = c.e; let tx, tz, ux, uz; if(e.way){ e.way.at(c.s,P0); e.way.at(min(c.s+.2,e.len),P1); if(c.s+.05>=e.len) e.way.at(e.len-.2,P0); tx = P0[0]; tz = P0[2]; ux = P1[0]-P0[0]; uz = P1[2]-P0[2]; }
    else { along(e,c.dir>0?c.s:e.len-c.s,P4); ux = P4[2]*c.dir; uz = P4[3]*c.dir; const o = C.car?laneOff(e,c.k):c.off; tx = P4[0]-uz*o; tz = P4[1]+ux*o; }
    if(c.x===null){ c.x = tx; c.z = tz; c.r = atan2(ux,uz); } else { const f = 1-Math.exp(-dt*(C.car?12:3)); c.x += (tx-c.x)*f; c.z += (tz-c.z)*f; let a = atan2(ux,uz)-c.r; a -= Math.round(a/(2*PI))*2*PI; c.r += a*(1-Math.exp(-dt*(C.car?14:7))); }
    if(W.life&&c.k%16===0) cityBus(c,night);
    else put(c.x,C.neon?.4:.15,c.z,c.r,c);
  }
  if(W.life){ W.life.mesh.done(); W.life.wheels.done(); }
  W.train.n = 0; if(W.drones) W.drones.done();
  if(W.rail) for(let i=0;i<trains;i++) for(let k=0;k<coaches;k++){ const L = W.rail.len, s = timetable()(t,i)-k*5; if(!W.rail.loop&&(s<2.6||s>L-2.6)) continue; W.rail.at(s,P0); W.rail.at(s+1,P1); const r = atan2(P1[0]-P0[0],P1[2]-P0[2]); W.train.put(P0[0],P0[1]+(C.neon?.35:.12),P0[2],r,1.55,1.65,4.8,C.neon?[.9,.94,.96]:[.8,.82,.83],C.railCol,5,P1[1]-P0[1]); if(!k&&U.uLit.value>.05) beams.put(P0[0]+sin(r)*4,P0[1]+.15,P0[2]+cos(r)*4,r,2.6,1,6,[1,.92,.7]); }
  // Towns without a railway get a parade for a commit streak
  if(C.parade&&paraders){ const p = W.pp||(W.pp = new Path(C.parade.map(q => [q[0],.15,q[1]]),false)), L = p.len; for(let i=0;i<paraders;i++){ const s = t*1.1-floor(i/2)*1.15+L; p.at(s,P0); p.at(s+.5,P1); const dx = P1[0]-P0[0], dz = P1[2]-P0[2], r = atan2(dx,dz), o = i%2?.45:-.45, x = P0[0]+cos(r)*o, z = P0[2]-sin(r)*o; cars.put(x,.15,z,r,1.25,1.25,1.25,i%8<2?[.5,.08,.06]:C.style==="edo"?[.06,.08,.14]:[.42,.33,.2]); if(i%6===0){ W.train.put(x,.5,z,r,.05,2.4,.05,[.25,.16,.1],0,0); W.train.put(x+sin(r)*.02,2,z,r,.06,.9,.42,[.7,.1,.07],0,0); } if(i===floor(paraders/4)*2){ W.train.put(P0[0],.6,P0[2],r,.9,.9,1.4,[.05,.04,.04],0,0); W.train.put(P0[0],1.5,P0[2],r,1.05,.12,1.6,[.7,.5,.12],0,0); W.train.put(P0[0],1.35,P0[2],r,.09,.09,4,[.12,.08,.05],0,0); } } }
  cars.done(); beams.done(); W.train.done();
}
// A trip between town and freeway counts as one long road r: the ramp up, the outer freeway lane from r.from on, the ramp down
const onRoad = (r,s,o) => s<r.up.len?r.up.at(s,o):s<r.up.len+r.run?r.lane.at(r.from+s-r.up.len,o):r.down.at(min(s-r.up.len-r.run,r.down.len),o);
function rampAt(c,dt){
  onRoad(c.e,c.s,P0); onRoad(c.e,c.s+.9,P1);
  const dx = P1[0]-P0[0], dz = P1[2]-P0[2], r = c.e;
  if(r.two&&c.k%4<2){ const q = c.s-r.up.len, k = smooth(20,70,min(q,r.run-q)); if(k){ onRoad(r,c.s-3,P2); onRoad(r,c.s+3,P3); const x = P3[0]-P2[0], z = P3[2]-P2[2], o = 2.4*k*W.C.side/(hypot(x,z)||1); P0[0] -= z*o; P0[2] += x*o; } }   // every other car takes the inner lane, and comes back in good time
  const f = c.x===null||hypot(P0[0]-c.x,P0[2]-c.z)>9?1:1-Math.exp(-dt*(5+c.s));
  c.x = lerp(c.x??P0[0],P0[0],f); c.z = lerp(c.z??P0[2],P0[2],f); if(hypot(dx,dz)>3) return false;   // from the far end of the freeway back to its start
  const to = atan2(dx,dz), a = to-(c.r??to); c.r = to-(a-Math.round(a/(2*PI))*2*PI)*(f===1?0:Math.exp(-dt*7)); return true;
}
// Is there a gap in the freeway lane where a car at s would join it?
const laneFree = (r,s,t) => s<r.up.len-12||s>r.up.len+r.run||!fleet.some(c => { let q; if(c.p===r.lane) q = c.s+t*c.v*c.f; else if(c.e?.lane===r.lane&&c.e!==r&&c.s>c.e.up.len-9&&c.s<c.e.up.len+c.e.run+9) q = c.e.from+c.s-c.e.up.len; else return false; const L = r.lane.len, g = q-r.from-s+r.up.len; return abs(g-Math.round(g/L)*L)<5; });
const streetFree = (c,lanes,back) => { const {e,s,dir} = c.e.to; return !lanes.get(laneKey(e,dir,c))?.some(q => { const R = vehicleRadius(c)+vehicleRadius(q)+.5; return q.s>s-R-back&&q.s<s+R; }); };
// Speed up on the ramp, wait near its end for a gap, keep pace with the lane, slow down and give way to the street
function rampSpeed(c,t,lanes){
  const r = c.e, near = s => c.s<=s&&c.s>s-2;
  if(near(r.up.len-10)&&!laneFree(r,c.s,t)||near(r.len-5)&&!streetFree(c,lanes,5)) return 0;
  return min(r.road[2],6+c.s/3,6+(r.len-c.s)/3);
}
// True while a car is between town and freeway. Both changes need a gap in the lane it moves to
function useRamp(c,s0,lanes){
  if(c.e.up){
    if(c.s<c.e.len) return true;
    if(!streetFree(c,lanes,0)){ c.s = c.e.len; return true; }
    const {e,s,dir} = c.e.to, key = laneKey(e,dir,c), queue = lanes.get(key)||[];
    c.e = e; c.s = s; c.dir = dir; queue.push(c); queue.sort((a,b) => b.s-a.s); lanes.set(key,queue); return false;
  }
  const x = c.e.exits?.find(x => x.dir===c.dir&&s0<x.s&&c.s>=x.s); if(!x||c.k%2&&(x.r.road.open||c.e.w===2)||W.life&&c.k%16===0) return false;
  const key = laneKey(x.r,1,c), queue = lanes.get(key)||[]; if(queue.length>=x.r.n||queue.some(q => q.s<vehicleRadius(c)+vehicleRadius(q)+.5)) return false;
  c.e = x.r; c.s -= x.s; c.dir = 1; queue.push(c); lanes.set(key,queue); return true;
}
// ── Trips ──
// A quarter of the cars commute: from the freeway or the outskirts to one of the town's centres, a few streets around there, and out again. The rest wander, mostly along the main roads
// `way` holds the time to a goal from every node over the open roads. It is counted when a car asks for it, one goal per frame, and again when roads have opened or closed
function tripGoals(N){
  const near = h => { let b = null, d = 1e9; for(const n of W.nodes){ const q = hypot(n.x-h[0],n.z-h[1]); if(q<d&&n.e.some(e => e.w===2&&e.at<=N)){ d = q; b = n; } } return b&&d<h[3]?{n:b,k:h[3]/(1+h[2]/20)}:null; };
  const centres = W.C.hubs.map(near).filter(Boolean), gates = W.edges.flatMap(e => (e.exits||[]).filter(() => e.at<=N).map(x => ({n:x.dir>0?e.a:e.b,via:e,k:x.r.most})));
  return {centres,gates};
}
function wayTo(goal,N,t){
  const R = W.routes; if(goal.open===R.open) return goal.way; if(R.busy===t) return goal.way; R.busy = t; goal.open = R.open;
  const D = goal.way = new Float64Array(max(...W.nodes.map(n => n.id))+1).fill(Infinity), H = [[0,goal.n]], up = i => { while(i){ const p = (i-1)>>1; if(H[p][0]<=H[i][0]) break; [H[p],H[i]] = [H[i],H[p]]; i = p; } }, down = () => { let i = 0; for(;;){ let k = i; for(const j of [2*i+1,2*i+2]) if(j<H.length&&H[j][0]<H[k][0]) k = j; if(k===i) return; [H[k],H[i]] = [H[i],H[k]]; i = k; } };
  D[goal.n.id] = 0; while(H.length){ const [d,n] = H[0], z = H.pop(); if(H.length){ H[0] = z; down(); } if(d>D[n.id]) continue; for(const e of n.e) if(e.at<=N&&e.a!==e.b){ const m = e.a===n?e.b:e.a, q = d+tripCost(e); if(q<D[m.id]){ D[m.id] = q; H.push([q,m]); up(H.length-1); } } } return D;
}
const tripCost = e => e.len/(e.w===2?1.7:1)+3, oneOf = (l,k) => { let q = Math.random()*l.reduce((s,x) => s+k(x),0); for(const x of l) if((q -= k(x))<0) return x; return l.at(-1); };
function nextRoad(c,n,exits,N,t){
  if(!exits.length) return c.e; if(!W.C.car) return exits[floor(Math.random()*exits.length)];
  const wander = () => oneOf(exits,e => (e.keep?6:e.w===2?3:1)*(hairpin(c,n,e)?.05:1)); c.commutes ??= hash(c.k,58)<COMMUTERS; if(!c.commutes) return wander();
  const R = W.routes||(W.routes = {t:-9,N:-1,open:0,centres:[],gates:[]}); if(R.N!==N&&abs(t-R.t)>1.5){ R.N = N; R.t = t; R.open++; const g = tripGoals(N); for(const k of ["centres","gates"]) R[k] = g[k].map(x => R[k].find(o => o.n===x.n&&o.via===x.via)||x); }
  if(c.free>0){ c.free--; return wander(); }
  if(!c.goal||c.goal.n===n){
    const via = c.goal?.via, there = c.goal&&!via; c.goal = null; if(via&&exits.includes(via)) return via;                     // on to the ramp
    if(there){ c.goal = R.gates.length&&!(c.k%2)&&Math.random()<.6?oneOf(R.gates,x => x.k):null; c.free = 2+floor(Math.random()*5)+(c.goal?0:6); return wander(); }
    if(!R.centres.length) return wander(); c.goal = oneOf(R.centres,x => x.k); if(c.goal.n===n) return wander();
  }
  const D = wayTo(c.goal,N,t); if(!D) return wander(); const cost = e => tripCost(e)+D[(e.a===n?e.b:e.a).id], best = min(...exits.map(cost)); if(best===Infinity){ c.goal = null; return wander(); }
  return oneOf(exits,e => Math.exp((best-cost(e))/8)*(hairpin(c,n,e)?.2:1));                                                                      // not everybody takes the shortest way
}
const hairpin = (c,n,e) => { const [,,u,v] = along(c.e,c.dir>0?c.e.len:0,P4), [,,x,z] = along(e,e.a===n?0:e.len,P4); return (u*x+v*z)*c.dir*(e.a===n?1:-1)<-.42; };   // almost back the way one came
const COMMUTERS = .25;
const PEOPLE = ["#4a5a78","#7a3a30","#5a6b48","#c9b48a","#8a7a9a","#3a3f4a","#a8764a"].map(lin);

// Split avenue traffic into two phases. Distances are measured back from the node.
function updateJunctions(t,N){
  if(W.C.types!=="modern"||!W.C.car) return;
  if(!W.signals){
    const arms = [];
    for(const n of W.nodes){
      if(n.e.length<3||!n.e.some(e=>e.w===2)) continue;
      const axis = n.e.find(e=>e.w===2);
      const [,,ax,az] = along(axis,n===axis.a?0:axis.len,P4);
      for(const e of n.e){
        if(e.len<15||e.at===Infinity) continue;
        const dir = n===e.b?1:-1, stop = 5.8;
        const [x,z,u,v] = along(e,dir>0?e.len-stop:stop,P4);
        if(W.C.water(x,z)>-1) continue;
        const arm = {n,e,x,z,stop,r:atan2(u*dir,v*dir),phase:abs(ax*u+az*v)<.7?8:0};
        // Nothing is painted where the lane before the line lies on another road, or on the same one coming back
        const f = W.C.side*dir*e.hw/2, back = (a,b)=>(b[0]-a[0])*u+(b[1]-a[1])*v<0;
        arm.under = n.e.filter(q=>q===e?e.p.some((b,k)=>k&&back(e.p[k-1],b)&&segD(x,z,e.p[k-1],b)<e.hw*1.5):q.at<Infinity&&lineD(x+v*f,z-u*f,q.p)<q.hw);
        // The post stands on the pavement: across the street if another road takes its place, and nowhere if both sides are taken
        const near = [...new Set(n.e.flatMap(q=>[...q.a.e,...q.b.e]))].filter(q=>q.at<Infinity);
        arm.post = [1,-1].find(k=>{ const o=W.C.side*k*dir*(e.hw+.33); return near.every(q=>lineD(x+v*o,z-u*o,q.p)>q.hw+.1); });
        arms.push(arm);
        e[dir>0?"endSignal":"startSignal"] = arm;
      }
    }
    W.signals = {arms, poles:new Inst(W.root,unitBox(),new THREE.MeshStandardMaterial(),arms.length*12,false,false),
      lights:new Inst(W.root,unitBox(),new THREE.MeshBasicMaterial(),arms.length,false,false)};
  }
  const {arms,poles,lights} = W.signals, side = W.C.side;
  const tick = floor(t);
  if(W.signals.tick===tick && W.signals.step===N) return;
  W.signals.tick=tick;
  W.signals.step=N;
  poles.n=lights.n=0;
  for(const a of arms){
    const {n,e,x,z,r} = a;
    a.red=false;
    const open = n.e.filter(q=>q.at<=N);
    if(e.at>N||open.length<3||!open.some(q=>q.w===2)) continue;
    const phase = (tick+a.phase+n.id%16)%16;
    a.red=phase>=7;
    const c=cos(r),s=sin(r), edge=side*(e.hw+.33)*a.post;
    const put=(mesh,l,y,d,w,h,b,col,turn=0)=>mesh.put(x+c*l+s*d,y,z-s*l+c*d,r+turn,w,h,b,hex(col));
    if(a.post){
      put(poles,edge,.07,0,.075,2.3,.075,"#41484b");
      put(poles,edge,1.69,0,.28,.73,.22,"#24292b");
      put(lights,edge,phase<6?1.76:phase<7?1.98:2.2,-.12,.16,.15,.04,phase<6?"#36edab":phase<7?"#ffbd36":"#ff4234");
    }
    if(a.under.some(q=>q.at<=N)) continue;
    put(poles,side*e.hw/2,.151,0,e.hw-.12,.012,.14,"#deded7");
    if(e.w!==2||e.len<22) continue;
    // Use the two existing lanes. Only paint turns that have an open exit.
    for(const q of [-1,1]){
      if(!open.some(b=>{
        if(b===e) return false;
        const sign=b.a===n?1:-1;
        const [,,u,v]=along(b,sign>0?0:b.len,P4);
        return sign*(u*c-v*s)*q>.7;
      })) continue;
      const lane = side*(side===q?2.27:.8);
      put(poles,lane,.15,-1.9,.09,.012,1,"#deded7");
      put(poles,lane+q*.18,.15,-1.44,.42,.012,.09,"#deded7");
      for(const k of [-1,1]) put(poles,lane+q*.3,.15,-1.44+k*.09,.08,.012,.3,"#deded7",-k*q*.8);
    }
  }
  poles.done(); lights.done();
}

const laneKey = (e,dir,c) => e.i*4+(dir>0?2:0)+(e.w===2?c.k%2:0);
const vehicleRadius = c => (W.life&&c.k%16===0)||c.big?1.8:1;
// How much shorter a lane on the inside of a bend is than the middle of the road between two cars
function shortOf(c,front){
  const e = c.e; if(!e.p||e.p.length<3||front.s-c.s>7) return 0;
  const [,,x,z] = along(e,c.dir>0?c.s-1:e.len-c.s+1,P4), [,,u,v] = along(e,c.dir>0?front.s+1:e.len-front.s-1,P4); return max(0,Math.asin(clamp(x*v-z*u,-1,1))*laneOff(e,c.k));
}
function trafficQueues(){
  const lanes=new Map();
  for(const c of fleet){
    if(c.p) continue;
    const key=laneKey(c.e,c.dir,c);
    if(!lanes.has(key)) lanes.set(key,[]);
    lanes.get(key).push(c);
  }
  for(const queue of lanes.values()){
    queue.sort((a,b)=>b.s-a.s||a.k-b.k);
    let front=null;
    for(const c of queue){
      c.followLimit=front?front.s-vehicleRadius(front)-vehicleRadius(c)-.5-shortOf(c,front):Infinity;
      front=c;
    }
  }
  return lanes;
}
