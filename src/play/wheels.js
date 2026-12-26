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
  axle(z,w,r,t = .13){ const T = lin("#141517"), H = lin("#a3a7a9"), A = lin("#0c0d0e"), n = 14; for(const s of [-1,1]){ const o = s*(w/2+.008), i = o-s*t, P = (R,x,j) => [x,r+R*sin(j/n*2*PI),z+R*cos(j/n*2*PI)]; for(let j=0;j<n;j++){ this.quad(P(r,o,j),P(r,o,j+1),P(r,i,j+1),P(r,i,j),T,1); this.quad(P(r,o,j),P(r,o,j+1),P(r*.62,o,j+1),P(r*.62,o,j),T,1); this.tri(P(r*.62,o,j),P(r*.62,o,j+1),[o+s*.006,r,z],j%2?H:lin("#535e64"),1); if(j<n/2) this.quad(P(r*.98,o-s*.005,j),P(r*1.2,o-s*.005,j),P(r*1.2,o-s*.005,j+1),P(r*.98,o-s*.005,j+1),A,1); } } return this; }
  done(){ const g = new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute("aC",new THREE.Float32BufferAttribute(this.c,4)); g.computeVertexNormals(); return g; }
}
// A passenger car from the shape of its side. m: bonnet, foot of the windscreen, front and back of the roof, foot of the rear window, boot, all as z; heights of sill, bonnet, belt, boot, roof
function autoGeo({len = 1.74,w = .74,bon,ws,rf,rb,rw,sill = .15,hb = .4,belt = .46,ht = .45,roof = .645,tail = 0,wheel = .135}){
  const L = len/2, b = w/2, q = new Hull(), g = b-.035, t = b-.095, glass = "#344958";
  // Follow the belt line with a chamfered shoulder and a tucked-in sill.
  const shell = [
    [-L,b-.088,ht-.075],[min(-L+.052,rw-.008),b-.029,ht-.018],
    [rw,b-.008,lerp(ht,belt,.65)],[(rw+ws)/2,b,belt],
    [ws,b-.008,belt],[bon,b-.018,hb+.016],
    [(bon+L-.105)/2,b-.022,hb+.004],[L-.105,b-.043,hb-.022],[L-.04,b-.063,hb-.044],[L,b-.103,hb-.076]
  ].map(([z,x,h]) => [
    [-x+.032,sill,z],[x-.032,sill,z],[x,sill+.045,z],[x,h-.052,z],
    [x-.043,h,z],[-x+.043,h,z],[-x,h-.052,z],[-x,sill+.045,z]
  ]);
  const paint = lin("#ffffff");
  for(let i=1;i<shell.length;i++){
    const a=shell[i-1], b=shell[i];
    for(let j=0;j<8;j++){ const k=(j+1)%8; q.quad(a[j],a[k],b[k],b[j],paint,0); }
  }
  for(const end of [shell[0],shell.at(-1)]) for(let i=1;i<7;i++) q.tri(end[0],end[i],end[i+1],paint,0);
  // Taper the glass towards a crowned roof. Vans keep a level cargo section.
  const rise = roof>.85?.009:tail?.024:.039;
  q.loft([[rw-.01,g,g,belt-.06,belt-.05],
    [lerp(rw,rb,.74),g,t+.018,belt-.06,lerp(belt-.05,roof,.8)],
    [rb,g-.004,t,belt-.06,roof],[rf,g-.004,t,belt-.06,roof],
    [lerp(rf,ws,.29),g,t+.018,belt-.06,lerp(roof,belt-.05,.24)],
    [ws+.01,g,g,belt-.06,belt-.05]],glass,2);
  q.loft([[rb-.036,t-.01,t-.045,roof-.021,roof-.007],
    [rb+.034,t+.009,t-.021,roof-.016,roof+.018],
    [lerp(rb,rf,.54),t+.01,t-.018,roof-.01,roof+.014+rise],
    [rf-.033,t+.01,t-.018,roof-.012,roof+.017],
    [rf+.048,t-.014,t-.046,roof-.026,roof-.013]],"#fff");
  // Raised wheel lips meet the body outside the dark tyre recess.
  for(const s of [-1,1]) for(const z of [L-.36,-L+.36]){
    const arch = (i,r,x) => [s*(b+x),wheel+r*sin(i*PI/10),z+r*cos(i*PI/10)];
    for(let i=0;i<10;i++){
      const a = j => arch(j,wheel*1.13,.014), c = j => arch(j,wheel*1.28,-.022);
      q.quad(a(i),a(i+1),c(i+1),c(i),tail&&sill>.18?lin("#303335"):paint,tail&&sill>.18?1:0);
    }
  }
  // Pillars, doors, sills, mirrors
  const P = (z0,z1,d) => { for(const s of [-1,1]) q.quad([s*(g+.006),belt-.03,z0-d],[s*(g+.006),belt-.03,z0+d],[s*(t+.007),roof-.005,z1+d],[s*(t+.007),roof-.005,z1-d],lin("#fff"),0); }; P(ws+.005,rf+.012,.022); P(lerp(rf,rb,.52),lerp(rf,rb,.52),.016); P(tail?rb-.02:rw+.03,rb+.005,tail?.03:.045);
  const trim = "#202930";
  for(const s of [-1,1]){
    q.box(s*(b-.012),sill-.02,0,.034,.042,len*.51,trim);
    q.box(s*(g+.025),belt-.006,ws-.065,.078,.037,.061,"#fff",0);
    q.box(s*(g+.05),belt+.001,ws-.098,.054,.025,.009,"#879da6");
    const seam=lerp(rf,rb,.52);
    q.box(s*(b+.001),sill+.02,seam,.006,belt-sill-.072,.008,trim);
    for(const z of [seam+.08,rb+.075]) q.box(s*(b-.003),belt-.09,z,.023,.017,.085,"#a6b0b5");
    q.box(s*(b-.151),hb-.133,L-.023,.157,.044,.057,"#fff4d9",3);
    q.box(s*(b-.113),ht-.145,-L+.018,.146,.061,.047,"#a51319",3);
    q.box(s*(b-.111),.193,L-.013,.073,.023,.036,trim);
  }
  q.box(0,hb-.144,L-.009,w-.475,.066,.037,trim);
  q.box(0,sill-.023,L-.037,w-.14,.048,.082,trim);
  q.box(0,sill+.018,L-.005,w-.33,.054,.035,"#101518");
  q.box(0,sill+.03,L+.012,.165,.04,.008,"#dfdfd9");
  q.box(0,sill-.021,-L+.035,w-.16,.058,.078,trim);
  q.box(0,ht-.193,-L,.196,.052,.017,"#deded9");
  return q.axle(L-.36,w,wheel).axle(-L+.36,w,wheel).done();
}
const AUTOS = {   // saloon, hatchback, estate, off-roader, small van
  saloon:{bon:.43,ws:.37,rf:.043,rb:-.24,rw:-.64,roof:.601}, hatch:{len:1.58,bon:.46,ws:.38,rf:.066,rb:-.39,rw:-.72,ht:.47,roof:.68,tail:1}, estate:{len:1.8,bon:.42,ws:.34,rf:.08,rb:-.7,rw:-.83,ht:.46,tail:1}, rover:{len:1.74,w:.78,bon:.42,ws:.36,rf:.192,rb:-.68,rw:-.8,sill:.2,hb:.48,belt:.55,ht:.54,roof:.77,tail:1,wheel:.155}, van:{len:1.86,w:.8,bon:.66,ws:.62,rf:.34,rb:-.84,rw:-.89,hb:.47,belt:.56,ht:.6,roof:.91,tail:1,wheel:.145}};
const cabin = (q,z,len,w,h,y = .2,col = "#fff",k = 0) => { const b = w/2, L = len/2; q.loft([[z-L,b,b,y,h],[z+L*.5,b,b-.01,y,h],[z+L*.86,b,b-.03,y,h-.02],[z+L,b-.02,b-.05,y+.03,lerp(y,h,.5)]],col,k); q.quad([-b+.06,lerp(y,h,.52),z+L+.004],[b-.06,lerp(y,h,.52),z+L+.004],[b-.09,h-.07,z+L*.87+.012],[-b+.09,h-.07,z+L*.87+.012],lin("#141c22"),2); for(const s of [-1,1]){ q.quad([s*(b+.004),lerp(y,h,.52),z-L*.35],[s*(b+.004),lerp(y,h,.52),z+L*.62],[s*(b-.008),h-.09,z+L*.5],[s*(b+.002),h-.09,z-L*.35],lin("#141c22"),2); q.box(s*(b+.05),lerp(y,h,.6),z+L*.8,.05,.16,.05,"#1b1d1f"); q.box(s*(b-.12),y+.09,z+L-.005,.13,.06,.05,"#f3f0e4",3); } q.box(0,y-.05,z+L-.02,w-.04,.1,.08,"#1c1e20"); q.box(0,y+.09,z+L-.005,w-.5,.06,.04,"#15171a"); };
const rear = (q,z,w,y) => { for(const s of [-1,1]) q.box(s*(w/2-.1),y,z,.12,.07,.03,"#7a120d",3); q.box(0,y-.03,z+.01,w-.1,.05,.05,"#1c1e20"); };
function lorryGeo(kind){
  const q = new Hull(); q.box(0,.22,-.25,.5,.1,2.7,"#1d1f21"); cabin(q,1.13,.82,.86,.98); const F = "#fff";
  if(kind===0){ q.box(0,.33,-.5,.94,1.06,2.16,"#dcdad2"); q.box(0,1.385,-.5,.96,.02,2.18,"#b9b8b1"); for(const s of [-1,1]){ q.box(s*.473,.33,-.5,.012,.06,2.18,"#8d8f8e"); q.box(s*.473,1.34,-.5,.012,.05,2.18,"#8d8f8e"); } q.box(0,.36,-1.585,.012,1,.012,"#77797a"); q.box(0,.98,.75,.6,.18,.22,F,0); }
  else if(kind===1){ q.loft([[-1.58,.47,.44,.33,1.36],[.58,.47,.44,.33,1.36]],F,0); q.box(0,.33,-.5,.952,.07,2.18,"#2a2c2e"); for(let i=0;i<6;i++) for(const s of [-1,1]) q.box(s*.462,.4,-1.4+i*.36,.012,.9,.02,"#2a2c2e"); }
  else { q.box(0,.33,-.5,.94,.05,2.16,"#5b5a55"); for(const s of [-1,1]) q.box(s*.455,.38,-.5,.03,.22,2.16,"#6d5a42"); q.box(0,.38,.56,.94,.5,.04,"#6d5a42"); q.box(0,.38,-1.57,.94,.22,.03,"#6d5a42"); q.box(-.12,.38,-.15,.62,.34,.6,"#a58a62"); q.box(.1,.38,-.95,.6,.28,.8,"#8b8f90"); }
  rear(q,-1.6,.9,.25); return q.axle(1.1,.86,.17).axle(-.72,.92,.17,.2).axle(-1.16,.92,.17,.2).done();
}
function busGeo(){
  const q = new Hull(), b = .455; q.loft([[-1.76,b-.02,b-.04,.2,1.1],[-1.72,b,b-.02,.16,1.14],[1.66,b,b-.02,.16,1.14],[1.76,b-.03,b-.06,.18,1.08]],"#fff"); const G = lin("#141c22"); for(const s of [-1,1]){ q.quad([s*(b+.004),.55,-1.6],[s*(b+.004),.55,1.62],[s*(b-.008),.98,1.6],[s*(b-.008),.98,-1.6],G,2); for(let i=0;i<7;i++) q.quad([s*(b+.007),.55,-1.2+i*.44],[s*(b+.007),.55,-1.16+i*.44],[s*(b-.005),.98,-1.16+i*.44],[s*(b-.005),.98,-1.2+i*.44],lin("#1b1d1f"),1); q.box(s*(b-.008),.16,0,.03,.07,3.3,"#1b1d1f"); q.box(s*(b+.03),.86,1.7,.05,.17,.05,"#1b1d1f"); q.box(s*.32,.28,1.75,.13,.07,.04,"#f3f0e4",3); }
  for(const s of [-1,1]) for(const z of [1.3,-.1]) q.box(s*(b-.003),.19,z,.02,.78,.36,"#20282e",2); q.quad([-.39,.5,1.772],[.39,.5,1.772],[.37,.9,1.768],[-.37,.9,1.768],G,2); q.box(0,.94,1.755,.68,.13,.03,"#c98b1e",3); q.box(0,.6,-1.765,.7,.38,.02,"#141c22",2); q.box(0,1.13,0,.84,.03,3.3,"#d6d5cf"); q.box(0,1.15,-.7,.6,.1,.9,"#b4b6b4"); q.box(0,1.15,.7,.46,.07,.5,"#b4b6b4"); q.box(0,.16,1.75,.84,.09,.05,"#1c1e20"); rear(q,-1.77,.86,.3); return q.axle(1.12,.91,.17).axle(-1.08,.91,.17).done();
}
function wasteGeo(){
  const q = new Hull(); q.box(0,.22,-.2,.5,.1,2.4,"#1d1f21"); cabin(q,.98,.7,.86,.94,.2,"#d9d5c8",1); q.loft([[-1.0,.45,.42,.34,1.24],[-.9,.46,.43,.32,1.3],[.52,.46,.43,.32,1.3],[.58,.44,.4,.34,1.24]],"#4f7350",1); for(let i=0;i<5;i++) for(const s of [-1,1]) q.box(s*.455,.36,-.8+i*.3,.02,.86,.03,"#3f5e41"); q.loft([[-1.36,.4,.36,.28,.72],[-1.2,.44,.4,.24,1.14],[-1.0,.44,.42,.26,1.2]],"#3d4a3c",1); q.box(0,.5,-1.33,.6,.24,.1,"#16181a"); q.box(0,1.0,-1.22,.7,.05,.08,"#c9862b",3); rear(q,-1.37,.8,.3); return q.axle(.95,.86,.165).axle(-.55,.9,.165,.2).axle(-.95,.9,.165,.2).done();
}
function fireGeo(){
  const q = new Hull(), R = "#9c241c"; q.box(0,.22,-.1,.5,.1,2.6,"#1d1f21"); cabin(q,.88,1.0,.88,1.02,.2,R,1); q.box(0,.28,-.5,.9,.74,1.74,R); for(const s of [-1,1]){ for(let i=0;i<3;i++) q.box(s*.452,.42,-1.08+i*.56,.014,.5,.48,"#b9bdbe"); for(let i=0;i<3;i++) for(let j=0;j<4;j++) q.box(s*.46,.5+j*.1,-1.08+i*.56,.012,.012,.46,"#8d9293"); q.box(s*.454,.3,-.5,.012,.07,1.72,"#e6e2d6"); } q.box(0,1.02,-.5,.86,.03,1.7,"#8d9293"); for(const s of [-.16,.16]) q.box(s,1.12,-.3,.03,.05,2.3,"#c3c7c8"); for(let i=0;i<11;i++) q.box(0,1.13,-1.35+i*.21,.32,.025,.025,"#c3c7c8"); q.box(-.2,1.05,-1.2,.2,.14,.3,"#33383b"); rear(q,-1.38,.88,.32); return q.axle(.86,.88,.17).axle(-.82,.9,.17,.2).done();
}
function aidGeo(){
  const q = new Hull(), W_ = "#eceae4"; cabin(q,.62,.72,.78,.84,.17,W_,1); q.loft([[-.96,.41,.39,.2,1.0],[-.92,.42,.4,.17,1.04],[.3,.42,.4,.17,1.04],[.42,.4,.36,.17,.96]],W_,1); for(const s of [-1,1]){ q.quad([s*.4215,.42,-.92],[s*.4215,.42,.3],[s*.4195,.53,.3],[s*.4195,.53,-.92],lin("#b8322a"),1); q.quad([s*.4175,.66,-.7],[s*.4175,.66,-.2],[s*.4125,.88,-.2],[s*.4125,.88,-.7],lin("#141c22"),2); } q.box(0,.6,-.962,.6,.26,.012,"#141c22",2); q.box(0,.44,-.965,.76,.08,.012,"#b8322a"); rear(q,-.965,.78,.26); return q.axle(.66,.78,.15).axle(-.58,.82,.15).done();
}
const wheelMat = () => { const m = new THREE.MeshStandardMaterial({roughness:.3,metalness:0,side:THREE.DoubleSide,envMapIntensity:1}); m.customProgramCacheKey = () => "wheels"; m.onBeforeCompile = s => { s.uniforms.uLit = U.uLit;
  s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aC;varying vec4 vW;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=vec4(aC.a<.5?instanceColor:aC.rgb,aC.a);");
  s.fragmentShader = s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vW;uniform float uLit;").replace("#include <color_fragment>","diffuseColor.rgb=vW.rgb;").replace("#include <roughnessmap_fragment>","float roughnessFactor=vW.a<.5?.32:vW.a<1.5?.8:vW.a<2.5?.06:.25;").replace("#include <emissivemap_fragment>","if(vW.a>2.5)totalEmissiveRadiance+=vW.rgb*(.12+uLit*1.6);"); }; return m; };
const FLEET = {saloon:() => autoGeo(AUTOS.saloon),hatch:() => autoGeo(AUTOS.hatch),estate:() => autoGeo(AUTOS.estate),rover:() => autoGeo(AUTOS.rover),van:() => autoGeo(AUTOS.van),lorry0:() => lorryGeo(0),lorry1:() => lorryGeo(1),lorry2:() => lorryGeo(2),bus:busGeo,waste:wasteGeo,fire:fireGeo,aid:aidGeo};
const fleetGeo = k => (V.fleet ||= {})[k] ||= FLEET[k]();
const PAINT = ["#e6e6e2","#191d21","#8f979c","#6f1f1c","#223c62","#c9ccca","#3e5145","#53585c","#b8b6ac","#2b2f33","#6a655c","#2c4a5c"].map(lin), kindOf = id => { const h = hash(id,82); return h<.3?"saloon":h<.58?"hatch":h<.74?"estate":h<.92?"rover":"van"; }, paintOf = id => PAINT[floor(hash(id,81)*PAINT.length)];
