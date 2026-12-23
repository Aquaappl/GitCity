// ───────── Buildings ─────────
const HEX = {}, hex = h => HEX[h]||(HEX[h] = lin(h));
let pop = 0, built = 0;
function buildLot(l,N,w){
  let v = 0; while(v<10&&l.ev[v+1]<=N) v++; if(!v) return;
  const C = W.C, g = still?1:clamp((N-l.ev[v]+1)/w,0,1), ease = 1-(1-g)**3, {id,x,z,rot} = l, c = cos(rot), s = sin(rot), q = rnd(id,30), q2 = rnd(id,31), q3 = rnd(id,32), w0 = l.w, seed = q;
  const B = (lx,y,lz,sx,sy,sz,col,st=0,sd=seed) => W.boxes.put(x+c*lx+s*lz,y,z-s*lx+c*lz,rot,sx,max(.01,sy),sz,col,sd,st);
  const T = (lx,lz,k) => { const h = hash(id*9+k,33), e = (.7+h*.45)*(v>1?1:ease); if(!C.world) W.lotTrees.put(x+c*lx+s*lz,.1,z-s*lx+c*lz,h*6,e,e*1.15,e,C.sakura&&h<C.sakura?SAKURA[k%3]:LEAF[floor(h*5)]); };
  built++; const floors = FLOORS[v]; pop += l.park?0:v<2?3:C.style==="edo"||C.style==="past"?v*7:C.style==="space"?v*4:floors*(l.com?6:9);
  // ── Catalogue: pick a building type that suits this lot, its size, its level and its surroundings
  const cat = TYPES[C.types]; if(cat){ const P = l.kind||(l.kind = {}); let t = P[v]; if(t===undefined){ const ok = []; let sum = 0; for(const k of cat){ if(!k.s.includes(l.size)||!!k.park!==!!l.park||v<k.v[0]||v>k.v[1]) continue; const p = typeof k.p==="function"?k.p(l,C):k.p??1; if(p>0){ sum += p; ok.push([sum,k]); } } const r = rnd(id,90+(v>4?1:0))*sum; t = P[v] = ok.length?(ok.find(o => o[0]>=r)||ok.at(-1))[1]:null; }
    if(t){ if(l.park) built--; const w = l.w, d = l.d, e = v===1?ease:lerp(.45,1,ease), r = i => rnd(id,200+i), put = (I,lx,y,lz,a,sx,sy,sz,col,sd,st,pt) => I.put(x+c*lx+s*lz,y,z-s*lx+c*lz,rot+a,sx,max(.01,sy),sz,col,sd,st,pt), H = h => typeof h==="string"?hex(h):h;
      t.f({w,d,F:d/2,v,e,id,r,l,C,com:l.com,near:l.c,
        pick:(a,i) => H(a[min(a.length-1,floor(rnd(id,200+i)*a.length))]),
        B:(lx,y,lz,sx,sy,sz,col,st=0,sd=seed,a=0) => put(W.boxes,lx,y,lz,a,sx,sy,sz,H(col),sd,st,0),
        SL:(lx,y,lz,sx,sy,sz,pitch,col,a=0) => put(W.boxes,lx,y,lz,a,sx,sy,sz,H(col),seed,0,pitch),
        O:(lx,y,lz,dia,h,col,st=0,sd=seed) => put(W.cyls,lx,y,lz,0,dia,h,dia,H(col),sd,st,0),
        P:(lx,y,lz,dia,h,col) => put(W.posts,lx,y,lz,0,dia,h,dia,H(col),0,0,0),
        G:(lx,y,lz,sx,h,sz,col,turn) => put(W.roofs,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        HR:(lx,y,lz,sx,h,sz,col,turn) => put(W.hips,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        EA:(lx,y,lz,sx,h,sz,col,turn) => put(W.east,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col)),
        PG:(lx,y,lz,sx,h,sz,col) => put(W.squares,lx,y,lz,0,sx,h,sz,H(col)),
        LO:(k,lx,y,lz,sx,h,sz,col,st=0,sd=seed) => put(W.lofts[k],lx,y,lz,0,sx,h,sz,H(col),sd,st,0),
        DM:(lx,y,lz,dia,h,col,st=0,sd=seed) => put(W.domes,lx,y,lz,0,dia,h,dia,H(col),sd,st,0),
        VT:(lx,y,lz,sx,h,sz,col,st=0,turn) => put(W.vaults,lx,y,lz,turn?PI/2:0,turn?sz:sx,h,turn?sx:sz,H(col),seed,st,0),
        T:(lx,lz,k=0,sc=1) => { if(C.world) return; const h = hash(id*9+k,33), g = (.7+h*.45)*sc*(v>1?1:ease); W.lotTrees.put(x+c*lx+s*lz,.1,z-s*lx+c*lz,h*6,g,g*1.15,g,C.sakura&&h<C.sakura?SAKURA[k%3]:LEAF[floor(h*5)]); },
        car:(lx,lz,a=0,i=0) => { const p = W.C.world?ROVER:CAR, k = pick(p,rnd(id,260+i)); put(W.boxes,lx,.28,lz,a,.76,.27,1.66,k,0,0); put(W.boxes,lx,.55,lz-.06*cos(a),a,.62,.24,.86,hex("#1a222a"),0,0); }
      }); return; } }
  // No entry fits: a plain block, so that a lot never stays empty
  const h = min(FLOORS[v],4)*FH*ease; if(l.park){ built--; B(0,0,0,w0*.9,.12,l.d*.9,GRASS); T(0,0,1); } else { B(0,0,0,w0*.86,h,l.d*.76,pick(C.flat,q),1); B(0,h,0,w0*.4,.5,1.2,STONE); }
}
// Rebuild every instance for growth step N; w is how many steps one construction animation lasts
function rebuild(N,w){
  const L = [W.boxes,W.cyls,W.posts,W.roofs,W.hips,W.squares,W.east,W.domes,W.vaults,...W.lofts,W.lotTrees]; for(const i of L) i.n = 0; pop = built = 0;
  W.built_ = 0; for(const l of W.lots) if(l.ev[1]<=N){ W.built_++; buildLot(l,N,w); }
  if(!anim) ruins(floor(min(N,W.CAP))); for(const i of L) i.done(); U.uN.value = N; U.uTown.value = min(1,W.built_/W.lots.length);
  W.streetTrees.m.count = upto(W.trees,p => p[3]<=N); const lamps = upto(W.lamps,p => p[3]<=N); W.poles.m.count = W.pools.m.count = lamps; W.bulbs.geometry.setDrawRange(0,lamps); W.parkedM.m.count = upto(W.parked,p => p[3]<=N); W.wildM.forEach((m,k) => m.m.count = upto(W.wild[k],p => p[3]>N));
  for(const m of W.marks){ const on = N>=m.at; if(on&&!m.on&&anim&&m.at) toast(tr("done",{x:markName(m.name)})); m.on = on; m.g.visible = on; const k = on&&anim&&m.at?1-(1-clamp((N-m.at)/max(4,w*3),0,1))**3:1; m.g.scale.set(1,max(.02,k),1); }
  renderer.shadowMap.needsUpdate = true;
}
let toastT; function toast(s){ $("toast").textContent = s; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"),2600); }

// ───────── Traffic, people, trains ─────────
let fleet = [], trains = 0, coaches = 0, paraders = 0;
function setFleet(N,recent){
  fleet = []; let id = 0; const calm = disaster.power>0?.45:1, mk = o => { const k = id++; return {...o,k,col:(W.C.world?ROVER:CAR)[floor(hash(k,52)*(W.C.world?ROVER:CAR).length)],big:hash(k,53)<.1,f:.88+hash(k,51)*.24}; };
  if(W.C.car){ W.paths.forEach(([p,n,v]) => { n = Math.round(n*calm); for(let i=0;i<n;i++) fleet.push(mk({p,s:(i+hash(id,50)*.7)/n*p.len,v})); }); W.enter.forEach(([p,n0]) => { const n = n0||Math.round(clamp(6+floor(recent/8)+floor(N/200),6,18)*calm); for(let i=0;i<n;i++) fleet.push(mk({p,s:(i+hash(id,50)*.7)/n*p.len,v:10,fade:true})); }); }
  if(W.air) W.air.forEach((p,j) => { const n = clamp(floor(N/160)-j,0,10); for(let i=0;i<n;i++) fleet.push(mk({p,s:i/n*p.len+hash(id,50)*5,v:13,air:true})); });
  const ed = W.edges.filter(e => e.at<=N&&e.len>8&&hypot(e.p[0][0],e.p[0][1])<W.C.limit*1.15), n = min(W.C.car?230:300,floor(ed.length*(W.C.car?.9:1.8)*(.6+min(1,recent/80)*.6)*calm));
  for(let i=0;i<n&&ed.length;i++){ const e = ed[floor(hash(i,54)*ed.length)]; fleet.push(mk({e,dir:hash(i,55)<.5?1:-1,s:hash(i,56)*e.len,v:W.C.car?6:.9,x:null,off:W.C.car?0:(hash(i,57)-.5)*1.6})); }
}
const P0 = [0,0,0], P1 = [0,0,0], P4 = [0,0,0,0];
function drive(t,dt){
  updateJunctions(t,U.uN.value);
  const lanes = W.signals ? trafficQueues() : null;
  const C = W.C, cars = W.cars, beams = W.beams, N = U.uN.value, night = U.uLit.value>.05&&C.car, flood = disaster.kind==="flood"&&disaster.power>.4; cars.n = beams.n = 0; if(W.drones) W.drones.n = 0;
  const put = (x,y,z,r,c,pt=0,k=1) => { const a = C.car?(c.big?1.35:1)*k:(.85+c.f*.25), b = C.car&&c.big&&!c.air?1.5:1; cars.put(x,y,z,r,a,a*b,a*b,C.car?c.col:PEOPLE[c.k%PEOPLE.length],0,0,pt); if(night){ const u = sin(r), w = cos(r); beams.put(x+u*2.6,y+.13,z+w*2.6,r,2.2,1,4.4,c.air?[.3,.5,.7]:[.9,.82,.6]); beams.put(x-u*1.1,y+.42,z-w*1.1,r,1,1,1,[1,.06,.03]); } else if(!C.car&&U.uLit.value>.3&&c.k%3===0) beams.put(x+.2,y+.12,z,0,1.6,1,1.6,[.9,.45,.15]); };
  for(const c of fleet){
    if(c.p){ const s = c.s+t*c.v*c.f; c.p.at(s,P0); c.p.at(s+.9,P1); const dx = P1[0]-P0[0], dz = P1[2]-P0[2]; if(hypot(dx,dz)>3) continue; if(c.air){ W.drones.put(P0[0],P0[1],P0[2],atan2(dx,dz),1.15,1.15,1.15,[1,1,1]); if(night) beams.put(P0[0],P0[1]-.3,P0[2],0,1.1,1,1.1,[.6,.8,1]); continue; } let k = 1; const q = ((s%c.p.len)+c.p.len)%c.p.len; if(c.fade) k = clamp(min(q,c.p.len-q)/3,.01,1); put(P0[0],P0[1]+(C.neon&&!c.air?.25:0),P0[2],atan2(dx,dz),c,(P1[1]-P0[1])/.9,k); continue; }
    // In town, vehicles wander from road to road, using only the ones that are open
    const signal = c.dir>0?c.e.endSignal:c.e.startSignal;
    const stop = signal?.red ? c.e.len-signal.stop-vehicleRadius(c) : Infinity;
    // Vehicles past the line clear the intersection. Never push a vehicle backwards.
    const limit = min(c.s>stop?Infinity:stop,lanes?c.followLimit:Infinity);
    c.s = max(c.s,min(limit,c.s+dt*c.v*c.f));
    if(c.s>c.e.len){
      const n = c.dir>0?c.e.b:c.e.a;
      const exits = n.e.filter(e => e!==c.e&&e.at<=N&&e.a!==e.b);
      const e = exits.length?exits[floor(Math.random()*exits.length)]:c.e;
      const dir = e===c.e?-c.dir:e.a===n?1:-1;
      const key = laneKey(e,dir,c), queue = lanes?.get(key);
      const tail = queue?.at(-1);
      if(tail && tail.s<vehicleRadius(c)+vehicleRadius(tail)+.5){
        c.s=c.e.len;
      } else {
        c.s=0; c.dir=dir; c.e=e;
        if(queue) queue.push(c);
        else if(lanes) lanes.set(key,[c]);
      }
    }
    if(flood) continue; const e = c.e; along(e,c.dir>0?c.s:e.len-c.s,P4); const ux = P4[2]*c.dir, uz = P4[3]*c.dir, o = C.car?(e.w===2?(c.k%2?.85:2.2):.72)*-C.side:c.off, tx = P4[0]-uz*o, tz = P4[1]+ux*o;
    if(c.x===null){ c.x = tx; c.z = tz; c.r = atan2(ux,uz); } else { const f = 1-Math.exp(-dt*(C.car?5:3)); c.x += (tx-c.x)*f; c.z += (tz-c.z)*f; let a = atan2(ux,uz)-c.r; a -= Math.round(a/(2*PI))*2*PI; c.r += a*(1-Math.exp(-dt*7)); }
    put(c.x,C.neon?.4:.15,c.z,c.r,c);
  }
  W.train.n = 0; if(W.drones) W.drones.done();
  if(W.rail) for(let i=0;i<trains;i++) for(let k=0;k<coaches;k++){ const s = i*(W.rail.loop?1:2)*W.rail.len/trains+t*9-k*5; if(!W.rail.loop){ const a = ((s%(2*W.rail.len))+2*W.rail.len)%(2*W.rail.len), b = a>W.rail.len?2*W.rail.len-a:a; if(b<2.6||b>W.rail.len-2.6) continue; } W.rail.at(s,P0); W.rail.at(s+1,P1); const r = atan2(P1[0]-P0[0],P1[2]-P0[2]); W.train.put(P0[0],P0[1]+(C.neon?.35:.12),P0[2],r,1.55,1.65,4.8,C.neon?[.9,.94,.96]:[.8,.82,.83],C.railCol,5,P1[1]-P0[1]); if(!k&&U.uLit.value>.05) beams.put(P0[0]+sin(r)*4,P0[1]+.15,P0[2]+cos(r)*4,r,2.6,1,6,[1,.92,.7]); }
  // Towns without a railway get a parade for a commit streak
  if(C.parade&&paraders){ const p = W.pp||(W.pp = new Path(C.parade.map(q => [q[0],.15,q[1]]),false)), L = p.len; for(let i=0;i<paraders;i++){ const s = t*1.1-floor(i/2)*1.15+L; p.at(s,P0); p.at(s+.5,P1); const dx = P1[0]-P0[0], dz = P1[2]-P0[2], r = atan2(dx,dz), o = i%2?.45:-.45, x = P0[0]+cos(r)*o, z = P0[2]-sin(r)*o; cars.put(x,.15,z,r,1.25,1.25,1.25,i%8<2?[.5,.08,.06]:C.style==="edo"?[.06,.08,.14]:[.42,.33,.2]); if(i%6===0){ W.train.put(x,.5,z,r,.05,2.4,.05,[.25,.16,.1],0,0); W.train.put(x+sin(r)*.02,2,z,r,.06,.9,.42,[.7,.1,.07],0,0); } if(i===floor(paraders/4)*2){ W.train.put(P0[0],.6,P0[2],r,.9,.9,1.4,[.05,.04,.04],0,0); W.train.put(P0[0],1.5,P0[2],r,1.05,.12,1.6,[.7,.5,.12],0,0); W.train.put(P0[0],1.35,P0[2],r,.09,.09,4,[.12,.08,.05],0,0); } } }
  cars.done(); beams.done(); W.train.done();
}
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
    const c=cos(r),s=sin(r), edge=side*(e.hw+.33);
    const put=(mesh,l,y,d,w,h,b,col,turn=0)=>mesh.put(x+c*l+s*d,y,z-s*l+c*d,r+turn,w,h,b,hex(col));
    put(poles,edge,.07,0,.075,2.3,.075,"#41484b");
    put(poles,edge,1.69,0,.28,.73,.22,"#24292b");
    put(lights,edge,phase<6?1.76:phase<7?1.98:2.2,-.12,.16,.15,.04,phase<6?"#36edab":phase<7?"#ffbd36":"#ff4234");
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
      c.followLimit=front?front.s-vehicleRadius(front)-vehicleRadius(c)-.5:Infinity;
      front=c;
    }
  }
  return lanes;
}
