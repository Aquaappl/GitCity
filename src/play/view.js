// ───────── The picture of the town ─────────
const SHOOT = {};                          // what the camera asks for instead of what the town has: {hour,sky}
const EYES = [];                           // called with every frame before the camera moves
// The land is drawn in square blocks. A change marks the blocks it touches, and only those are made again
const BLOCK = 80, NB = SIZE*2/BLOCK;
let V = null;
const blockOf = v => clamp(floor((v+SIZE)/BLOCK),0,NB-1);

// Collects road surfaces for the road shader. kind: see roadMat
class Paving{
  constructor(){ this.p = []; this.n = []; this.u = []; this.k = []; this.ix = []; }
  v(x,y,z,nx,ny,nz,u,w,kind,len=0,m0=-1,m1=-1){ this.p.push(x,y,z); this.n.push(nx,ny,nz); this.u.push(u,w); this.k.push(kind,len,m0,m1); return this.p.length/3-1; }
  // Between two lines of equally many points [x,y,z]
  strip(A,B,kind,ua,ub,L,len,m0,m1){ let b = 0; A.forEach((a,i) => { const q = B[i], j = min(i,A.length-2), e = A[j+1], f = A[j], tx = e[0]-f[0], ty = e[1]-f[1], tz = e[2]-f[2], sx = q[0]-a[0], sy = q[1]-a[1], sz = q[2]-a[2]; let nx = ty*sz-tz*sy, ny = tz*sx-tx*sz, nz = tx*sy-ty*sx; const l = hypot(nx,ny,nz)||1, g = ny<0?-1:1; nx *= g/l; ny *= g/l; nz *= g/l;
    const v = L?L[i]:0; b = this.v(...a,nx,ny,nz,ua,v,kind,len,m0,m1); this.v(...q,nx,ny,nz,ub,v,kind,len,m0,m1); if(i) this.ix.push(b-2,b-1,b,b-1,b+1,b); }); }
  fan(c,P,kind){ const m = this.v(...c,0,1,0,0,0,kind); P.forEach((p,i) => { const v = this.v(...p,0,1,0,0,0,kind); if(i) this.ix.push(m,v-1,v); }); }
  mesh(parent,shadow){ if(!this.ix.length) return null; const g = new THREE.BufferGeometry(), A = (n,a,s) => g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); A("position",this.p,3); A("normal",this.n,3); A("aU",this.u,2); A("aK",this.k,4); A("aAt",new Float32Array(this.p.length/3),1); g.setIndex(this.ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g,roadMat); m.receiveShadow = true; m.castShadow = !!shadow; parent.add(m); return m; }
}

// The river follows the original bed, not the lowered surface of a road cutting.
// Update the mask alongside each rebuilt terrain block, including after a land edit.
function playWater(C){
  const mask = V.waterBed = new THREE.DataTexture(new Uint8Array(N1*N1),N1,N1,THREE.RedFormat);
  mask.minFilter = mask.magFilter = THREE.LinearFilter;
  const mat = V.waterSurface = waterMat(C), compile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => "play-water-bed";
  mat.onBeforeCompile = shader => {
    compile(shader);
    shader.uniforms.bed = {value:mask};
    shader.fragmentShader = "uniform sampler2D bed;\n"+shader.fragmentShader.replace("#include <color_fragment>", `
      if(max(abs(vW.x),abs(vW.z)) < ${SIZE}.0 && texture2D(bed,(vW.xz+${HALF+.5*STEP}.0)/${N1*STEP}.0).r > .55) discard;
      #include <color_fragment>`);
  };
  return mat;
}
function openView(){
  const C = enlarge({...CITY.plains(),clim:S.climate||MAPS[S.map].clim}); C.types = C.types||C.era||"modern"; for(const k of ["house","tile","flat","office"]) C[k] = C[k].map(lin); C.dis = []; C.limit = SIZE; const root = new THREE.Group(), clima_ = climate(C,seasonDay()); LEAF = clima_.leaf;
  V = {C,root,clima:clima_,season:seasonKey(clima_),straw:{value:clima_.straw},lines:{value:0},ground:new Map(),woods:new Map(),marks:new Map(),roads:new Map(),lots:new Map(),yards:new Map(),lit:new Map(),near:new Map()};
  // What the light, the weather and the sky of GitCity ask of the current town
  W = {C,type:"play",seed:S.seed,root,clima:clima_,marks:[],lots:[],ground:(x,z) => max(floorAt(x,z),WATER)}; SEED = S.seed; scene.add(root);
  V.land = landMat({...C,fields:.7},{...clima_,live:V.straw,lines:V.lines},"play"); U.uLand.value.setRGB(...lin("#687f47").map(v => v*.8)); V.far = farLand(); const w = new THREE.Mesh(new THREE.PlaneGeometry(2800,2800).rotateX(-PI/2),playWater(C)); w.position.y = WATER; w.receiveShadow = true; root.add(w);
  for(let i=0;i<NB;i++) for(let j=0;j<NB;j++){ makeGround(i,j); makeRoads(i,j); makeLots(i,j); makeYards(i,j); makeWoods(i,j); } farWoods(); openLife(); D.dirty.clear();
}
function closeView(){ if(!V) return; for(const m of V.marks.values()) drop_(m); scene.remove(V.root); V.root.traverse(o => { if(o.isInstancedMesh) o.dispose(); if(o.geometry) o.geometry.dispose(); }); V.cars.speck.m.material.dispose(); V.wheelMat.dispose(); for(const k in V.fleet) V.fleet[k].dispose(); V.lamps_.m.material.dispose(); V.waterBed.dispose(); V.waterSurface.dispose(); V.land.dispose(); V = null; }

const SOIL = ["#687f47","#808f52","#4c653a","#8f8566"].map(lin);
const tint = (x,z,y,o,k) => { const a = vnoise(x/55,z/55), b = vnoise(x/17,z/17+40), q = smooth(.35,.75,a); for(let c=0;c<3;c++) o[k+c] = y<-.6?SOIL[3][c]:lerp(lerp(SOIL[0][c],SOIL[1][c],b),SOIL[2][c],q); };
// Height of the ground as it is seen: level beside roads, with slopes to the natural ground
function floorAt(x,z){
  let h = height(x,z), best = 0, y = 0; for(const id of D.roads.near(x,z,7)){ const e = edge(id), n = nearest(e,x,z), w = e.hw+ROADS[e.k].side+1.6; if(n.d>w+7) continue; const o = on(e,n.s), v = o[4], g = v-h; if(g>1.6||isWet(x,z)||g<-1&&buriedAt(o[0],o[1],v)) continue; const k = 1-smooth(0,min(7,1.5+abs(g)*2.4),n.d-w); if(k>best){ best = k; y = v-.12; } }
  for(const id of D.lots.near(x,z,5)){ const l = lot(id); if(!l.b) continue; const c = cos(l.rot), s = sin(l.rot), a = x-l.x, b = z-l.z, d = hypot(max(0,abs(c*a-s*b)-l.w/2),max(0,abs(s*a+c*b)-l.d/2)), g = l.y-h; if(d>5||isWet(x,z)) continue; const k = 1-smooth(.6,min(5,1.4+abs(g)*2),d); if(k>=best){ best = k; y = l.y-.1; } }
  return lerp(h,y,best);
}
function landMesh(P,C,ix,far){ const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(P,3)); g.setAttribute("color",new THREE.BufferAttribute(C,3)); g.setIndex(ix); if(far) g.computeVertexNormals(); const m = new THREE.Mesh(g,V.land); m.receiveShadow = true; V.root.add(m); return m; }
function makeGround(i,j){
  const n = BLOCK/STEP, m = n+1, x0 = i*BLOCK-SIZE, z0 = j*BLOCK-SIZE, P = new Float32Array(m*m*3), C = new Float32Array(m*m*3), N = new Float32Array(m*m*3), H = new Float32Array((m+2)*(m+2));
  for(let b=-1;b<=m;b++) for(let a=-1;a<=m;a++) H[(b+1)*(m+2)+a+1] = floorAt(x0+a*STEP,z0+b*STEP);
  for(let b=0;b<m;b++) for(let a=0;a<m;a++){ const k = (b*m+a)*3, q = (b+1)*(m+2)+a+1, x = x0+a*STEP, z = z0+b*STEP, y = H[q], nx = H[q-1]-H[q+1], nz = H[q-m-2]-H[q+m+2], l = hypot(nx,STEP*2,nz); P[k] = x; P[k+1] = y; P[k+2] = z; N[k] = nx/l; N[k+1] = STEP*2/l; N[k+2] = nz/l; tint(x,z,y,C,k); }
  const bed = V.waterBed;
  for(let b=0;b<m;b++) for(let a=0;a<m;a++){
    const u=(x0+HALF)/STEP+a, v=(z0+HALF)/STEP+b;
    bed.image.data[v*N1+u] = clamp(rint(128+64*(grid(u,v)-WATER)),0,255);
  }
  bed.needsUpdate = true;
  const cut_ = HOLES.length?HOLES.reduce((q,f) => q||f(x0,z0,n),null):null, old = V.ground.get(i*99+j), ix = cut_?gridIndex(n,cut_):old&&!old.holes?old.geometry.index:gridIndex(n); if(old){ old.geometry.dispose(); V.root.remove(old); } const g = landMesh(P,C,ix); g.geometry.setAttribute("normal",new THREE.BufferAttribute(N,3)); g.holes = !!cut_; V.ground.set(i*99+j,g);
}
// Where the ground has to be open: (x0,z0,cells) => (x,z) => true for a place that is left out, or null for a block without any
const HOLES = [];
const gridIndex = (n,out) => { const o = [], m = n+1; for(let b=0;b<n;b++) for(let a=0;a<n;a++){ const k = b*m+a; if(!out?.(a,b)) o.push(k,k+m,k+1); if(!out?.(a,b,1)) o.push(k+1,k+m,k+m+1); } return new THREE.BufferAttribute(new Uint16Array(o),1); };
// Around the building land the cells grow with the distance
function farLand(){
  const line = [-SIZE]; let s = 5; while(line.at(-1)>-1400){ line.push(line.at(-1)-s); s *= 1.12; } line.reverse(); for(let v=-SIZE+8;v<SIZE;v+=8) line.push(v); line.push(...line.filter(v => v<=-SIZE).map(v => -v).reverse()); const n = line.length, P = new Float32Array(n*n*3), C = new Float32Array(n*n*3), ix = [];
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const x = line[i], z = line[j], k = (j*n+i)*3, y = abs(x)<SIZE&&abs(z)<SIZE?0:height(x,z)-(abs(x)<=SIZE&&abs(z)<=SIZE?.02:0); P[k] = x; P[k+1] = y; P[k+2] = z; tint(x,z,y,C,k); if(i&&j&&!(line[i-1]>=-SIZE&&line[i]<=SIZE&&line[j-1]>=-SIZE&&line[j]<=SIZE)){ const q = j*n+i; ix.push(q-n-1,q-1,q-n,q-n,q-1,q); } }
  return landMesh(P,C,new THREE.BufferAttribute(new Uint32Array(ix),1),true);
}

// ── Roads
const TOP = .1, KERB = .17;               // height of the carriageway and of the pavement above the line of the road
const side = (e,s,o,up,flip) => { const q = on(e,s,TMP), g = flip?-1:1; return [q[0]-q[3]*o*g,q[4]+up,q[1]+q[2]*o*g]; }, TMP = [];
// What systems lay on roads and junctions, and what they put beside them: (P: Paving,B: Paving of bridges,…)
const PAVE = {edge:[],node:[]}, FURNISH = [];
function paveEdge(P,B,e){
  if(isRail(e)) return paveTrack(P,B,e);
  const R = ROADS[e.k], b0 = backOf(e,e.a), b1 = backOf(e,e.b), n = max(1,ceil((e.len-b0-b1)/2)), ss = Array.from({length:n+1},(_,i) => lerp(b0,e.len-b1,i/n)), L = ss.map(s => s-b0), len = L[n], line = (o,up) => ss.map(s => side(e,s,o,up)), hw = R.hw, w = hw+R.side;
  const zebra = id => { const J = joint(id); return R.lanes&&J.list.length>2&&len>9&&(isBig(e.k)||J.wide>3||hash(id,7)<.3)?0:-1; };
  if(!R.lanes) P.strip(line(-w,TOP+.02),line(w,TOP+.02),R.kind||9,-1,1,L,len); else { P.strip(line(-hw,TOP),line(hw,TOP),R.kind,-hw*(e.k==="lane"?1.2:1),hw*(e.k==="lane"?1.2:1),L,len,zebra(e.a),zebra(e.b)); for(const q of [-1,1]){ P.strip(line(hw*q,TOP),line(hw*q,KERB),4,0,0,L,len); P.strip(line(hw*q,KERB),line(w*q,KERB),0,0,1,L,len); P.strip(line(w*q,KERB),line(w*q,-.35),4,0,0,L,len); } }
  for(const f of PAVE.edge) f(P,e,line,L,len,b0,b1);
  // Where the road leaves the ground it lies on a deck with parapets, and stands on piers
  let run = []; const flush = () => { if(run.length>1) deck(B,e,run,w); run = []; }; for(const s of ss){ const o = on(e,s), g = height(o[0],o[1]); if(o[4]-g>1.6||isWet(o[0],o[1])&&o[4]>g-1) run.push(s); else flush(); } flush();
}
function deck(B,e,run,w){
  const d = 1.2, S_ = [max(0,run[0]-d),...run,min(e.len,run.at(-1)+d)].filter((s,i,l) => !i||s-l[i-1]>.05), l = (o,up) => S_.map(s => side(e,s,o,up)), L = S_, len = 0; B.strip(l(-w-.2,-.75),l(w+.2,-.75),4,0,0,L,len);
  for(const q of [-1,1]){ B.strip(l((w+.2)*q,-.75),l((w+.2)*q,.75),4,0,0,L,len); B.strip(l((w+.2)*q,.75),l((w+.02)*q,.75),4,0,0,L,len); B.strip(l((w+.02)*q,.75),l((w+.02)*q,.1),4,0,0,L,len); }
  const a = run[0], b = run.at(-1), n = floor((b-a)/11); for(let i=0;i<=n;i++){ const s = n?lerp(a+2,b-2,i/n):(a+b)/2, o = on(e,s), g = height(o[0],o[1]), y = o[4]-.7; if(y-g<.9) continue; const under = [...D.roads.near(o[0],o[1],w+1)].some(id => id!==e.id&&abs(on(edge(id),nearest(edge(id),o[0],o[1]).s)[4]-o[4])>1.6&&nearest(edge(id),o[0],o[1]).d<edge(id).hw+1.4); if(under) continue; V.piers.push([o[0],g-.4,o[1],atan2(o[2],o[3]),w,y-g+.4]); }
}
function paveNode(P,n){
  if(railNode(n.id)) return paveRailNode(P,n);
  const J = joint(n.id), y = n.y; if(!J.list.length||J.smooth) return; const l = J.list, at = (a,o,up) => side(edge(a.e),edge(a.e).a===n.id?a.back:edge(a.e).len-a.back,o,up,edge(a.e).a!==n.id), k = l[0].car?7:9;
  if(l.length===1){ const a = l[0], w = l[0].car?a.side:0, r = a.car?bulb(a):a.hw+a.side, ring = (R,up) => { const f = Math.asin(min(1,(R===r?a.hw:a.hw+w)/R)), o = []; for(let i=0;i<=16;i++){ const g = a.ang+f+(2*PI-2*f)*i/16; o.push([n.x+cos(g)*R,y+up,n.z+sin(g)*R]); } return o; }, A = ring(r,a.car?TOP:TOP+.02); P.fan([n.x,y+(a.car?TOP:TOP+.02),n.z],[...A,A[0]],k); if(a.car){ P.strip(A,ring(r,KERB),4,0,0); P.strip(ring(r,KERB),ring(r+w,KERB),0,0,1); const air = isWet(n.x,n.z)&&y>height(n.x,n.z)-1||y-height(n.x,n.z)>1.6; P.strip(ring(r+w,KERB),ring(r+w,air?-.9:-.35),4,0,0); if(air) P.fan([n.x,y-.9,n.z],[...ring(r+w,-.9),ring(r+w,-.9)[0]].reverse(),4); } return; }
  const out = [], bend = (A,da,B,db) => { const q = da[0]*db[1]-da[1]*db[0], t = abs(q)<.12?null:((B[0]-A[0])*db[1]-(B[2]-A[2])*db[0])/q, m = t===null||t>0||t<-14?[(A[0]+B[0])/2,(A[2]+B[2])/2]:[A[0]+da[0]*t,A[2]+da[1]*t]; return Array.from({length:7},(_,i) => { const p = bezAt([A[0],A[2]],m,[B[0],B[2]],i/6); return [p[0],lerp(A[1],B[1],i/6),p[1]]; }); };
  l.forEach((a,i) => { const b = l[(i+1)%l.length], c = (up,extra) => bend(at(a,a.hw+(extra?a.side:0),up),a.d,at(b,-b.hw-(extra?b.side:0),up),b.d), up = a.car?TOP:TOP+.02, I = c(up,!a.car); out.push(at(a,a.car?-a.hw:-a.hw-a.side,up),...I); if(a.car){ const K = c(KERB), O = c(KERB,true); P.strip(I,K,4,0,0); P.strip(K,O,0,0,1); P.strip(O,c(-.35,true),4,0,0); } });
  P.fan([n.x,sum(out,p => p[1])/out.length,n.z],[...out,out[0]],k); for(const f of PAVE.node) f(P,n,J);
}
function makeRoads(i,j){
  const id = i*99+j, old = V.roads.get(id); free_(old);
  const g = new THREE.Group(), P = new Paving(), B = new Paving(); V.piers = []; for(const e of S.edges.values()){ const c = e.p[e.p.length>>1]; if(blockOf(c[0])===i&&blockOf(c[1])===j) paveEdge(P,B,e); } for(const n of S.nodes.values()) if(blockOf(n.x)===i&&blockOf(n.z)===j) paveNode(P,n);
  P.mesh(g); B.mesh(g,true); if(V.piers.length){ const I = new Inst(g,unitBox(),wallMat,V.piers.length*2,true); for(const [x,y,z,r,w,h] of V.piers){ I.put(x,y,z,r,w*1.1,h,.9,STONE); I.put(x,y+h-.45,z,r,w*2,.45,1.1,STONE); } I.done(); } furnish(g,i,j); for(const f of FURNISH) f(g,(x,z) => blockOf(x)===i&&blockOf(z)===j); V.root.add(g); V.roads.set(id,g);
}
// ── Trees that nobody planted
const seasonKey = c => [LEAF===AUTUMN,LEAF===BARK,c.bare].join();
const treesOf = (parent,l,far) => { const o = {}; for(const t of l) (o[t[3]?"fir":V.clima.bare?"bare":"wild"] ||= []).push(t); for(const k in o){ const I = new Inst(parent,TREE[k](),treeMat,o[k].length,false,!far); for(const [x,y,z,fir,q] of o[k]){ const s = 1.05+hash(q,14)*.8; I.put(x,y-.12,z,hash(q,15)*6,s,s*(.95+hash(q,16)*.35),s,fir?FIR[q%3]:LEAF[q%5]); } I.done(); I.m.computeBoundingSphere(); I.m.frustumCulled = true; } };
function makeWoods(i,j){
  const id = i*99+j, l = [], g = new THREE.Group(), x0 = i*BLOCK, z0 = j*BLOCK; free_(V.woods.get(id)); for(let b=floor(z0/CELL);b<=min(WOOD-1,floor((z0+BLOCK)/CELL));b++) for(let a=floor(x0/CELL);a<=min(WOOD-1,floor((x0+BLOCK)/CELL));a++){ const n = b*WOOD+a, t = !S.felled.has(n)&&wildTree(n); if(!t||blockOf(t.x)!==i||blockOf(t.z)!==j) continue; const y = floorAt(t.x,t.z); if(y>-.3) l.push([t.x,y,t.z,t.fir,t.q]); }
  treesOf(g,l); drawThings(g,i,j); V.root.add(g); V.woods.set(id,g); banksOf(id,x0-SIZE,z0-SIZE,g);
}
// Where land meets water: beds of reeds in the shallows, stones, tufts on the bank. Seen from near only. Nothing where somebody has built
function banksOf(id,x0,z0,g){
  V.near.delete("s"+id); const reeds = [], stones = [], tufts = [], n = 100; for(let a=0;a<n;a++) for(let b=0;b<n;b++){ const k = (floor(x0/.8)+a)*733+(floor(z0/.8)+b)*19, x = x0+(a+hash(k,771))*.8, z = z0+(b+hash(k,772))*.8, w = D.wetFar(x,z); if(w<-3.4||w>2.4) continue; const y = height(x,z); if(y<-1.5||y>.9) continue; const m = vnoise(x/9+40,z/9+S.seed%37), q = hash(k,773), what = y<-.06&&m>.44?q<.75:m<.5&&w>-1.6&&q<.05+.5*max(0,.44-m)?2:y>-.05&&q<.42-.1*max(0,-w)?3:0; if(!what) continue;
    let ok = true; for(const e of D.roads.near(x,z,4)) if(nearest(edge(e),x,z).d<edge(e).hw+1) ok = false; for(const l of D.lots.near(x,z,1)) if(toLot(lot(l),x,z)<.8) ok = false; for(const t of D.things.near(x,z,2)){ const T_ = S.things.get(t); if(hypot(T_.x-x,T_.z-z)<THINGS[T_.k].rad+.5) ok = false; } if(!ok||areaAt(x,z)) continue; const h = floorAt(x,z), s = hash(k,774), r = hash(k,775)*6; if(what===true) reeds.push([x,h-.05,z,r,.8+.5*s,1+.6*s,.8+.5*s,lin(["#8f9a5a","#7f8d4c","#a09a62","#87904f"][floor(s*4)])]); else if(what===2) stones.push([x,h-.12*(1+s),z,r,.35+.75*s*s,.35+.5*s,.35+.75*s*s,lin(["#8f8b82","#9b958a","#7f7d76"][floor(s*3)])]); else tufts.push([x,h-.16,z,r,.4+.35*s,.34+.36*s,.4+.35*s,lin(["#6f8344","#7f8d49","#8f9455","#65793d"][floor(s*4)])]); }
  if(reeds.length+stones.length+tufts.length) V.near.set("s"+id,{got:{reeds:[[PLANT.reeds,() => treeMat,0],reeds],stones:[[PLANT.boulder,() => propMat,0],stones],tufts:[[PLANT.reeds,() => treeMat,0],tufts]},g:null,to:g,x:x0+BLOCK/2,z:z0+BLOCK/2}); }
// Beyond the building land: woods on the hills, thinner with the distance
function farWoods(){ free_(V.farWoods); const g = V.farWoods = new THREE.Group(), l = []; for(let i=0;i<(innerWidth<700?9000:20000);i++){ const a = hash(i,11)*2*PI, r = SIZE+(hash(i,12)**1.4)*420, x = cos(a)*r*1.05, z = sin(a)*r*1.05; if(abs(x)<=SIZE&&abs(z)<=SIZE||vnoise(x/52+20+S.seed%61,z/52)*.7+vnoise(x/15,z/15+8)*.3<.5+hash(i,13)*.1||D.wetFar(x,z)>-4||[...D.roads.near(x,z,5)].some(id => nearest(edge(id),x,z).d<6)) continue; const y = D.high(x,z); l.push([x,y,z,vnoise(x/60+S.seed%13,z/60+70)+y*.012>.54,i]); } treesOf(g,l,true); V.root.add(g); }
// The look of the month: meadow, leaves and snow. Everything with leaves is drawn again when they turn
let monthSeen = -1;
function drawSeason(){
  const m = month(); if(m!==monthSeen){ monthSeen = m; const c = climate(V.C,seasonDay()); V.clima = W.clima = clima = c; LEAF = c.leaf; if(seasonKey(c)!==V.season){ V.season = seasonKey(c); for(let i=0;i<NB;i++) for(let j=0;j<NB;j++) for(const k of "rlyw") wait[k].add(i*99+j); farWoods(); } }
  V.straw.value += (V.clima.straw-V.straw.value)*.02; const pick_ = SKIES[SHOOT.sky||S.opts.sky], w = pick_?{cover:0,rain:0,storm:0,...pick_}:SKY_.now?.()||weatherAt(S.tick), cold = V.clima.temp<1.5; goal.cover = w.cover; goal.rain = cold?0:w.rain; goal.storm = cold?0:w.storm; goal.snow = pick_?w.snow||0:cold?w.rain:0; if(pick_){ goal.rain = w.rain; goal.storm = w.storm; } goal.dust = 0; const s0 = V.clima.snow0 ??= V.clima.snow; V.clima.snow = pick_?s0:max(s0,SKY_.snow?.()||0);
}
// SKY_.now(): the weather while a system makes it, SKY_.snow(): how much of the ground is white
// Make the marked blocks again, not more than a few milliseconds of them in one frame
let wait = {g:new Set(),r:new Set(),l:new Set(),y:new Set(),w:new Set()};
function flushView(all){
  nightfall(); nearby();
  for(const [what,x,z,r] of D.dirty){ for(let i=blockOf(x-r);i<=blockOf(x+r);i++) for(let j=blockOf(z-r);j<=blockOf(z+r);j++){ const k = i*99+j; if(what!=="s"&&what!=="w") wait.g.add(k); if(what!=="s"&&what!=="t") wait.w.add(k); if(what==="r") wait.r.add(k); if(what==="l"||what==="s") wait.l.add(k); if("rls".includes(what)) wait.y.add(k); } } D.dirty.clear(); if(!wait.g.size&&!wait.r.size&&!wait.l.size&&!wait.y.size&&!wait.w.size) return;
  const t = performance.now(); for(const [set,f] of [[wait.r,makeRoads],[wait.l,makeLots],[wait.y,makeYards],[wait.g,makeGround],[wait.w,makeWoods]]) for(const k of set){ if(!all&&performance.now()-t>9) return; set.delete(k); f(floor(k/99),k%99); } renderer.shadowMap.needsUpdate = true;
}

// ── Buildings, by the catalogue of GitCity: buildLot() draws a plot into whatever W offers, here into lists that become instances of exactly that size
const LIST = {boxes:[unitBox,() => wallMat,1],cyls:[unitCyl,() => cylMat,1],posts:[() => new THREE.CylinderGeometry(.5,.5,1,7,1).translate(0,.5,0),() => wallMat,1],roofs:[unitGable,() => roofMat],hips:[unitHip,() => roofMat],squares:[unitPagoda,() => roofMat],east:[unitEast,() => roofMat],domes:[unitDome,() => shellMat,1],vaults:[unitVault,() => shellMat,1],lotTrees:[() => TREE[V.C.tree==="leaf"&&V.clima.bare?"bare":V.C.tree](),() => treeMat]};
LOFT.forEach((f,i) => LIST["loft"+i] = [f,() => cylMat,1]);
const typeOf = {}; const catalogue = (n,era="modern") => typeOf[era+n]||(typeOf[era+n] = (TYPES[era]||TYPES.modern).find(t => t.n===n));
function drawPlot(l,F){
  F.y = l.y-.02; const b = l.b, W0 = W; if(!b) return; F.C = eraC(b.era); F.use(b.era); F.dark = lightsOf(l)*100; V.lit?.set(l.id,F.dark); W = F; try{ if(S.tick<b.done) site(l,F); else { const v = b.v, t = catalogue(b.k,b.era); buildLot({id:l.look??l.id,park:!!t?.park,x:l.x,z:l.z,rot:l.rot,w:l.w,d:l.d,size:l.size,c:clamp(.1+v*.08,0,1),com:USES[l.use]?.of!=="home",ind:USES[l.use]?.of==="work",e:{w:edge(l.e)&&isBig(edge(l.e).k)?2:1},ev:Array.from({length:12},(_,i) => i<=v?0:Infinity),kind:{[v]:t||null}},0,1,0); } }finally{ W = W0; }
}
// What the windows of a building tell at night: 0 nothing special, 1 no power, 2 to 10 the share of it that is lived or worked in, in eighths
const lightsOf = l => { if(!up(l)) return 0; if(dark(l)) return 1; const R = room(l), J = jobs(l), v = free()?1:R?l.b.r/R:J?.25+.75*l.b.n/J:1; return v>=.94?0:2+clamp(ceil(v*8),0,8); };
// Somebody has moved in or out: the building is drawn again, some at a time, before evening comes
let litAt = 0; function nightfall(){ const L = V.lots_ ||= []; if(litAt>=L.length){ litAt = 0; V.lots_ = [...S.lots.values()].filter(l => l.b); return; } for(let i=0;i<20&&litAt<L.length;i++){ const l = L[litAt++]; if(l.b&&V.lit.has(l.id)&&lightsOf(l)*100!==V.lit.get(l.id)) wait.l.add(blockOf(l.x)*99+blockOf(l.z)); } }
// A building site: levelled soil, a fence, then floor after floor on posts, with a crane beside a tall one
function site(l,F){
  const c = cos(l.rot), s = sin(l.rot), B = (x,y,z,w,h,d,col,a=0) => F.boxes.put(l.x+c*x+s*z,y,l.z-s*x+c*z,l.rot+a,w,h,d,hex(col),.3,0), n = stage(l,S.tick), f = min(9,1+floor(FLOORS_[l.b.v]*.6)), k = n?min(f,ceil(f*n/4)):0, w = l.w*.7, d = l.d*.66;
  B(0,0,0,l.w-.2,.08,l.d-.2,"#8a7658"); for(const q of [-1,1]){ for(let i=0;i<=floor(l.d/1.6);i++) B(q*(l.w/2-.15),0,-l.d/2+.2+i*1.55,.06,.62,.06,"#b8b2a4"); B(q*(l.w/2-.15),.34,0,.03,.24,l.d-.4,"#c9702f"); } B(0,.34,-l.d/2+.15,l.w-.4,.24,.03,"#c9702f");
  if(!n){ B(-l.w*.2,.08,0,1.1,.35,1.6,"#6f5a3e",.4); B(l.w*.22,.08,-.4,.75,.5,1.3,"#d9a62e",.7); B(l.w*.22,.55,-.75,.6,.35,.5,"#2a2f33",.7); return; } for(let i=0;i<k;i++){ B(0,.1+i*1.1,0,w,.14,d,"#a7a39a"); if(i<k-1||n===4) for(const x of [-1,0,1]) for(const z of [-1,1]) B(x*w*.45,.2+i*1.1,z*d*.42,.14,1,.14,"#8e8b84"); } if(n>2) for(const z of [-1,1]) for(let i=0;i<k-1;i++) B(0,.24+i*1.1,z*d*.5,w,.72,.05,"#7f8f86");
  if(f>3){ const h = f*1.1+4, x = l.w*.42, z = -l.d*.38; B(x,0,z,.28,h,.28,"#d9a62e"); B(x-l.w*.32,h,z,l.w*1.05,.2,.2,"#d9a62e"); B(x+l.w*.17,h-.5,z,.5,.5,.4,"#7c7f80"); B(x-l.w*.6,h-2.2,z,.04,2.2,.04,"#30363a"); }
}
function makeLots(i,j){
  const id = i*99+j, s = shelves(), n_ = shelves(), g = new THREE.Group(), count_ = () => Object.fromEntries(Object.entries(s.got).map(([k,q]) => [k,q[1].length])); free_(V.lots.get(id)); V.near.delete(id); for(const [k,m] of V.marks) if(m.block===id){ drop_(m); V.marks.delete(k); }
  for(const l of S.lots.values()) if(l.b&&blockOf(l.x)===i&&blockOf(l.z)===j){ if(l.size==="M"&&S.tick>=l.b.done&&(catalogueAll(),markOf.has(l.b.k))){ const m = markGroup(l.b.k); m.block = id; m.g.position.set(l.x,l.y,l.z); m.g.rotation.y = l.rot; V.root.add(m.g); V.marks.set(l.id,m); } else { const was = count_(); drawPlot(l,s.F); if(S.tick>=l.b.done) PLOT_PAINT.forEach(f => f(l,s.got,was)); if(S.tick>=l.b.done&&l.use!=="green"&&l.size!=="M"){ n_.F.C = s.F.C; n_.F.use(); n_.F.y = l.y-.02; n_.F.dark = 0; dress(l,n_.F,piecesOf(l,s.got,was)); } } } bake(g,s.got); V.near.set(id,{got:n_.got,g:null,to:g,x:(i+.5)*BLOCK-SIZE,z:(j+.5)*BLOCK-SIZE}); V.root.add(g); V.lots.set(id,g); W.marks = [...V.marks.values()]; if(W.marks.length) dirty = true;
}
// Systems that change the colours of a plot once its pieces lie in the lists: (plot,lists,lengths before)
const PLOT_PAINT = [];
// Systems that draw more around a finished plot: (plot,lists,lists of what is seen from near only,ground: {turf(outline,colour),hard(outline,kind of paving),y(x,z): height of the land as it is drawn}).
// Kept apart from the houses, which are drawn again whenever their lights change
const AROUND = [];
function makeYards(i,j){
  const id = i*99+j, s = shelves(), n_ = shelves(), g = new THREE.Group(), lie = grounds_(); free_(V.yards.get(id)); V.near.delete("y"+id); for(const l of S.lots.values()) if(l.b&&S.tick>=l.b.done&&blockOf(l.x)===i&&blockOf(l.z)===j) for(const f of AROUND) f(l,s.F,n_.F,lie);
  lie.done(g); bake(g,s.got); if(Object.values(n_.got).some(q => q[1].length)) V.near.set("y"+id,{got:n_.got,g:null,to:g,x:(i+.5)*BLOCK-SIZE,z:(j+.5)*BLOCK-SIZE}); V.root.add(g); V.yards.set(id,g);
}
// Pieces of ground of a block, drawn as two meshes however many they are
function grounds_(){ const at = seenFloor(), P = new Paving(), pos = [], col = [], ix = []; let n = 0; const up = () => .02+.004*(n++%7); return {at,y(x,z){ const a = floor(x/STEP)*STEP, b = floor(z/STEP)*STEP, u = (x-a)/STEP, v = (z-b)/STEP, B = at(a+STEP,b), C_ = at(a,b+STEP); if(u+v<=1){ const A = at(a,b); return A+(B-A)*u+(C_-A)*v; } const E_ = at(a+STEP,b+STEP); return E_+(C_-E_)*(1-u)+(B-E_)*(1-v); },turf(p,c){ const k = pos.length; drape(p,at,up(),null,0,pos,ix); for(let i=k;i<pos.length;i+=3) for(let j=0;j<3;j++) col.push(c[j]*(.86+.28*vnoise(pos[i]*.6,pos[i+2]*.6))); },hard(p,kind,more=.03){ drape(p,at,up()+more,P,kind,pos,ix); },
  // Level between two lines of points, from the pavement to a wall
  level(a,b,kind){ P.strip(a,b,kind,0,1); },
  done(g){ P.mesh(g); if(!ix.length) return; const geo = new THREE.BufferGeometry(); geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3)); geo.setIndex(ix); geo.computeVertexNormals(); const m = new THREE.Mesh(geo,V.land); m.receiveShadow = true; g.add(m); }}; }
// What was put down for a plot since the lists had these lengths, as [x,y,z,turn,width,height,depth]
function piecesOf(l,got,was){ const o = []; for(const k in got){ const q = got[k][1], tree = k.endsWith("lotTrees"), auto = k.startsWith("auto_"); if(k.endsWith("roofs")||k.endsWith("hips")||k.endsWith("east")||k.endsWith("squares")) continue; for(let i=was[k]||0;i<q.length;i++) o.push(tree?[q[i][0],l.y,q[i][2],0,.36,1,.36]:auto?[q[i][0],l.y,q[i][2],q[i][3],.95,.7,1.9]:q[i]); } return o; }
// Small things are made when the camera comes near for the first time, and hidden when it goes
const NEAR_ = 130;
function nearby(){ const c = camera.position, far = quality?NEAR_:NEAR_*.55; for(const n of V.near.values()){ const d = hypot(max(0,abs(c.x-n.x)-BLOCK/2),max(0,abs(c.z-n.z)-BLOCK/2),c.y); if(!n.g){ if(d>far) continue; n.g = new THREE.Group(); bake(n.g,n.got); n.got = null; n.to.add(n.g); dirty = true; return; } const v = d<far*(n.g.visible?1.12:1); if(v!==n.g.visible){ n.g.visible = v; dirty = true; } } }
// Lists that take the pieces buildLot() puts down, and the meshes made of them
function shelves(){ const F = {C:V.C,type:"play",y:0,lofts:[]}, got = {}, made = {};
  F.use = era => { const L = partsOf(era), id = L===LIST?"":era; if(!made[id]){ const m = made[id] = {lofts:[]}; for(const k in L){ const l = [], o = {n:0,put(x,y,z,...a){ if(F.dark&&a.length>5) a[5] += F.dark; l.push([x,y+F.y,z,...a]); }}; got[id+k] = [L[k],l]; if(k.startsWith("loft")) m.lofts[+k.slice(4)] = o; else m[k] = o; } } Object.assign(F,made[id]); }; F.use();
  F.autos = v => { if(F.C.era) return null; const k = kindOf(v*1e4), id = "auto_"+k; if(!got[id]){ const l = [], o = {n:0,put(x,y,z,...a){ l.push([x,y+F.y,z,...a]); }}; got[id] = [[() => fleetGeo(k).clone(),() => V.wheelMat ||= wheelMat(),0],l]; made[id] = o; } return {list:made[id],col:paintOf(v*1e4)}; }; return {F,got}; }
// Egypt and the Wild West have pieces of their own in some of the lists: their towns put them there, and here they do it for an empty one
const partsOf = era => { const f = {egypt:egyptProps,west:westProps}[era], tree = era&&eraC(era).tree, k = f?era:""; if(!f&&tree!=="palm") return LIST; V.parts ||= {}; if(V.parts[era]) return V.parts[era]; const L = {...LIST}; if(tree==="palm") L.lotTrees = [TREE.palm,() => treeMat];
  if(f){ const none = {children:[],add(){}}, w = {root:none,lofts:[],trees:[],wild:[],wildM:[],poles:{m:{}},C:{hubs:[]},streetTrees:{m:{},n:0,put(){},done(){}}}; f(w); const own = q => [() => q.m.geometry.clone(),() => q.m.material,q.s?1:0]; for(const n in w) if(w[n]?.m?.geometry&&n in LIST) L[n] = own(w[n]); w.lofts.forEach((q,i) => { L["loft"+i] = own(q); }); } return V.parts[era] = L; };
function bake(g,got){ for(const k in got) if(got[k][1].length){ const [[geo,mat,st],list] = got[k], q = new Inst(g,geo(),mat(),list.length,!!st); for(const a of list) q.put(...a); q.done(); q.m.computeBoundingSphere(); q.m.frustumCulled = true; } }
const free_ = g => { if(!g) return; g.traverse(o => { if(o.isInstancedMesh) o.dispose(); if(o.geometry) o.geometry.dispose(); }); g.removeFromParent(); };
// How tall a plot is, for pointing at it
const tallness = l => !l.b?.v?0:S.tick<l.b.done?3:l.size==="M"?markSize(l.b.k)[2]:l.use==="green"?1.2:l.use==="low"||l.use==="old"&&l.b.v<3?3:FLOORS_[l.b.v]*1.15+2;
