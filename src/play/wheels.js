// ───────── Cars, lorries, buses ─────────
// Each kind is one mesh, built from cross sections along its length (z, forwards is +). A corner carries a colour and a kind of surface: 0 painted in the colour of the vehicle, 1 as given, 2 glass, 3 lamp
class Hull{
  constructor(){ this.p = []; this.c = []; }
  tri(a,b,c,col,k){ for(const v of [a,b,c]){ this.p.push(...v); this.c.push(...col,k); } }
  quad(a,b,c,d,col,k){ this.tri(a,b,c,col,k); this.tri(a,c,d,col,k); }
  // S: [z, half width below, half width above, from, to]
  loft(S,col,k = 0,open = false){ col = lin(col); const R = S.map(([z,b,t,y0,y1]) => [[-b,y0,z],[b,y0,z],[t,y1,z],[-t,y1,z]]); for(let i=1;i<R.length;i++) for(let j=0;j<4;j++) if(!open||j!==2) this.quad(R[i-1][j],R[i-1][(j+1)%4],R[i][(j+1)%4],R[i][j],col,k); for(const q of [R[0],R.at(-1)]) this.quad(...q,col,k); return this; }
  box(x,y,z,w,h,d,col,k = 1){ const q = [[z-d/2,w/2,w/2,y,y+h],[z+d/2,w/2,w/2,y,y+h]], n = this.p.length; this.loft(q,col,k); for(let i=n;i<this.p.length;i+=3) this.p[i] += x; return this; }
  // A wheel on each side: tyre, rim, and the dark of the arch behind it
  axle(z,w,r,t = .13){ const T = lin("#141517"), H = lin("#a3a7a9"), A = lin("#0c0d0e"), n = 14; for(const s of [-1,1]){ const o = s*(w/2+.008), i = o-s*t, P = (R,x,j) => [x,r+R*sin(j/n*2*PI),z+R*cos(j/n*2*PI)]; for(let j=0;j<n;j++){ this.quad(P(r,o,j),P(r,o,j+1),P(r,i,j+1),P(r,i,j),T,1); this.quad(P(r,o,j),P(r,o,j+1),P(r*.62,o,j+1),P(r*.62,o,j),T,1); this.tri(P(r*.62,o,j),P(r*.62,o,j+1),[o-s*.02,r,z],H,1); if(j<n/2) this.quad(P(r*.98,o-s*.005,j),P(r*1.2,o-s*.005,j),P(r*1.2,o-s*.005,j+1),P(r*.98,o-s*.005,j+1),A,1); } } return this; }
  done(){ const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute("aC",new THREE.Float32BufferAttribute(this.c,4)); g.computeVertexNormals(); return g; }
}
// Paint under a clear coat, glass, lamps, bare metal, rubber: see the kinds above Skin
const wheelMat = () => { const m = new THREE.MeshPhysicalMaterial({roughness:.3,metalness:0,clearcoat:1,clearcoatRoughness:.04,side:THREE.DoubleSide,envMapIntensity:1.15}); m.customProgramCacheKey = () => "wheels"; m.onBeforeCompile = s => { s.uniforms.uLit = U.uLit;
  s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aC;varying vec4 vW;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=vec4(aC.a<.5?instanceColor:aC.rgb,aC.a);");
  s.fragmentShader = s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vW;uniform float uLit;").replace("#include <color_fragment>","float vk=vW.a>1.2&&vW.a<1.6?0.:floor(vW.a+.5);diffuseColor.rgb=(vW.a>.2&&vW.a<.5||vW.a>1.25&&vW.a<1.35)&&!gl_FrontFacing?vec3(.05,.048,.044):vW.rgb;")
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=vk<.5?.42:vk<1.5?.75:vk<2.5?.05:vk<3.5?.16:vk<4.5?.3:.62;").replace("#include <metalnessmap_fragment>","float metalnessFactor=vk<.5?.18:vk>3.5&&vk<4.5?.9:0.;")
    .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.clearcoat=vk<.5?1.:vk>2.5&&vk<3.5?.7:0.;")
    .replace("#include <emissivemap_fragment>","if(vk>2.5&&vk<3.5)totalEmissiveRadiance+=vW.rgb*(.1+uLit*1.6);"); }; return m; };

// Panes and clear covers: they show what is behind them and reflect all the more the flatter one looks at them. aC: tint and how much of it
const paneMat = () => { const m = new THREE.MeshPhysicalMaterial({roughness:.03,metalness:0,transparent:true,depthWrite:false,premultipliedAlpha:true,side:THREE.DoubleSide,envMapIntensity:.9}); m.customProgramCacheKey = () => "panes"; m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aC;varying vec4 vW;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=aC;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vW;").replace("#include <color_fragment>","diffuseColor=vec4(vW.rgb*vW.a,1.);").replace("#include <opaque_fragment>","vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular;gl_FragColor=vec4(outgoingLight,clamp(vW.a+max(sp.r,max(sp.g,sp.b))*.35,0.,1.));").replace("#include <premultiplied_alpha_fragment>",""); }; return m; };

// What drives, by its name: (fine or not, a skin whose wheels are asked for apart) => skin. AUTOS: how many of a hundred cars are of a kind
const AUTOS = {hatch:17,saloon:14,rover:14,kei:11,estate:9,ev:8,van:7,suv:7,mini:5,panel:3,coupe:2,classic:2,pickup:1};
const KIT = {bus:n => busSkin(0,n),bus1:n => busSkin(1,n),bus2:n => busSkin(2,n),waste:wasteSkin,fire:fireSkin,aid:aidSkin}, FLEET = {}; for(const k in AUTOS) KIT[k] = (n,o) => carSkin(AUTO_[k],n,o); for(let i=0;i<7;i++) KIT["lorry"+i] = n => lorrySkin(i,n); for(let i=0;i<5;i++) for(const e of [0,1]) KIT["train"+i+e] = n => trainSkin(i,!!e,n); KIT.loco = locoSkin; KIT.box20 = containerSkin; for(let i=0;i<4;i++) KIT["wagon"+i] = n => wagonSkin(i,n);
const fleetGeo = k => (V.fleet ||= {})[k] ||= (FLEET[k]||(() => KIT[k](0).done()))();
// The fine one without its wheels, and where these are: [x,y,z,radius,width,rim,side] in units of the game. Made when the first one comes near
let looseWheels = null; const fineGeo = (k,n = 1) => (V.fine ||= {})[n>1?k+"+":k] ||= (() => { if(!KIT[k]) return {geo:fleetGeo(k).clone(),wheels:[]}; looseWheels = []; const s = KIT[k](n); const C = AUTO_[k]; const w = looseWheels; looseWheels = null; if(C) for(const z of [C.fa,C.ra]) for(const e of [-1,1]) w.push([e*(C.w/2-.125),C.r,z,C.r,.215,C.rim,e]); return {geo:s.done(),pane:s.pane?.done(),wheels:w.map(q => [q[0]/3,q[1]/3,q[2]/3,q[3]/3,q[4]/3,q[5],q[6]])}; })();
// Colours as they are seen on a street: white, black and greys first, the others here and there
const PAINT = [["#eceded",24],["#17191b",18],["#8e9498",13],["#5d6266",9],["#c3c7c9",8],["#34383b",5],["#1f3c66",5],["#7d1a18",4],["#3c6286",3],["#b3a999",2],["#2e4438",2],["#5a4a3e",2],["#a5281f",2],["#6d8288",1],["#c98a1e",1],["#7f9a6d",1]].map(([c,n]) => [lin(c),n]);
const byShare = (L,h) => { let t = h*sum(L,q => q[1]); for(const q of L) if((t -= q[1])<0) return q[0]; return L[0][0]; }, KINDS_ = Object.entries(AUTOS), kindOf = id => byShare(KINDS_,hash(id,82)), paintOf = id => kindOf(id)==="panel"?PAINT[hash(id,81)<.75?0:4][0]:byShare(PAINT,hash(id,81));
const underMat = () => { if(V.under_) return V.under_; const n = 64, a = new Uint8Array(n*n*4); for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const u = min(i,n-1-i)/n, v = min(j,n-1-j)/n, k = smooth(0,.2,u)*smooth(0,.09,v); a.set([0,0,0,rint(255*.78*k)],(j*n+i)*4); } const t = new THREE.DataTexture(a,n,n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return V.under_ = new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}); };
// Which vehicles are made out of parts when one stands beside them: PARTS[k] is true
const PARTS = Object.fromEntries([...Object.keys(AUTOS),"taxi","guard","mend","aid"].map(k => [k,true]));
// ── A yard of vehicles: near ones fine and with wheels of their own, the others light, the far ones as specks
const PLAIN_1 = [1,1,1];
class Garage{
  constructor(g,cap){ this.g = g; this.cap = cap; this.far = {}; this.fine = {}; this.panes = {}; this.rims = []; }
  list(k){ return this.far[k] ||= new Inst(this.g,fleetGeo(k).clone(),V.wheelMat ||= wheelMat(),/^lorry|^bus|^train|^wagon|^box/.test(k)?min(400,this.cap):AUTOS[k]?this.cap:120); }
  // The dark on the ground below a vehicle, which no map of shadows shows
  shade(k,x,y,z,r,p){ const b = this.sizes ||= {}, [w,l,m] = b[k] ||= (() => { const g = fleetGeo(k); g.computeBoundingBox(); const B = g.boundingBox; return [(AUTO_[k]?AUTO_[k].w/3:min(B.max.x-B.min.x,1.1))+.16,B.max.z-B.min.z+.16,(B.max.z+B.min.z)/2]; })(); (this.dark ||= new Inst(this.g,quad(),underMat(),this.cap+300,false,false)).put(x+sin(r)*m,y+.012+p*m,z+cos(r)*m,r,w,1,l,[1,1,1],0,0,p); }
  clear(){ if(this.dark) this.dark.n = 0; for(const o of [this.far,this.fine,this.panes]) for(const k in o) o[k].n = 0; for(const w of this.rims) if(w) w.n = 0; this.left = quality>1?70:quality?36:14; this.best = quality>1?26:quality?10:4; this.made = 0; }
  // run: how far it has rolled, steer: angle of the front wheels, p: slope
  put(k,x,y,z,r,col,run = 0,steer = 0,p = 0){
    const c = camera.position, d = hypot(x-c.x,y-c.y,z-c.z); if(d<130&&!/^train|^loco|^wagon|^box/.test(k)) this.shade(k,x,y,z,r,p); if(d>(quality?34:20)||this.left<=0||!KIT[k]) return this.list(k).put(x,y,z,r,1,1,1,col,0,0,p); this.left--;
    // The closest ones are put together out of parts. One kind is made in a picture, the lighter one stands in until then
    let K = k; if(PARTS[k]&&d<(quality?14:8)&&this.best>0&&(V.fine?.[k+"+"]||!this.made++)){ K = k+"+"; this.best--; }
    const G = fineGeo(k,K===k?1:2); (this.fine[K] ||= new Inst(this.g,G.geo.clone(),V.wheelMat ||= wheelMat(),60)).put(x,y,z,r,1,1,1,col,0,0,p); if(G.pane) (this.panes[K] ||= (() => { const I = new Inst(this.g,G.pane.clone(),V.paneMat ||= paneMat(),60,false,false); I.m.renderOrder = 2; return I; })()).put(x,y,z,r,1,1,1,PLAIN_1,0,0,p);
    const s = sin(r), n = cos(r); for(const [a,b,e,R,w,rim,side] of G.wheels){ const I = this.rims[rim] ||= new Inst(this.g,(() => { const q = new Skin(); wheelSkin(q,0,0,0,1,.65,rim,near_(quality)); return q.done(1); })(),V.wheelMat,700); if(I.n>=I.cap) continue; const i = I.n++, o = i*16, A = I.a, t = r+(e>0?steer:0), S_ = sin(t)*side, C_ = cos(t)*side, f = -run/R*side, sf = sin(f)*R, cf = cos(f)*R, W = w/.65;
      // turn about the upright, then about the axle: the columns are the axle, the wheel's up and its forwards
      A[o] = C_*W; A[o+1] = 0; A[o+2] = -S_*W; A[o+3] = 0; A[o+4] = S_*sf; A[o+5] = cf; A[o+6] = C_*sf; A[o+7] = 0; A[o+8] = S_*cf; A[o+9] = -sf; A[o+10] = C_*cf; A[o+11] = 0; A[o+12] = x+n*a+s*e; A[o+13] = y+b+p*e; A[o+14] = z-s*a+n*e; A[o+15] = 1; I.c.set([.5,.5,.5],i*3); } }
  done(){ this.dark?.done(); for(const o of [this.far,this.fine,this.panes]) for(const k in o) o[k].done(); for(const w of this.rims) if(w) w.done(); }
}
const near_ = q => q>1?26:16;
