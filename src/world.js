// ───────── Build one town ─────────
let W = null;
const FLOORS = [0,2,3,5,8,12,17,23,30,38,46], MAX_LOTS = innerWidth<700?2000:3800;
const upto = (a,t) => { let lo = 0, hi = a.length; while(lo<hi){ const m = (lo+hi)>>1; t(a[m])?lo=m+1:hi=m; } return lo; };
// Enlarge a hand-made blueprint so that buildings look small against the land
function enlarge(C){
  const k = C.S||[1.4,1,1.3,1.35][C.group], q = p => [p[0]*k,p[1]*k], f = g => g&&((x,z) => g(x/k,z/k)); if(k===1) return C;
  const water = C.water; return {...C,S:k,roads:C.roads.map(r => ({...r,p:dense(r.p.map(q),9)})),hw:C.hw.map(h => ({...h,p:dense(h.p.map(q),8)})),water:(x,z) => water(x/k,z/k)*k,lattice:(C.lattice||[]).map(l => ({...l,ext:f(l.ext),o:l.o&&l.o.map(v => v*k),warp:l.warp*1.2})),hubs:C.hubs.map(h => [h[0]*k,h[1]*k,h[2],h[3]*k]),
    entry:C.entry&&{...C.entry,x:C.entry.x*k,z:C.entry.z*k},rail:C.rail&&{...C.rail,p:C.rail.p.map(q)},marks:C.marks.map(m => [m[0],m[1],m[2]*k,m[3]*k,...m.slice(4)]),parks:f(C.parks),hillAt:f(C.hillAt),green:f(C.green),peaks:C.peaks&&C.peaks.map(p => [p[0]*k,p[1]*k,p[2]*k,p[3]*k,p[4]]),limit:C.limit*k,focus:C.focus&&q(C.focus),root:C.root&&q(C.root),parade:C.parade&&dense(C.parade.map(q),2),clover:C.clover&&C.clover.map(c => ({...c,x:c.x*k,z:c.z*k}))};
}
// Point on a polyline at arc length s: x, z, normal, height, index
const arcOf = h => { if(!h.L){ h.L = [0]; for(let i=1;i<h.p.length;i++) h.L.push(h.L[i-1]+hypot(h.p[i][0]-h.p[i-1][0],h.p[i][1]-h.p[i-1][1])); h.len = h.L.at(-1); } return h; };
const hwAt = (h,s) => { arcOf(h); if(h.closed) s = ((s%h.len)+h.len)%h.len; s = clamp(s,0,h.len); let a = 0, b = h.L.length-1; while(b-a>1){ const m = (a+b)>>1; h.L[m]<=s?a=m:b=m; } const p=h.p[a],q=h.p[b],d=h.L[b]-h.L[a]||1,t=(s-h.L[a])/d,dx=(q[0]-p[0])/d,dz=(q[1]-p[1])/d; return {x:lerp(p[0],q[0],t),z:lerp(p[1],q[1],t),nx:-dz,nz:dx,dx,dz,y:h.ys?lerp(h.ys[a],h.ys[b],t):h.y}; };
// A car, its wheels, and a street lamp of height lh with an arm
const wheels = () => [-1,1].flatMap(x => [-.52,.52].map(z => paint(new THREE.CylinderGeometry(.16,.16,.1,8).rotateZ(PI/2).translate(x*.37,.16,z),"#101214")));
const carGeo = neon => mergeGeometries([paint(new THREE.BoxGeometry(.78,.26,1.72).translate(0,.3,0),"#ffffff"),paint(new THREE.CylinderGeometry(.42,.6,.28,4).rotateY(PI/4).scale(.86,1,1.18).translate(0,.57,-.08),"#1a222a"),paint(new THREE.BoxGeometry(.52,.03,.62).translate(0,.72,-.08),"#ffffff"),paint(new THREE.BoxGeometry(.6,.07,.02).translate(0,.34,.87),"#e9eef0"),paint(new THREE.BoxGeometry(.6,.07,.02).translate(0,.34,-.87),"#a01818"),...(neon?[]:wheels())]);
// Keep the lens at the light sprite anchor (0,lh,arm).
function lampGeo(lh,arm){
  const steel="#59656b", dark="#374550", parts=[];
  const tube=(y,z,Y,Z,r,R,c=steel)=>{
    const m=new THREE.CylinderGeometry(R,r,hypot(Y-y,Z-z),8);
    parts.push(paint(m.rotateX(atan2(Z-z,Y-y)).translate(0,(y+Y)/2,(z+Z)/2),c));
  };
  tube(0,0,.11,0,.095,.084,dark);
  tube(.1,0,.37,0,.071,.057);
  tube(.35,0,.39,0,.064,.064,dark);
  tube(.38,0,lh-.26,0,.051,.031);
  tube(lh-.27,0,lh-.12,arm*.1,.032,.03);
  tube(lh-.13,arm*.09,lh-.025,arm*.38,.03,.026);
  tube(lh-.027,arm*.37,lh+.032,arm,.026,.022);
  const head=(y,x,z,h,c)=>parts.push(paint(new THREE.CylinderGeometry(.5,.46,h,8).scale(x,1,z).translate(0,y,arm),c));
  head(lh+.027,.185,.34,.055,dark);
  head(lh-.009,.146,.286,.023,"#fff1cd");
  return mergeGeometries(parts);
}
// The group of meshes of a finished landmark. What shines at night is noted in m: see applyLight() in sky.js
function raise(k,m){
  const g = new THREE.Group(), inst = (l,geo,mt) => { if(!l.length) return; const q = new Inst(g,geo,mt,l.length,true); l.forEach(b => q.put(...b)); q.done(); }; inst(k.box,unitBox(),wallMat); inst(k.cyl,unitCyl(),cylMat); const tiles = (l,geo) => { if(!l.length) return; const q = new Inst(g,geo,roofMat,l.length); l.forEach(b => q.put(...b)); q.done(); }; tiles(k.east,unitEast()); tiles(k.hip,unitPagoda()); tiles(k.pitch,unitGable()); (k.loft||[]).forEach(([i,...b]) => { const q = new Inst(g,LOFT[i](),cylMat,1,true); q.put(...b); q.done(); });
    if(k.parts.length){ const mt = weathered(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72})); m.warm = new THREE.Color(k.warm||"#ffb070"); m.warmK = k.warm?.16:.035; m.mat = mt; const o = new THREE.Mesh(mergeGeometries(k.parts),mt); o.castShadow = o.receiveShadow = true; g.add(o); }
    if(k.fire.length){ m.fire = new THREE.MeshBasicMaterial({vertexColors:true}); g.add(new THREE.Mesh(mergeGeometries(k.fire),m.fire)); }
    m.glow = k.glow.map(([x,y,z,s,c]) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); p.position.set(x,y,z); p.scale.setScalar(s); p.red = c===0xff4530; g.add(p); return p; });
  return g;
}
// The ground: fields, straw, rock and snow by height and slope. C: the town, cl: its climate
function landMat(C,cl,type){
  const m = new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.6}), fl = C.fields||0, rock = C.sand||C.world?"soil*.72":"vec3(.235,.215,.185)", beds = !!(C.sand||C.world==="mars"); m.customProgramCacheKey = () => ["land",cl.live?"live":cl.straw,type,fl,C.limit,C.snowline,C.world,C.sand].join();
  m.onBeforeCompile = s => { s.uniforms.uSnow = U.uSnow; s.uniforms.uTown = U.uTown; if(cl.live){ s.uniforms.uStraw = cl.live; s.uniforms.uLines = cl.lines; } s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vW,vG;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=position;vG=normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>\nvarying vec3 vW,vG;uniform float uSnow,uTown${cl.live?",uStraw,uLines":""};float ra=0.,rh=0.;${NOISE}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=i.xz+i.y*vec2(37.,17.),b=a+vec2(37.,17.);vec2 e=vec2(1.,0.);return mix(mix(mix(nh(a),nh(a+e),f.x),mix(nh(a+e.yx),nh(a+e.xx),f.x),f.z),mix(mix(nh(b),nh(b+e),f.x),mix(nh(b+e.yx),nh(b+e.xx),f.x),f.z),f.y);}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      // Derivatives must run across the whole pixel quad, including rock boundaries.
      {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 gradient=vec2(dFdx(rh),dFdy(rh));
      if(ra>.01){vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(gradient.x*r1+gradient.y*r2);normal=normalize(abs(dt)*normal-(1.-.75*sn)*.65*gr);}}`).replace("#include <color_fragment>",`#include <color_fragment>
      vec2 q=vW.xz;float R=length(q),near=1.-clamp(fwidth(q.x)*2.2-.2,0.,1.);
      ${fl?`vec2 rq=mat2(.92,.39,-.39,.92)*(q+34.*vec2(nn(q*.008),nn(q*.008+9.))+7.*vec2(nn(q*.03),nn(q*.03+5.)));vec2 cell=${fl>1.8?"vec2(19.,13.)":"vec2(46.,27.)*(nn(q*.004)>.5?vec2(1.):vec2(.55,1.5))"};vec2 id=floor(rq/cell),f=abs(fract(rq/cell)-.5)*cell;float hh=nh(id);
      float ft=smoothstep(${(C.limit-25).toFixed(1)},${(C.limit+12).toFixed(1)},R+nn(q*.03)*40.)*smoothstep(.44,.5,nn(q*.009+3.)*.7+nn(q*.03)*.3)*(1.-smoothstep(2.,9.,vW.y))*step(-.3,vW.y)*${min(1,fl).toFixed(1)};
      float rows=.5+.5*sin((hh>.5?rq.x:rq.y)*3.2);rows=mix(rows,.5,clamp(fwidth(rq.x)*2.-.3,0.,1.));vec3 crop=${fl>1.8?"mix(vec3(.17,.25,.08),vec3(.4,.34,.13),step(.5,hh))":"hh<.3?vec3(.2,.28,.09):hh<.55?vec3(.42,.35,.16):hh<.75?vec3(.13,.2,.07):vec3(.31,.235,.15)"};
      crop*=.8+.35*rows;float hedge=max(smoothstep(cell.x*.5-1.,cell.x*.5-.4,f.x),smoothstep(cell.y*.5-1.,cell.y*.5-.4,f.y));crop=mix(crop,${fl>1.8?"vec3(.3,.27,.15)":"vec3(.09,.14,.05)"},hedge);diffuseColor.rgb=mix(diffuseColor.rgb,crop,ft*.85);`:""}
      ${(cl.straw||cl.live)&&!C.sand?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.285,.165)*(.75+.5*nn(q*.6)),${cl.live?"uStraw":cl.straw.toFixed(2)}*smoothstep(.25,.6,nn(q*.035+2.)*.7+nn(q*.2)*.3));`:""}
      ${cl.live?"{float hy=vW.y+1.1,fw=max(fwidth(hy),1e-4),c1=1.-smoothstep(.6,1.5,abs(fract(hy+.5)-.5)/fw),c5=1.-smoothstep(1.,2.2,abs(fract(hy*.2+.5)-.5)*5./fw);diffuseColor.rgb=mix(diffuseColor.rgb,hy<0.?vec3(.25,.6,.85):vec3(.95,.93,.85),uLines*max(c1*.4,c5*.75));}":""}
      float big=nn(q*.05)*.6+nn(q*.17)*.4;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.08,.86),smoothstep(.5,.75,big)*.6);
      vec3 soil=diffuseColor.rgb*.93;diffuseColor.rgb*=.62+.3*nn(q*.45)+.22*nn(q*1.9)+.2*nn(q*6.)+near*.18*(nn(q*vec2(19.,17.))-.5);
      ${C.world?"":`{float tw=smoothstep(1.,.55,(length(q-vec2(${C.hubs[0][0].toFixed(1)},${C.hubs[0][1].toFixed(1)}))+26.*(nn(q*.05)-.5))/(${(C.limit*.95).toFixed(1)}*sqrt(uTown)+1.))*step(-.4,vW.y)*(1.-smoothstep(.6,2.,vW.y));vec3 ec=${C.style==="past"||C.style==="edo"?"vec3(.33,.265,.185)":"vec3(.19,.19,.17)"};diffuseColor.rgb=mix(diffuseColor.rgb,ec*(.7+.45*nn(q*.9)+.25*nn(q*4.)),tw*smoothstep(${C.style==="past"||C.style==="edo"?".3,.55":".45,.7"},nn(q*.16+7.)*.7+nn(q*.6)*.3)*.85);}`}
      // Rock: beds that follow the height, upright joints and rubble from noise in space, so that nothing is drawn out along a slope
      float sl=1.-normalize(vG).y;ra=smoothstep(.2,.42,sl+.12*(nn(q*.4)-.5))*step(.5,vW.y);
      float rockPixel=length(fwidth(vW));
      if(ra>.01){float fine=1.-smoothstep(.25,1.4,rockPixel),mid=1.-smoothstep(1.,5.,rockPixel),far=1.-smoothstep(4.,16.,rockPixel);vec3 w=vW+vec3(0.,4.*nn(q*.045),0.);
        float flute=n3(w*vec3(.19,.04,.19)+.5);w.xz=mat2(.8,.6,-.6,.8)*w.xz;float lump=n3(w*vec3(.42,.27,.42)+flute*1.6),bed=n3(vec3(w.x*.05,w.y*${beds?".62":".34"}+lump*.5,w.z*.05));w.xz=mat2(.6,.8,-.8,.6)*w.xz;w.xy=mat2(.96,.28,-.28,.96)*w.xy;float chip=n3(w*vec3(.95,.8,.95)+lump);w.yz=mat2(.8,.6,-.6,.8)*w.yz;float grit=n3(w*2.3);
        rh=(flute-.5)*3.4*far+((lump-.5)*1.7+(bed-.5)*${beds?"1.3":".7"})*mid+((chip-.5)*.75+(grit-.5)*.24)*fine;
        vec3 rk=${rock}*(.95+.6*(flute-.5)*far+(.5*(lump-.5)+${beds?".6":".35"}*(bed-.5))*mid+(.3*(chip-.5)+.25*(grit-.5))*fine)*(.84+.32*nn(q*.02+vW.y*.013));diffuseColor.rgb=mix(diffuseColor.rgb,rk,ra);sl+=(lump-.5)*.16*mid;rh*=(ra-.01)*mix(.35,1.,mid);}
      float sn=max(uSnow*smoothstep(.62,.3,sl),${C.snowline?`smoothstep(${C.snowline.toFixed(1)},${(C.snowline+22).toFixed(1)},vW.y+14.*(nn(q*.09)-.5))*smoothstep(.6,.36,sl)`:"0."});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.66,.73)*(.9+.16*nn(q*.7)+.08*nn(q*2.6)),sn*smoothstep(-1.,-.7,vW.y));`); };
  return m; }
function waterMat(C){
  const m = new THREE.MeshStandardMaterial({color:C.lagoon?0x2a7380:C.geo?0x1d414d:0x28484f,roughness:.07,metalness:0,envMapIntensity:1.3}); m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uWet = U.uWet; s.uniforms.uCalm = U.uCalm; s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>","#include <begin_vertex>\nvW=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>\nvarying vec3 vW;uniform float uTime,uWet,uCalm;${NOISE}float wv(vec2 p){return nn(p*.5+uTime*vec2(.25,.1))*.6+nn(p*1.3-uTime*vec2(.2,.3))*.3+nn(p*3.1+uTime*.4)*.12;}`)
    .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=.75+.5*nn(vW.xz*.03+uTime*.01);")
    .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\nreflectedLight.directSpecular*=uCalm;reflectedLight.indirectSpecular*=mix(.45,1.,uCalm);").replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n{vec2 p=vW.xz;float d=length(vViewPosition),k=(.34+uWet*.5)/(1.+d*.012),e=.25;float a=wv(p),bx_=wv(p+vec2(e,0.)),bz_=wv(p+vec2(0.,e));normal=normalize(normal+mat3(viewMatrix)*vec3((a-bx_)*k/e,0.,(a-bz_)*k/e));}"); };
  return m; }
function* worldSteps(type,seed){
  SEED = seed>>>0; const C = enlarge(CITY[type]()), root = new THREE.Group(), w = {C,type,seed,root}; C.types = C.types||C.era||(TYPES[C.style]?C.style:"modern"); for(const k of ["house","tile","flat","office"]) C[k] = C[k].map(lin); if(!Array.isArray(C.dis)) C.dis = [C.dis];
  const dry = C.world, T = [0,0,0,0], cl = w.clima = climate(C); LEAF = cl.leaf; C.sakura = C.sakura&&cl.bloom?.45:0;
  C.hw.forEach(h => { h.h = h.h||5.5; arcOf(h); });
  const hwDfar = (x,z) => { let d = 99; for(const h of C.hw) for(let i=1;i<h.p.length;i+=3) d = min(d,hypot(x-h.p[i][0],z-h.p[i][1])-6); if(C.parade) d = min(d,abs(x)-3); return d; };
  yield;
  // ── Terrain height
  const bump = (x,z) => { let h = 0; for(const [px,pz,r,H,k] of C.peaks||[]){ const d = hypot(x-px,z-pz)/r; if(d>=1.25) continue; const a = atan2(z-pz,x-px), rid = 1+.22*(vnoise(a*4+9,d*5+px)-.5)+.1*(vnoise(x/9,z/9)-.5); if(k===2) h = max(h,H*smooth(1.05,.62,d*rid)); else { const v = max(0,1-d*rid*.92); h = max(h,k===1?H*(d<.1?.86+1.4*d:v**1.55):H*smooth(0,1,v)**.95); } } return h; };
  const crater = (x,z) => { if(!C.craters) return 0; let h = 0; for(const [s,k] of [[95,1],[38,.45]]){ const i=floor(x/s),j=floor(z/s); for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const q=(i+a)*733+(j+b)*91, cx=(i+a+.2+.6*hash(q,1))*s, cz=(j+b+.2+.6*hash(q,2))*s, r=s*(.12+.26*hash(q,3)), d=hypot(x-cx,z-cz)/r; if(d<1.7) h += r*.2*k*(d<1?-1+1.5*d*d:.5*(1-smooth(1,1.7,d))); } } return h*C.craters*smooth(C.limit*.86,C.limit*1.15,hypot(x,z)); };
  let ground = (x,z) => { const r = hypot(x,z), wd = C.water(x,z), k = C.hillAt?C.hillAt(x,z):smooth(C.limit+30,C.limit+280,r);
    let h = k<=0||!C.hill?0:k*(.25+.75*((vnoise(x/110+5+seed%50,z/110)*.7+vnoise(x/42,z/42+8)*.3)**1.3))*C.hill*(1+.12*(vnoise(x/14,z/14)-.5)); h = max(h,bump(x,z)); if(h>0) h *= smooth(4,60,hwDfar(x,z))*smooth(-3,-46,wd); h += crater(x,z); return wd>-6?lerp(h,-7,smooth(-1.2,6,wd)):h; };
  let terrain;
  const flat = (x,z) => ground(x,z)<1.1;
  const coarseTerrain = innerWidth<700;
  { const n = coarseTerrain?250:380, E0 = 1400, g = new THREE.PlaneGeometry(2,2,n,n).rotateX(-PI/2), p = g.attributes.position, c = new Float32Array(p.count*3), G = (C.land||(C.dry?["#8a8a52","#a3945f","#74783f","#b59f73"]:["#687f47","#808f52","#4c653a","#8f8566"])).map(lin), B = ["#687f47","#7a8d4c","#52703a"].map(lin);
    for(let i=0;i<p.count;i++){ if(i%8000===7999) yield; let x=p.getX(i),z=p.getZ(i); const f = v => Math.sign(v)*(abs(v)*.36+abs(v)**3*.64)*E0; const cell = abs(f(x+2/n)-f(x)), cz_ = abs(f(z+2/n)-f(z)); x = f(x); z = f(z); if(!dry&&max(abs(x),abs(z))<700){ const wd = C.water(x,z)-.85, m = max(cell,cz_); if(abs(wd)<m*.72){ const h = .4, gx = C.water(x+h,z)-C.water(x-h,z), gz = C.water(x,z+h)-C.water(x,z-h), L = hypot(gx,gz); if(L>.2){ x -= clamp(gx/L*wd,-cell*.46,cell*.46); z -= clamp(gz/L*wd,-cz_*.46,cz_*.46); } } } const y = ground(x,z); p.setXYZ(i,x,y,z); const a=vnoise(x/55,z/55),b=vnoise(x/17,z/17+40),gr = C.green?C.green(x,z):0; for(let k=0;k<3;k++) c[i*3+k] = y<-.6?G[3][k]:lerp(lerp(lerp(G[0][k],G[1][k],b),G[2][k],smooth(.35,.75,a)),lerp(B[0][k],B[2][k],a),gr); }
    g.setAttribute("color",new THREE.BufferAttribute(c,3)); g.computeVertexNormals(); const m = landMat(C,cl,type);
    terrain = g;
    const t = new THREE.Mesh(g,m); t.receiveShadow = true; root.add(t); U.uLand.value.setRGB(G[0][0]*.8,G[0][1]*.8,G[0][2]*.8); }
  if(!dry){ const m = waterMat(C);
    const t = w.water = new THREE.Mesh(new THREE.PlaneGeometry(2800,2800).rotateX(-PI/2),m); t.position.y = -1.1; t.receiveShadow = true; root.add(t); }
  if(C.fuji){ const g = new THREE.ConeGeometry(470,235,72,24,true), p = g.attributes.position, c = new Float32Array(p.count*3); for(let i=0;i<p.count;i++){ const y=p.getY(i)/235+.5,x=p.getX(i),z=p.getZ(i),a=atan2(z,x),k=(.62+.38*(1-y))*(1+.05*vnoise(a*9+20,y*5)); const e=y>.93?.93-(y-.93)*.4:y; p.setXYZ(i,x*k,e*235-2,z*k); const s=smooth(.5,.62,y+.12*(vnoise(a*14+30,1)-.5)); for(let j=0;j<3;j++) c[i*3+j]=lerp([.13,.17,.22][j],[.85,.88,.93][j],s); } g.setAttribute("color",new THREE.BufferAttribute(c,3)); g.computeVertexNormals(); const m = new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})); m.position.set(C.fuji[0],0,C.fuji[1]); root.add(m); }

  yield;
  // ── Landmarks: reserve their sites first
  const marks = C.marks.map(m => ({n:m[0],name:m[1],x:m[2],z:m[3],r:m[4],f:m[5],rot:m[6]||0,site:m[7]}));
  const mainD = (x,z) => { let d = 99; for(const r of C.roads) if(r.w===2||r.keep) d = min(d,lineD(x,z,r.p)-3.4); return d; }, hwl = (x,z) => { let d = 99; for(const h of C.hw) d = min(d,lineD(x,z,h.p)-h.h); return d; };
  for(const m of marks) if(m.r){ const ok = (x,z) => C.water(x,z)<-m.r*.7&&hwl(x,z)>m.r*.8&&ground(x,z)<3, bad = (x,z) => (ok(x,z)?0:40)+max(0,m.r*.8-mainD(x,z)); let best = bad(m.x,m.z), bx = m.x, bz = m.z; for(let i=1;i<90&&best>.5;i++){ const a = i*2.4, R = 1.7*Math.sqrt(i)*(C.geo?1.6:2.2), x = m.x+R*cos(a), z = m.z+R*sin(a), v = bad(x,z)+R*.16; if(v<best){ best=v; bx=x; bz=z; } } m.x = bx; m.z = bz; }
  const blocked = (x,z,wd) => marks.some(m => m.r&&hypot(x-m.x,z-m.z)<m.r*(wd===2?.55:.92));

  yield;
  // ── Roads, and the shortest-path tree from the way in
  const hg = new Grid(24); C.hw.forEach(h => { for(let i=1;i<h.p.length;i++){ const a=h.p[i-1],b=h.p[i]; if(max(abs(a[0]),abs(a[1]))<520) hg.add((a[0]+b[0])/2,(a[1]+b[1])/2,hypot(b[0]-a[0],b[1]-a[1])/2+22,[a,b,h.h]); } });
  const hwD = (x,z) => { let d = 99; for(const [a,b,h] of hg.at(x,z)) d = min(d,segD(x,z,a,b)-h+5.5); return d; };
  const rail = C.rail&&C.rail.p, rg = new Grid(20); if(rail) for(let i=1;i<rail.length;i++) rg.add(rail[i][0],rail[i][1],14,[rail[i-1],rail[i]]); const railD = (x,z) => { let d = 99; for(const [a,b] of rg.at(x,z)) d = min(d,segD(x,z,a,b)); return d; };
  const {nodes,edges} = network(C,hwD,flat,blocked); w.nodes = nodes; w.edges = edges;
  // Interchanges: where a freeway crosses a main road
  const eg = new Grid(20); edges.forEach(e => { for(let i=1;i<e.p.length;i++){ const a=e.p[i-1],b=e.p[i]; eg.add((a[0]+b[0])/2,(a[1]+b[1])/2,hypot(b[0]-a[0],b[1]-a[1])/2+1,[a,b,e,i]); } });
  const cross = []; C.hw.forEach((h,hi) => { for(let i=1;i<h.p.length;i++){ const a=h.p[i-1],b=h.p[i]; if(max(abs(a[0]),abs(a[1]))>C.limit*1.15) continue; for(const [c,d,e,j] of new Set([...eg.at((a[0]+b[0])/2,(a[1]+b[1])/2),...eg.at(a[0],a[1]),...eg.at(b[0],b[1])])){ if(e.w!==2&&!e.keep) continue; const x1=b[0]-a[0],z1=b[1]-a[1],x2=d[0]-c[0],z2=d[1]-c[1],D=x1*z2-z1*x2; if(abs(D)<1e-6) continue; const ox=c[0]-a[0],oz=c[1]-a[1],t=(ox*z2-oz*x2)/D,u=(ox*z1-oz*x1)/D; if(t<0||t>1||u<0||u>1) continue; const l1=hypot(x1,z1),l2=hypot(x2,z2); if(abs(D)/(l1*l2)<.55) continue; const s = h.L[i-1]+t*l1; if(!h.closed&&(s<90||s>h.len-90)) continue; cross.push({h,hi,s,x:a[0]+x1*t,z:a[1]+z1*t,ux:x2/l2,uz:z2/l2,e,streetS:e.L[j-1]+u*l2}); } } });
  const hub = C.hubs[0], Lr = 52*(C.entry?.s||1)+(C.entry?10:0), ix = []; cross.sort((a,b) => (a.hi-b.hi)*60+hypot(a.x-(C.entry?C.entry.x:hub[0]),a.z-(C.entry?C.entry.z:hub[1]))-hypot(b.x-(C.entry?C.entry.x:hub[0]),b.z-(C.entry?C.entry.z:hub[1])));
  const hh = (a,b) => { const d = abs(a.s-b.s); return a.h===b.h?(a.h.closed?min(d,a.h.len-d):d):1e9; };
  const meets = []; for(let i=0;i<C.hw.length;i++) for(let j=i+1;j<C.hw.length;j++) for(let a=1;a<C.hw[i].p.length;a++) for(let b=1;b<C.hw[j].p.length;b++){ const p=C.hw[i].p[a-1],q=C.hw[i].p[a],r=C.hw[j].p[b-1],s=C.hw[j].p[b]; if(abs(p[0]-r[0])>26||abs(p[1]-r[1])>26) continue; const x1=q[0]-p[0],z1=q[1]-p[1],x2=s[0]-r[0],z2=s[1]-r[1],D=x1*z2-z1*x2; if(abs(D)<1e-6) continue; const ox=r[0]-p[0],oz=r[1]-p[1],t=(ox*z2-oz*x2)/D,u=(ox*z1-oz*x1)/D; if(t>=0&&t<=1&&u>=0&&u<=1) meets.push({A:C.hw[i],B:C.hw[j],sa:C.hw[i].L[a-1]+t*hypot(x1,z1),sb:C.hw[j].L[b-1]+u*hypot(x2,z2),x:p[0]+x1*t,z:p[1]+z1*t,sin:abs(D)/(hypot(x1,z1)*hypot(x2,z2))}); }
  for(const c of cross){ if(ix.length>=7||ix.some(o => hh(o,c)<Lr*2.3||hypot(o.x-c.x,o.z-c.z)<70)||meets.some(m => hypot(m.x-c.x,m.z-c.z)<Lr+24)||c.h.h<5&&ix.length>4||C.water(c.x,c.z)>-6||marks.some(m => m.r&&hypot(m.x-c.x,m.z-c.z)<m.r+12)) continue; ix.push(c); }
  // Cloverleafs where two wide freeways cross at a good angle on dry, empty ground
  const clovers = meets.filter(m => m.A.h>5&&m.B.h>5&&m.sin>.8&&!m.A.closed&&!m.B.closed&&C.water(m.x,m.z)<-60&&hypot(m.x,m.z)<C.limit*1.4&&[-60,60].every(d => { const p = hwAt(m.A,m.sa+d), o = hwAt(m.A,m.sa), q = hwAt(m.B,m.sb+d), r = hwAt(m.B,m.sb); return abs(p.dx*o.dx+p.dz*o.dz)>.96&&abs(q.dx*r.dx+q.dz*r.dz)>.96; })).slice(0,2);
  let r0 = null, bd = 1e9; const rp = ix.length?[ix[0].x,ix[0].z]:C.root||hub; for(const n of nodes){ const d = hypot(n.x-rp[0],n.z-rp[1])*(ix.length&&!(n===ix[0].e.a||n===ix[0].e.b)?9:1)*(!ix.length&&!n.e.some(e => e.keep||C.geo)?9:1); if(d<bd){ bd=d; r0=n; } }
  nodes.forEach(n => { n.d = 1e9; n.pe = null; n.at = Infinity; }); r0.d = 0; { const Q = [r0]; while(Q.length){ let k = 0; for(let i=1;i<Q.length;i++) if(Q[i].d<Q[k].d) k = i; const n = Q[k]; Q[k] = Q.at(-1); Q.pop(); if(n.done) continue; n.done = true; for(const e of n.e){ const m = e.a===n?e.b:e.a, d = n.d+e.len*(e.keep?.2:e.w===2?.6:1); if(d<m.d-1e-6){ m.d = d; m.pe = e; Q.push(m); } } } }
  const E = edges.filter(e => e.a.d<1e8); w.edges = E;
  // The road from the first interchange to the centre is open from the start
  let hn = r0, hd = 1e9; for(const n of nodes) if(n.d<1e8){ const d = hypot(n.x-hub[0],n.z-hub[1]); if(d<hd){ hd=d; hn=n; } }
  for(let n=hn;n.pe;){ const e = n.pe; e.keep = true; n = e.a===n?e.b:e.a; }
  // Ramps are visible from step zero. Follow the actual street around bends
  // and across short edges instead of extrapolating the crossing tangent.
  function landing(c,dir){
    let e = c.e, s = c.streetS, left = c.h.h+1.8;
    const seen = new Set();
    for(;;){
      seen.add(e);
      e.keep = true;
      const dist = dir>0 ? e.len-s : s;
      const [x,z,tx,tz] = along(e,s+dir*min(dist,left),T);
      if(left<=dist) return [x,z,e,s+dir*left,dir];
      left -= dist;
      const n = dir>0 ? e.b : e.a;
      let best = .5, next;
      for(const a of n.e){
        if(seen.has(a)) continue;
        const sign = a.a===n ? 1 : -1;
        const [,,dx,dz] = along(a,sign>0?0:a.len,T);
        const dot = sign*dir*(dx*tx+dz*tz);
        if(dot>best){ best = dot; next = a; }
      }
      if(!next) return [x,z,e,dir>0?e.len:0,dir];
      e = next;
      dir = e.a===n ? 1 : -1;
      s = dir>0 ? 0 : e.len;
    }
  }
  for(const c of ix) c.ends = [landing(c,-1),landing(c,1)];
  const ramps = [];
  const rampPts = (c,sx,sz) => { const o = c.ux*hwAt(c.h,c.s).nx+c.uz*hwAt(c.h,c.s).nz>0?1:-1, w0 = c.h.h-1.4, end = c.ends[o*sz>0?1:0], out = []; for(let i=0;i<=30;i++){ const t = i/30, q = hwAt(c.h,c.s+sx*Lr*(1-t)), f = w0+3.1*smooth(0,.35,t), k = smooth(.72,1,t); out.push([lerp(q.x+q.nx*sz*f,end[0],k),t,lerp(q.z+q.nz*sz*f,end[1],k),q.y]); } return out; };
  for(const c of ix) for(const sx of [-1,1]) for(const sz of [-1,1]) ramps.push({c,sx,sz,p:rampPts(c,sx,sz)});
  const loops = []; for(const m of clovers){ const o = hwAt(m.A,m.sa), u = hwAt(m.B,m.sb), P = (a,b) => [m.x+o.dx*a+u.dx*b,m.z+o.dz*a+u.dz*b], R = 12.5, c0 = 6.6+R; for(const sx of [-1,1]) for(const sz of [-1,1]){ const L = []; for(let i=0;i<=30;i++){ const t = -PI/2-i/30*1.5*PI; L.push([...P(sx*(c0+R*cos(t)),sz*(c0+R*sin(t))),i/30]); } loops.push({p:L,m}); const D = curve([[72,5.6],[50,8.4],[34,17],[17,34],[8.4,50],[5.6,72]],false,3).map(([a,b],i,l) => [...P(sx*a,sz*b),i/(l.length-1)]); loops.push({p:D,m}); } }
  const rmg = new Grid(16); [...ramps.map(r => r.p.map(p => [p[0],p[2]])),...loops.map(l => l.p)].forEach(p => { for(let i=1;i<p.length;i++) rmg.add((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2,9,[p[i-1],p[i]]); }); const rampD = (x,z) => { let d = 99; for(const [a,b] of rmg.at(x,z)) d = min(d,segD(x,z,a,b)); return d; };

  const LOTPTS = [[-.47,-.5],[.47,-.5],[0,-.5],[0,0],[-.47,.36],[.47,.36],[-.25,-.5],[.25,-.5],[-.48,0],[.48,0],[-.48,-.25],[.48,-.25],[-.25,.36],[.25,.36],[-.25,0],[.25,0]];
  yield;
  // ── Building lots along both sides of every road, then a second row behind
  const lots = [], road = new Grid(10), lg = new Grid(10); E.forEach(e => { for(let i=1;i<e.p.length;i++){ const a=e.p[i-1],b=e.p[i]; if(max(abs(a[0]),abs(a[1]))<460) road.add((a[0]+b[0])/2,(a[1]+b[1])/2,hypot(b[0]-a[0],b[1]-a[1])/2+5,[a,b,e.hw+(C.car?.72:.25),e]); } });
  const roadD = (x,z) => { let d = 99; for(const [a,b,h] of road.at(x,z)) d = min(d,segD(x,z,a,b)-h); return d; };
  const openD = (x,z) => { let d = 99; for(const [a,b,,e] of road.at(x,z)) if(e.at<Infinity) d = min(d,segD(x,z,a,b)-e.hw); return d; };   // distance to the nearest carriageway that will open
  const over = (p,q) => { for(const r of [p.rot,q.rot]) for(const o of [0,PI/2]){ const ax=cos(r+o),az=-sin(r+o), h = l => l.w/2*abs(cos(l.rot)*ax-sin(l.rot)*az)+l.d/2*abs(sin(l.rot)*ax+cos(l.rot)*az); if(abs((p.x-q.x)*ax+(p.z-q.z)*az)>h(p)+h(q)-.1) return false; } return true; };
  const nearHub = e => { const p = e.p[e.p.length>>1]; let d = 1e9; for(const h of C.hubs) d = min(d,hypot(p[0]-h[0],p[1]-h[1])+h[2]); return d; }, order = E.map(e => [nearHub(e),e]).sort((a,b) => a[0]-b[0]).map(e => e[1]), mix = C.lots||{L:.2,N:.12}, tight = C.euro||C.style==="past"||C.style==="edo"; E.forEach((e,i) => e.i = i);
  // Zebra crossings end 2.1 from the junction, before the stop line. Two of them need room for a waiting car in between, one needs it on its far side, and none lies on another road
  const zebras = (e,deg,half) => { const l = e.len-half(e.a)-half(e.b), z = [e.a,e.b].map(n => l>4.2&&deg(n)>2&&(e.w===2||hash(n.id,7)<.22)&&[1,1.6,2.1].every(k => { const s = half(n)+k; along(e,n===e.a?s:e.len-s,T); return [-.9,0,.9].every(o => { const x = T[0]-T[3]*e.hw*o, z = T[1]+T[2]*e.hw*o; return n.e.every(q => q===e||q.at===Infinity||lineD(x,z,q.p)>=q.hw); }); })); if(z[0]&&z[1]&&l<8.5) z[half(e.a)*9+deg(e.a)<half(e.b)*9+deg(e.b)?0:1] = false; return [e.a,e.b].map((n,i) => z[i]?half(n)+.5:-1); };
  for(const row of [0,1]) for(const e of order){ if(lots.length>MAX_LOTS*(row?1.15:.72)) break; if(C.root&&max(abs(e.p[0][0]),abs(e.p[0][1]))>C.limit*1.1&&e.keep) continue; for(const side of [-1,1]){ let s = row?1:3.4; for(let k=0;s<e.len-(row?1:3.4)&&k<80;k++){ const id = e.i*400+k*4+row*2+(side>0?1:0), kd = rnd(id,6), left = e.len-s; let done = false;
      for(const size of kd<mix.L&&left>10.4?["L","S"]:kd<mix.L+mix.N?["N"]:["S"]){ const ww = min(size==="L"?9.6+rnd(id,1)*4.4:size==="N"?3.3+rnd(id,1)*1:C.euro?5.6+rnd(id,1)*2.6:tight?5+rnd(id,1)*2.2:5.4+rnd(id,1)*3,left), dep = size==="L"?8.4+rnd(id,8)*2.4:5.2, big = size==="L"; if(ww<(size==="N"?3.2:4.4)) continue; along(e,s+ww/2,T);
      const off = e.hw+(C.car?.8:.3)+dep/2+row*5.45, x = T[0]-T[3]*off*side, z = T[1]+T[2]*off*side, rot = atan2(T[3]*side,-T[2]*side), l = {x,z,rot,w:ww-(tight?.03:.3),d:dep,size,e,row}, pad = big?hypot(ww,dep)/2-3.6:0; let ok = hypot(x,z)<C.limit&&C.water(x,z)<-4.4-pad*.6&&hwD(x,z)>9.4+pad*.7&&rampD(x,z)>4.6+pad*.7&&railD(x,z)>4.2+pad*.7&&!(C.parks&&C.parks(x,z))&&ground(x,z)<.9;
      if(ok) for(const m of marks) if(m.r&&hypot(x-m.x,z-m.z)<m.r+3.1+pad){ ok = false; break; }
      if(ok){ const c=cos(rot),sn_=sin(rot); for(const [u,v] of big?LOTPTS:LOTPTS.slice(0,6)){ const lx=u*ww,lz=v*dep, X=x+c*lx+sn_*lz, Z=z-sn_*lx+c*lz; if(roadD(X,Z)<.05||big&&(ground(X,Z)>.9||C.water(X,Z)>-1.5)){ ok = false; break; } } }
      if(ok) for(const q of lg.at(x,z)) if(over(l,q)){ ok = false; break; }
      if(ok){ l.id = id; lots.push(l); lg.add(x,z,hypot(ww,dep)/2+(mix.L?8.8:4.6),l); s += ww; done = true; break; } } if(!done) s += 1.7; if(left<(mix.N?3.2:4.4)) break; } } }
  // One growth step = build on a new lot, or replace a building with a bigger one. The seed decides where.
  for(const l of lots){ let near = 1e9, c = 0; for(const h of C.hubs){ const d = hypot(l.x-h[0],l.z-h[1]); near = min(near,d*.8+h[2]); c = max(c,1-d/h[3]); } l.near = near+l.row*6; l.c = c; l.tower = !!(C.towerAt&&C.towerAt(l.x,l.z)); }
  lots.sort((a,b) => a.near-b.near); lots.length = min(lots.length,MAX_LOTS);
  const industrialThreshold = type==="harbor"?.78:type==="alpine"||type==="island"?.85:.8;
  const ev = []; for(const l of lots){ const id = l.id; l.r = rnd(id,4); l.zone = sn(l.x/27+60,l.z/27); l.park = rnd(id,5)<.05; const top = l.park?1:min(10,C.top(l)); l.com = l.c>.16+l.zone*.35||(top>7); l.ind = C.types==="modern"&&!C.euro&&!l.com&&!l.park&&l.zone>industrialThreshold&&l.c<.05; l.ev = [];
    const near = l.near+(sn(l.x/30+7,l.z/30)-.5)*58+(rnd(id,2)-.5)*18, step = l.c>.1?9+rnd(id,3)**1.6*24:15+rnd(id,3)**1.4*30; for(let v=1;v<=top;v++) ev.push([near+(v-1)*step+(v>1?8:0),l,v]); }
  ev.sort((a,b) => a[0]-b[0]); ev.forEach((e,i) => e[1].ev[e[2]] = i+1); w.lots = lots; w.events = ev; w.CAP = max(1,ev.length); marks.forEach(m => m.at = m.n?max(1,Math.round(min(.96,m.n/1650)**1.15*w.CAP)):0); marks.sort((a,b) => a.at-b.at);
  // A road opens with the first building beside it, together with its way back to the entrance
  E.forEach(e => e.at = e.keep?0:Infinity); lots.forEach(l => l.e.at = min(l.e.at,l.ev[1])); const far = e => min(e.a.d,e.b.d); for(const e of [...E].sort((a,b) => far(b)-far(a))){ if(e.at===Infinity) continue; const n = e.a.d<=e.b.d?e.a:e.b; if(n.pe&&n.pe!==e) n.pe.at = min(n.pe.at,e.at); }
  const nodeAt = () => { nodes.forEach(n => n.at = Infinity); E.forEach(e => { e.a.at = min(e.a.at,e.at); e.b.at = min(e.b.at,e.at); }); }; nodeAt();
  // Close a missing block as soon as both junctions are served.
  for(const e of E) e.at = min(e.at,max(e.a.at,e.b.at));
  E.forEach(e => { if(e.at===Infinity&&min(e.a.at,e.b.at)<Infinity&&e.p.some(p => C.water(p[0],p[1])>3)) e.at = min(e.a.at,e.b.at); }); nodeAt();

  yield;
  // ── Make room for the landmarks. The town above is laid out without a look at the real size of the models, and stays exactly as it is: every town that people have grown depends on it. Only what a landmark touches is mended here
  {
    const ASIDE = C.geo?6:8, yet = {C,ground,clima:cl,water:w.water,root:new THREE.Group(),nodes:[],edges:[],lots:[],trees:[],wild:[],wildM:[]};
    // The ground plan of the model itself, measured on a trial piece
    for(const m of marks) if(m.site!=="open"&&(m.r||m.site==="solid")){ const k = new Kit(); k.S = C.geo?1:C.S||1; k.w = yet; ({...m}).f(k); m.plan = k.plan(); m.k = 1; yield; }
    const solid = marks.filter(m => m.plan&&m.plan.R), main = e => e.w===2||e.keep, near = (e,m,d) => { const p = e.p[e.p.length>>1]; return hypot(p[0]-m.x,p[1]-m.z)<m.plan.R+e.len/2+d; };
    const covers = (m,x,z) => { const a = (x-m.x)/m.k, b = (z-m.z)/m.k, c = cos(m.rot), s = sin(m.rot); return hypot(a,b)<=m.plan.R&&m.plan.has(a*c-b*s,a*s+b*c); };
    const strip = (e,hw) => { const o = []; for(let s=0;s<=e.len;s+=.8){ along(e,s,T); for(let j=-3;j<=3;j++) o.push([T[0]-T[3]*hw*j/3,T[1]+T[2]*hw*j/3,s]); } return o; }, hits = (m,l) => l.reduce((n,p) => n+covers(m,p[0],p[1]),0);
    // Where a side street can end before the landmarks: undefined = clear of them, null = it is the only way to a part of the town or to a house
    const gap = (e,L) => { const S = L.filter(m => near(e,m,4)).flatMap(m => strip(e,e.hw+.5).filter(p => covers(m,p[0],p[1])).map(p => p[2])); if(S.length<3) return; const lo = min(...S)-1.4, hi = max(...S)+1.4;
      const D = new Map([[e.a,0]]), via = new Map(), Q = [e.a]; while(Q.length){ Q.sort((a,b) => D.get(a)-D.get(b)); const n = Q.shift(); if(n===e.b) break; for(const q of n.e) if(q!==e&&!q.cut&&q.at<Infinity){ const o = q.a===n?q.b:q.a, d = D.get(n)+q.len; if(d<(D.get(o)??1e9)){ D.set(o,d); via.set(o,q); if(!Q.includes(o)) Q.push(o); } } }
      const [a,b] = [[e.a,0,lo],[e.b,hi,e.len]].map(([n,s0,s1]) => !n.e.every(q => q===e||q.at===Infinity)?0:lots.some(l => l.e===e&&!l.until&&[.3,.7].some(k => { along(e,lerp(s0,s1,k),T); return hypot(l.x-T[0],l.z-T[1])<max(5,(s1-s0)*.3+3); }))?1:2);   // 0 goes on, 1 dead end with houses, 2 dead end without
      const way = []; if(D.has(e.b)) for(let n=e.b;n!==e.a;){ const q = via.get(n); way.push(q); n = q.a===n?q.b:q.a; } else if(a<2&&b<2) return null; return {lo:a===2?-1:lo,hi:b===2?e.len+1:hi,way}; };
    // A landmark that reaches into a road that has to stay steps aside, but never far from its place, and as a last resort it is built a little smaller
    for(const m of solid){ const {x:x0,z:z0,rot:r0_,plan:{R}} = m, cells = []; for(let i=-Math.ceil(R);i<=R;i+=2) for(let j=-Math.ceil(R);j<=R;j+=2) if(m.plan.has(i,j)) cells.push([i,j]);
      const bad = () => { const c = cos(m.rot), s = sin(m.rot); return cells.reduce((n,[a,b]) => { const x = m.x+c*a+s*b, z = m.z-s*a+c*b; return n+(C.water(x,z)>-1||hwD(x,z)<6||rampD(x,z)<2||railD(x,z)<2||marks.some(q => q!==m&&q.plan&&covers(q,x,z))); },0); }, bad0 = bad(), stay = new Set(E.filter(e => e.at<Infinity&&main(e)&&near(e,m,ASIDE)));
      for(let t=0;t<3;t++){ const all = E.filter(e => e.at<Infinity&&!main(e)&&near(e,m,4)); for(const e of all) (e.cut = gap(e,[m]))===null&&stay.add(e); all.forEach(e => delete e.cut); const road_ = [...stay].flatMap(e => strip(e,e.hw-.3)); if(hits(m,road_)<4) break;
        let best = [1e9,x0,z0,r0_]; for(const a of [0,.12,-.12,.24,-.24,.36,-.36]) for(let i=0;i<(m.site==="stay"?1:90);i++){ const q = ASIDE*Math.sqrt(i/89); m.x = x0+q*cos(i*2.4); m.z = z0+q*sin(i*2.4); m.rot = r0_+(m.site==="stay"?0:a); let v = q*.5+abs(a)*4+hits(m,road_)*2; if(v<best[0]&&(v += max(0,bad()-bad0)*8)<best[0]) best = [v,m.x,m.z,m.rot]; } [,m.x,m.z,m.rot] = best;
        const n = hits(m,road_); while(m.k>.8&&hits(m,road_)>3) m.k -= .04; if(hits(m,road_)>n/2) m.k = 1; } yield; }
    w.site = (x,z) => solid.find(m => covers(m,x,z));
    // Houses on its ground make way on the day it is finished
    for(const l of lots){ const c = cos(l.rot), s = sin(l.rot); for(const m of solid) if(hypot(l.x-m.x,l.z-m.z)<m.plan.R+9&&LOTPTS.some(([u,v]) => { const a = u*l.w*.9, b = v*l.d*.9; return covers(m,l.x+c*a+s*b,l.z-s*a+c*b); })) l.until = min(l.until??Infinity,max(1,m.at)); }
    // Side streets end before it, and the way round is open by the time they would have been. What is left of them on both sides goes to the end of the list, so that no other street changes its number
    const cut = []; for(const e of [...E]) if(e.at<Infinity&&!main(e)){ const g = gap(e,solid); if(!g) continue; g.way.forEach(q => { q.was ??= q.at; q.at = min(q.at,e.at); }); e.cut = g; cut.push(e); }
    let id = nodes.reduce((m,n) => max(m,n.id),0); for(const e of cut){ const at = e.at, {lo,hi} = e.cut, part = (s0,s1,a,b) => { if(s1-s0<5) return; const X = s => { along(e,s,T); return [T[0],T[1]]; }, p = [X(s0),...e.p.filter((_,i) => e.L[i]>s0+.4&&e.L[i]<s1-.4),X(s1)], L = [0]; for(let i=1;i<p.length;i++) L.push(L[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
        const end = q => { const n = {x:q[0],z:q[1],e:[],id:++id,d:(a||b).d,at}; nodes.push(n); return n; }, f = {...e,p,L,len:L.at(-1),a:a||end(p[0]),b:b||end(p.at(-1)),i:E.length,at,cut:undefined,stub:true}; f.a.e.push(f); f.b.e.push(f); E.push(f); for(let i=1;i<p.length;i++) road.add((p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2,(L[i]-L[i-1])/2+5,[p[i-1],p[i],e.hw+(C.car?.72:.25),f]); };
      part(0,lo,e.a,null); part(hi,e.len,null,e.b); for(const n of [e.a,e.b]) n.e = n.e.filter(q => q!==e); e.was ??= at; e.at = Infinity; } nodeAt();
  }

  yield;
  // Streets have a fixed elevation. Grade the surrounding terrain far enough
  // back to keep coarse terrain triangles from covering the pavement.
  const cuts = new Grid(20);
  for(const e of E) if(e.at<Infinity){
    for(let i=1;i<e.p.length;i++){
      const a=e.p[i-1], b=e.p[i];
      cuts.add((a[0]+b[0])/2,(a[1]+b[1])/2,(e.L[i]-e.L[i-1])/2+e.hw+19,[a,b,e.hw]);
    }
  }
  // Lots at the foot of a hill are level too
  for(const l of lots){
    const h=max(0,l.w-l.d)/2, u=cos(l.rot)*h, v=-sin(l.rot)*h, q=h+l.d/2+4;
    if([-q,0,q].some(i => [-q,0,q].some(j => ground(l.x+i,l.z+j)>0))) cuts.add(l.x,l.z,q+16,[[l.x-u,l.z-v],[l.x+u,l.z+v],l.d/2+1]);
  }
  const graded = (x,z,y) => {
    if(y<=0) return y;
    let d = Infinity;
    for(const [a,b,r] of cuts.at(x,z)) d = min(d,segD(x,z,a,b)-r);
    const margin = coarseTerrain?9:6;
    return y*smooth(margin,margin+10,d);
  };
  const pos = terrain.attributes.position;
  let changed = false;
  for(let i=0;i<pos.count;i++){
    const y = pos.getY(i);
    if(y<=0) continue;
    const h = graded(pos.getX(i),pos.getZ(i),y);
    if(h<y){ pos.setY(i,h); changed = true; }
  }
  if(changed) terrain.computeVertexNormals();
  const naturalHeight = ground;
  ground = w.ground = (x,z) => graded(x,z,naturalHeight(x,z));

  // Only now the freeways get the ends they are built with
  const ends = {C,w,ix,ramps,loops,Lr,openD,road,lots,marks,ground,T,E,open:[],landing,rampPts}; planEnds(ends);
  if(ends.plan.length){ meets.splice(0,meets.length,...crossings(C.hw)); for(let i=ramps.length;i--;) if(ramps[i].c.half&&ramps[i].sx!==ramps[i].c.half) ramps.splice(i,1); }
  // ── Freeway heights: on the ground in open country, lifted over roads, water and each other
  C.hw.forEach((h,hi) => { const G = h.p.map(p => max(0,ground(p[0],p[1]))); h.G = G; h.ys = h.p.map((p,i) => { if(h.closed&&h.y>7||h.up) return h.y; let y = G[i]+.4; if(C.water(p[0],p[1])>-3) y = max(y,3.6); if(roadD(p[0],p[1])<h.h+1.4) y = max(y,G[i]+min(h.y,5.5)); for(const c of ix) if(c.h===h&&hypot(p[0]-c.x,p[1]-c.z)<13) y = max(y,5.5); for(const m of meets){ const d = hypot(p[0]-m.x,p[1]-m.z); if(d<15&&(m.B===h)) y = max(y,G[i]+(m.A.closed||m.A.up||m.A.y>7?h.y+4:7.2)); } return y; });
    for(let k=0;k<2;k++){ const n = h.p.length, sl = .062; for(let i=1;i<n;i++) h.ys[i] = max(h.ys[i],h.ys[i-1]-sl*(h.L[i]-h.L[i-1])); if(h.closed) h.ys[0] = h.ys[n-1] = max(h.ys[0],h.ys[n-1]); for(let i=n-2;i>=0;i--) h.ys[i] = max(h.ys[i],h.ys[i+1]-sl*(h.L[i+1]-h.L[i])); if(h.closed) h.ys[0] = h.ys[n-1] = max(h.ys[0],h.ys[n-1]); }
    for(let k=0;k<3;k++) h.ys = h.ys.map((y,i,a) => max(y*.6,(a[max(0,i-1)]+y*2+a[min(a.length-1,i+1)])/4)); });
  endHeights(ends);
  // A ramp is down before it enters its avenue. If it would cut through another street on the way, it comes down before that street, or starts its descent later and passes over it
  for(const r of ramps){ const on = r.p.map(p => openD(p[0],p[2])<1), n = 30-[...on].reverse().indexOf(false), H = r.p.map(p => hwAt(r.c.h,r.c.s+r.sx*Lr*(1-p[1])).y); let best = 1e9; for(let b=max(n,18);b>17;b--) for(let a=3;a<b-14;a+=2){ const y = r.p.map((p,i) => .17+(H[i]-.02)*(1-smooth(a/30,b/30,p[1]))), v = y.filter((h,i) => on[i]&&h>.3&&h<2.1).length*9+H[0]*30/(b-a); if(v<best){ best = v; r.y = y; } } }
  for(const l of loops){ const ya = hwAt(l.m.A,l.m.sa).y, yb = hwAt(l.m.B,l.m.sb).y; l.y = l.p.map(p => lerp(ya,yb,smooth(.02,.98,p[2]))+.03); }

  yield;
  // ── Meshes: pavements, streets, freeways, lamps
  const walk = new Ribbon(), street = new Ribbon(), high = new Ribbon(), lamps = [], trees = [], parked = [], sw = C.car?.75:.12, kd = {1:1,2:8,6:6,9:9}; let acc = 0, cnt = 0; const statics = w.statics = new Inst(root,unitBox(),wallMat,5200,true);
  street.gap = (x,y,z) => openD(x,z)<.1;                     // bridge walls stop where another road joins
  for(const e of E){ if(e.at===Infinity&&!e.cut) continue; const deg = n => n.e.filter(x => x.at<Infinity).length, half = n => max(...n.e.map(x => x.hw)), P = y => e.p.map(p => [p[0],y,p[1]]);
    if(!e.cut){ walk.add(P(.07),e.hw+sw,C.car?0:9,e.at); street.add(P(e.w===2?.135:.125),e.hw,kd[C.road===9&&e.w!==2?9:e.w],e.at,0,...zebras(e,deg,half));
    let run = []; const flush = () => { if(run.length>2) street.add(run,e.hw+.35,C.car?4:9,e.at,.9,-1,-1,.6); run = []; }; for(let s=0;s<=e.len;s+=2.5){ along(e,s,T); if(C.water(T[0],T[1])>-1.2){ run.push([T[0],.05,T[1]]); if(run.length%5===3&&C.water(T[0],T[1])>1) statics.put(T[0],-7,T[1],atan2(T[2],T[3]),e.hw*1.6,6.2,.9,STONE); } else flush(); } flush(); } if(e.stub) continue;
    for(let s=4.6;s<e.len-4.2;s+=1){ if((acc+=1)<4.6) continue; acc = 0; cnt++; along(e,s,T); if(max(abs(T[0]),abs(T[1]))>C.limit*1.2||C.water(T[0],T[1])>-1) continue; const q = cnt%4<2?1:-1, o = e.hw+sw*.6; (cnt%3===1?lamps:trees).push([T[0]-T[3]*o*q,0,T[1]+T[2]*o*q,e.cut?e.was:e.at,atan2(T[3]*q,-T[2]*q),0,e.was??e.at]); if(C.car&&!C.neon&&e.w!==2&&hash(cnt,41)<.5){ const u = e.hw-.15; parked.push([T[0]-T[3]*u*-q,T[1]+T[2]*u*-q,atan2(T[2],T[3])+(q*C.side>0?0:PI),e.cut?e.was:e.at,cnt]); } } }
  for(const n of nodes){ if(n.at===Infinity||n.d>1e8) continue; const L = n.e.filter(x => x.at<Infinity); if(!L.length) continue; const h = max(...L.map(x => x.hw)); walk.disc(n.x,.072,n.z,h+sw,C.car?0:9,n.at); street.disc(n.x,.14,n.z,h,L[0].w===6?6:L[0].w===9?9:7,n.at); }
  if(C.car){ // Trees and lamps stand well back from the kerb, and no parked car narrows the lane beside it on the inside of a bend
    for(const l of [trees,lamps]) for(const p of l){ p[0] -= sin(p[4])*sw*.22; p[2] -= cos(p[4])*sw*.22; }
    let n = 0; for(const p of parked){ const [x,z,r] = p; let e = null, b = 9; for(const [,,,q] of road.at(x,z)) if(q.p&&q.w!==2){ const v = lineD(x,z,q.p); if(v<b){ b = v; e = q; } } if(!e||[-1.7,-.9,.9,1.7].every(k => lineD(x+sin(r)*k,z+cos(r)*k,e.p)>e.hw-.17)) parked[n++] = p; } parked.length = n; }
  const bank = (p,y,hw) => { const over = p.map((c,i) => y[i]>1.2&&openD(c[0],c[1])<hw+.75); for(const q of [-1,1]){ const base = high.p.length/3; p.forEach((c,i) => { const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1,nx=-dz/l*q,nz=dx/l*q,g=max(-.3,ground(c[0]+nx*(hw+3),c[1]+nz*(hw+3))),d=y[i]-g; let o=d<3.5&&d>.05?d*1.5+.7:0; while(o>0&&openD(c[0]+nx*(hw+o),c[1]+nz*(hw+o))<.75) o = max(0,o-.4); for(const s of [0,1]){ high.p.push(c[0]+nx*(hw-.1+o*s),s?y[i]-(o?d+.25:.1):y[i]-.05,c[1]+nz*(hw-.1+o*s)); high.n.push(nx*.5,.85,nz*.5); high.u.push(0,i); high.k.push(10,1,-1,-1); high.at.push(0); } if(i&&!over[i]&&!over[i-1]){ const k = base+i*2; q>0?high.ix.push(k-2,k-1,k,k-1,k+1,k):high.ix.push(k-2,k,k-1,k-1,k,k+1); } }); }
    p.forEach((c,i) => { const j = over[i-1]?i-1:i+1, h = y[i]-.35; if(!over[i]&&over[j]&&h<3.2) statics.put(c[0],-.3,c[1],atan2(p[j][0]-c[0],p[j][1]-c[1]),hw*2-.1,h+.3,.5,STONE); }); };   // abutments where the bank stops at a street below
  high.gap = (x,y,z) => ends.open.some(l => abs(y-l[6][2])<2&&lineD(x,z,l)<.3);
  C.hw.forEach((h,i) => { high.add(h.p.map((p,k) => [p[0],h.ys[k],p[1]]),h.h,h.h<4?11:2,0,.7); if(!C.world) bank(h.p,h.ys,h.h); let s = 0; for(let k=1;k<h.p.length;k++){ const a=h.p[k-1],b=h.p[k],d=hypot(b[0]-a[0],b[1]-a[1]); s += d; if(s<15) continue; s = 0; if(max(abs(b[0]),abs(b[1]))>C.limit*1.7) continue; const r = atan2(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/d, uz=(b[1]-a[1])/d, y1 = h.ys[k]; if(hypot(b[0],b[1])<C.limit*1.15) for(const q of [-1,1]) lamps.push([b[0]-uz*q*(h.h-.2),y1,b[1]+ux*q*(h.h-.2),0,atan2(uz*q,-ux*q)]);
      // Pillars stand beside the roads below, if need be a little further along the freeway
      const legs = h.h<4?[0]:[-.52*h.h,.52*h.h], p = [0,2,-2,4,-4,6,-6].map(o => hwAt(h,h.L[k]+o)).find(p => legs.every(q => openD(p.x+p.nx*q,p.z+p.nz*q)>.8)&&!C.hw.some((o,j) => j!==i&&lineD(p.x,p.z,o.p)<8)), g = p&&ground(p.x,p.z); if(!p||p.y-g<3.4) continue; const y = min(0,g), t = atan2(p.dx,p.dz); for(const q of legs) statics.put(p.x+p.nx*q,y,p.z+p.nz*q,t,1.05,p.y-.6-y,1.05,STONE); statics.put(p.x,p.y-1.2,p.z,t,h.h*1.65,.6,1.3,STONE); } });
  for(let i=lamps.length;i--;) if(lamps[i][1]>0&&ends.open.some(l => lineD(lamps[i][0],lamps[i][2],l)<1)) lamps.splice(i,1);
  const signs = []; for(const c of ix) for(const q of [-1,1]){ if(!ramps.some(r => r.c===c&&r.sx===q)) continue; const p = hwAt(c.h,c.s+q*(Lr+12)); signs.push(p); const r = atan2(p.dx,p.dz); for(const s of [-1,1]) statics.put(p.x+p.nx*s*(c.h.h+.3),p.y-.5,p.z+p.nz*s*(c.h.h+.3),r,.18,4.6,.18,STONE); statics.put(p.x,p.y+3.9,p.z,r,c.h.h*2+.8,.2,.2,STONE); for(const s of [-1,1]) statics.put(p.x+p.nx*s*2.7,p.y+3.2,p.z+p.nz*s*2.7,r,3.2,1.5,.12,lin("#0d5c3d")); }
  // Ramp walls leave the way free where a street joins or crosses at the same level. The last piece is part of the junction
  high.gap = (x,y,z) => y<1.2&&openD(x,z)<.75;
  for(const r of ramps){ const q = r.p.map((p,i) => [p[0],r.y[i],p[2]]).slice(2); let k = q.length-1; while(k>1&&openD(q[k-1][0],q[k-1][2])<0) k--; high.add(q.slice(0,k+1),1.35,3,0,.35); high.add(q.slice(k),1.35,7); bank(q.map(p => [p[0],p[2]]),q.map(p => p[1]),1.35); } for(const l of loops){ const q = l.p.map((p,i) => [p[0],l.y[i],p[1]]); high.add(q,1.45,3,0,.35); bank(q.map(p => [p[0],p[2]]),q.map(p => p[1]),1.45); }
  buildEnds(ends,high,statics); w.ends = ends.plan; if(w.ends.some(e => e.shut)) w.shut = new Inst(root,unitBox(),wallMat,w.ends.length*13,true);
  walk.mesh(root); street.mesh(root); high.mesh(root).castShadow = true;

  yield;
  // ── Where vehicles drive
  w.paths = []; w.enter = []; w.ramps = []; if(C.car){ freewayLanes(ends); for(const l of loops) w.enter.push([new Path(l.p.map((p,i) => [p[0],l.y[i]+.02,p[1]])),2]); }
  yield;
  w.paths.forEach((p,i) => p[2] *= .9+hash(i,51)*.2);        // every freeway lane has its own speed
  // ── Railway
  if(rail){ const clear = rail.map(p => { let y = 4.4; for(const h of C.hw){ const dd = lineD(p[0],p[1],h.p)-h.h; if(dd<20){ let k = 0, m = 1e9; h.p.forEach((q,i) => { const v = hypot(q[0]-p[0],q[1]-p[1]); if(v<m){ m=v; k=i; } }); y = max(y,lerp(4.4,h.ys[k]+4.4,smooth(20,7,dd))); } } return y; }); let q = rail.map((p,i) => { let s=0,n=0; for(let k=-5;k<=5;k++){ const j = C.rail.closed?(i+k+rail.length)%rail.length:clamp(i+k,0,rail.length-1); s+=clear[j];n++; } return [p[0],max(s/n,clear[i]*.92),p[1]]; }); if(C.rail.closed&&hypot(q[0][0]-q.at(-1)[0],q[0][2]-q.at(-1)[2])>.01) q.push(q[0]); w.rail = new Path(q,C.rail.closed); w.railG = new THREE.Group(); root.add(w.railG); const rb = new Ribbon(); rb.add(q,1.15,5,0,.5); rb.mesh(w.railG).castShadow = true;
    const st = new Inst(w.railG,unitBox(),wallMat,1500,true), o = [0,0,0], o2 = [0,0,0];
    // Piers stand clear of roads, freeways, ramps and houses: a little further along the track, or else as a frame with a leg on each side of the road, or on one side with an arm
    const free = (x,z) => openD(x,z)>.35&&hwD(x,z)>6&&rampD(x,z)>1.8&&!lg.at(x,z).some(l => { const a=x-l.x,b=z-l.z,c=cos(l.rot),n=sin(l.rot); return l.ev&&abs(a*c-b*n)<l.w/2+.3&&abs(a*n+b*c)<l.d/2+.3; });
    const frame = s => { w.rail.at(s,o); w.rail.at(s+1,o2); const l = hypot(o2[0]-o[0],o2[2]-o[2])||1, nx = (o2[2]-o[2])/l, nz = (o[0]-o2[0])/l; return {s,x:o[0],y:o[1],z:o[2],nx,nz,r:atan2(o2[0]-o[0],o2[2]-o[2])}; };
    const leg = (p,q,top=.4) => { const x = p.x+p.nx*q, z = p.z+p.nz*q, y = min(0,ground(x,z)), b = y<-1?.8:.55; st.put(x,y,z,p.r,b,p.y-top-y,b,STONE); }, near = [0,1,-1,2,-2,3,-3,4,-4];
    for(let s=4;s<w.rail.len-2;s+=9){ const P = near.map(k => frame(min(s+k,w.rail.len-1.1))); let p = P.find(p => free(p.x,p.z)); if(p) leg(p,0);
      else { let best = 99; for(const c of P){ const [a,b] = [-1,1].map(q => { for(let k=1.5;k<7;k+=.4) if(free(c.x+c.nx*k*q,c.z+c.nz*k*q)) return k; return 0; }), v = (a&&b?a+b:a+b?9+3*(a+b):99)+abs(c.s-s)*.3; if(v<best){ best = v; p = c; p.a = a; p.b = b; } }
        if(p){ if(p.a) leg(p,-p.a,.6); if(p.b) leg(p,p.b,.6); const m = (p.b-p.a)/2; st.put(p.x+p.nx*m,p.y-1.05,p.z+p.nz*m,p.r,p.a+p.b+.9,.6,.8,STONE); } }
      if(p) s = p.s; }
    const ns = clamp(Math.round(w.rail.len/85),2,14); w.rail.stops = Array.from({length:ns},(_,i) => (i+.5)/ns*w.rail.len); for(const s0 of w.rail.stops){ for(let k=-3;k<=3;k++){ w.rail.at(clamp(s0+k*2.4,.1,w.rail.len-1.2),o); w.rail.at(clamp(s0+k*2.4,.1,w.rail.len-1.2)+1,o2); const r = atan2(o2[0]-o[0],o2[2]-o[2]), c = cos(r), n = -sin(r); for(const q of [-1,1]){ st.put(o[0]+c*q*1.95,o[1]-.25,o[2]+n*q*1.95,r,1.3,.78,2.55,PAVE); st.put(o[0]+c*q*1.8,o[1]+2.9,o[2]+n*q*1.8,r,2.2,.13,2.55,C.neon?lin("#cfe4ea"):lin("#6c8288")); if(k%2){ const y = free(o[0]+c*q*2.5,o[2]+n*q*2.5)?0:o[1]-.6; st.put(o[0]+c*q*2.5,y,o[2]+n*q*2.5,r,.16,o[1]+2.9-y,.16,STONE); if(y) st.put(o[0]+c*q*1.3,y,o[2]+n*q*1.3,r,2.6,.35,.3,STONE); } } } }
    // A line that is not a loop ends in a terminus hall at both ends: all trains run one way, come out of one hall and leave through the other
    if(!w.rail.loop) for(const e of [0,1]){ const at = s => e?w.rail.len-s:s; w.rail.at(at(7),o2); w.rail.at(at(0),o); const r = atan2(o2[0]-o[0],o2[2]-o[2]), c = cos(r), n = sin(r), y = o[1]-.4, g = min(0,ground(o[0],o[2])), part = (l,h,f,sx,sy,sz,col,st_=0) => st.put(o[0]+c*l+n*f,y+h,o[2]-n*l+c*f,r,sx,sy,sz,col,.4,st_);
      for(const q of [-1,1]){ part(q*1.5,-.5,3.3,.2,3.3,7.4,lin(C.office[0]),10); for(const f of [.2,6.4]) part(q*1.4,g-y,f,.3,y-g,.3,STONE); } part(0,-.5,-.35,3.2,3.3,.2,lin(C.office[0]),10); part(0,-.5,3.3,3.2,.4,7.4,STONE); part(0,2.8,3.4,3.7,.16,8,lin("#6c8288")); part(0,2.96,3.4,1.5,.35,7,lin("#cfd8da"),2); }
    st.done(); }
  yield;
  // ── Trees; the town clears them as it spreads
  const mark = new Grid(8), rm = (x,z,r,at) => mark.add(x,z,r,[x,z,r*r,at]); lots.forEach(l => rm(l.x,l.z,l.size==="L"?hypot(l.w,l.d)/2+1:5.1,l.ev[1])); E.forEach(e => { if(e.at<Infinity) for(let s=0;s<=e.len;s+=2){ along(e,s,T); if(max(abs(T[0]),abs(T[1]))<700) rm(T[0],T[1],e.hw+1.4,e.at); } }); marks.forEach(m => m.r&&rm(m.x,m.z,m.r+1,max(1,m.at))); C.hw.forEach(h => h.p.forEach((p,i) => { if(max(abs(p[0]),abs(p[1]))<1000){ rm(p[0],p[1],h.h+4.5,0); if(i){ const q=h.p[i-1]; rm((p[0]+q[0])/2,(p[1]+q[1])/2,h.h+4.5,0); } } })); ramps.forEach(r => r.p.forEach(p => rm(p[0],p[2],3.6,0))); loops.forEach(l => l.p.forEach(p => rm(p[0],p[1],3.6,0))); ends.plan.forEach(e => (e.line||e.sides?.flatMap(s => s.edge)||[]).forEach(p => rm(p[0],p[1],e.line?(p[3]||e.h.h)+3:5,0))); if(rail) rail.forEach(p => rm(p[0],p[1],2.4,1));
  const wild = [[],[]], NT = dry?0:(innerWidth<700?14000:30000)*(C.sparse?.3:1), PB = C.parkBox; for(let i=0;i<NT;i++){ const pk = PB&&i<2600; let x, z; if(pk){ x = lerp(PB[0][0],PB[1][0],hash(i,18)); z = lerp(PB[0][1],PB[1][1],hash(i,19)); if(!C.parks(x,z)) continue; } else { const r = 9+(hash(i,11)**.6)*(C.limit+430), t = hash(i,12)*2*PI; x = r*cos(t); z = r*sin(t); }
    const gr = C.green?C.green(x,z):0; if(C.sand&&C.green&&hash(i,20)>gr*1.3+.06) continue; if(!pk&&vnoise(x/38+20+seed%31,z/38)<(C.sparse&&!C.green?.52:C.dry&&!C.green?.56:.42)+hash(i,13)*.2||C.water(x,z)>-3.2) continue; const y = ground(x,z); if(C.snowline&&y>C.snowline+hash(i,21)*12-4) continue; if(y>4){ const sl = hypot(ground(x+3,z)-y,ground(x,z+3)-y)/3; if(sl>1.05) continue; }
    let at = Infinity; for(const q of mark.at(x,z)) if((q[0]-x)**2+(q[1]-z)**2<q[2]) at = min(at,q[3]); const on = w.site(x,z); if(on) at = min(at,max(1,on.at)); if(at>0) wild[vnoise(x/60,z/60+70)>.52||y>26?1:0].push([x,y-.12,z,at,i]); }
  w.wild = wild; w.wildM = wild.map((l,k) => { l.sort((a,b) => b[3]-a[3]); const T_ = cl.bare&&(C.wild[k]==="wild"||C.wild[k]==="leaf")?"bare":C.wild[k], m = new Inst(root,TREE[T_](),treeMat,l.length); for(const [x,y,z,,i] of l){ const s = 1.05+hash(i,14)*.9, col = T_==="fir"?FIR[i%3]:C.sakura&&hash(i,17)<.2?w.bloom||(w.bloom=SAKURA)[i%3]:LEAF[i%5]; m.put(x,y,z,hash(i,15)*6,s,s*(.95+hash(i,16)*.35),s,Array.isArray(col[0])?col[i%3]:C.dry?col.map((v,j) => v*[1.15,.95,.8][j]):col); } return m.done(); });
  // Street furniture stays out of the carriageway of other roads, and no tree stands in front of a signal. A tree keeps its number, so that the others do not change
  const sight = new Grid(8), out = (l,ok) => { let n = 0; for(const p of l) if(ok(p)) l[n++] = p; l.length = n; }; if(C.types==="modern"&&C.car) for(const n of nodes) if(n.e.length>2&&n.e.some(e => e.w===2)) for(const e of n.e) if(e.at<Infinity&&e.len>=15) for(let s=0;s<9;s++){ const q = n===e.a?1:-1; along(e,q>0?s:e.len-s,T); const o = (e.hw+.45)*C.side*q; sight.add(T[0]-T[3]*o,T[1]+T[2]*o,.6,[T[0]-T[3]*o,T[1]+T[2]*o]); }
  if(dry) trees.length = 0; trees.sort((a,b) => a[6]-b[6]); trees.forEach((p,i) => p[5] = i); trees.sort((a,b) => a[3]-b[3]); const kerb = (x,z) => openD(x,z)<2&&!w.site(x,z);   // beside a street that is there, and clear of the landmarks
  out(trees,([x,,z]) => openD(x,z)>.2&&kerb(x,z)&&!sight.at(x,z).some(q => hypot(q[0]-x,q[1]-z)<.6)); out(lamps,([x,y,z]) => y>0||openD(x,z)>.2&&kerb(x,z));
  out(parked,([x,z,r]) => kerb(x,z)&&[-.6,.6].some(o => [-.8,0,.8].every(k => openD(x+cos(r)*o+sin(r)*k,z-sin(r)*o+cos(r)*k)>0)));
  w.trees = trees; w.streetTrees = new Inst(root,TREE[C.tree==="leaf"&&cl.bare?"bare":C.tree](),treeMat,trees.length); trees.forEach(([x,,z,,,i]) => { const s = (C.palm?.95:.78)+hash(i,5)*.32, h = C.palm?1+hash(i,8)*.7:1.1; w.streetTrees.put(x,.1,z,hash(i,6)*6,s,s*h,s,C.sakura&&i%2?SAKURA[i%3]:LEAF[i%5]); }); w.streetTrees.done();
  w.lotTrees = new Inst(root,TREE[C.tree==="leaf"&&cl.bare?"bare":C.tree](),treeMat,dry?1:14000);
  // Street lamps
  lamps.sort((a,b) => a[3]-b[3]); w.lamps = lamps; const lh = C.car?2.5:1.15, arm = C.car?.7:0; w.poles = new Inst(root,C.car?lampGeo(lh,arm):mergeGeometries([paint(new THREE.CylinderGeometry(.05,.07,.8,5).translate(0,.4,0),"#3f3128"),paint(new THREE.BoxGeometry(.3,.38,.3).translate(0,1,0),"#e9d9b0"),paint(new THREE.ConeGeometry(.32,.22,4).rotateY(PI/4).translate(0,1.3,0),"#3f3128")]),propMat,lamps.length,false,true);
  w.pools = new Inst(root,quad(),poolMat,lamps.length,false,false); const lc = lin(C.lamp), Bp = []; lamps.forEach(p => { const bx=p[0]+sin(p[4])*arm,bz=p[2]+cos(p[4])*arm; w.poles.put(p[0],p[1],p[2],p[4],1,1,1,[1,1,1]); w.pools.put(bx,p[1]+.2,bz,0,C.car?9:5.5,1,C.car?9:5.5,lc.map((v,i) => v*[1,.85,.75][i])); Bp.push(bx,p[1]+lh-.08,bz); }); w.poles.done(); w.pools.done();
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position",new THREE.Float32BufferAttribute(Bp,3)); w.bulbs = new THREE.Points(bg,bulbMat); w.bulbs.frustumCulled = false; root.add(w.bulbs); statics.done();
  // Buildings and moving things
  w.boxes = new Inst(root,unitBox(),wallMat,MAX_LOTS*22,true); w.cyls = new Inst(root,unitCyl(),cylMat,9000,true); w.posts = new Inst(root,new THREE.CylinderGeometry(.5,.5,1,7,1).translate(0,.5,0),wallMat,16000,true); w.roofs = new Inst(root,unitGable(),roofMat,MAX_LOTS*2.6|0); w.hips = new Inst(root,unitHip(),roofMat,MAX_LOTS*1.4|0); w.squares = new Inst(root,unitPagoda(),roofMat,2600); w.east = new Inst(root,unitEast(),roofMat,C.style==="edo"?MAX_LOTS*2:600); w.lofts = LOFT.map(f => new Inst(root,f(),cylMat,700,true)); w.domes = new Inst(root,unitDome(),shellMat,C.style==="space"?2600:900,true); w.vaults = new Inst(root,unitVault(),shellMat,C.style==="space"?2600:900,true); w.train = new Inst(root,unitBox(),wallMat,60,true);
  const wheel = wheels();
  const carMat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:C.car?.25:0});
  const pod = () => mergeGeometries([paint(new THREE.CapsuleGeometry(.4,.92,6,14).rotateX(PI/2).scale(.98,.72,1).translate(0,.44,0),"#ffffff"),paint(new THREE.CapsuleGeometry(.37,.7,6,14).rotateX(PI/2).scale(.98,.8,1).translate(0,.62,.02),"#18222b"),paint(new THREE.BoxGeometry(.5,.03,.8).translate(0,.92,0),"#ffffff"),paint(new THREE.BoxGeometry(.5,.04,.03).translate(0,.42,.86),"#e9eef0"),paint(new THREE.BoxGeometry(.5,.04,.03).translate(0,.42,-.86),"#8f1c1c"),...wheel]);
  const rover = () => mergeGeometries([paint(new THREE.BoxGeometry(.8,.2,1.7).translate(0,.42,0),"#8b8f92"),paint(new THREE.CapsuleGeometry(.36,.62,5,12).rotateX(PI/2).scale(1.05,.9,1).translate(0,.8,.18),"#ffffff"),paint(new THREE.SphereGeometry(.3,12,8,0,2*PI,0,PI*.55).rotateX(PI/2).scale(1,.72,.7).translate(0,.84,.62),"#141c24"),paint(new THREE.BoxGeometry(.66,.3,.5).translate(0,.66,-.62),"#a89468"),paint(new THREE.CylinderGeometry(.02,.02,.8,5).translate(.28,1.3,-.6),"#d0d4d6"),paint(new THREE.CylinderGeometry(.16,.05,.06,12).rotateX(-.7).translate(.28,1.7,-.6),"#e4e6e6"),...[-1,1].flatMap(x => [-.62,0,.62].map(z => paint(new THREE.CylinderGeometry(.25,.25,.2,12).rotateZ(PI/2).translate(x*.5,.25,z),"#2a2c2e")))]);
  w.cars = new Inst(root,C.world?rover():C.style==="future"?pod():C.car?carGeo(C.neon):mergeGeometries([paint(new THREE.CylinderGeometry(.09,.15,.55,6).translate(0,.28,0),"#ffffff"),paint(new THREE.SphereGeometry(.1,8,6).translate(0,.64,0),"#caa283"),...(C.style==="edo"||C.era==="west"||C.era==="egypt"?[paint(new THREE.ConeGeometry(.17,.1,8).translate(0,.74,0),"#c9b27a")]:[])]),carMat,560);
  parked.sort((a,b) => a[3]-b[3]); w.parked = parked; w.parkedM = new Inst(root,C.world?rover():C.style==="future"?pod():C.car?carGeo(C.neon):quad(),carMat,max(1,C.world?parked.length*.35|0:parked.length)); if(C.world) parked.length = parked.length*.35|0; parked.forEach(([x,z,r,,k]) => { const b = hash(k,42)<.1?1.25:1; w.parkedM.put(x,.12,z,r,b,b,b,(C.world?ROVER:CAR)[floor(hash(k,43)*(C.world?ROVER:CAR).length)]); }); w.parkedM.done();
  w.beams = new Inst(root,quad(),poolMat,1200,false,false);
  if(C.sky){ w.drones = new Inst(root,mergeGeometries([paint(new THREE.SphereGeometry(.42,14,10).scale(.9,.62,1.5),"#e4e8ea"),paint(new THREE.SphereGeometry(.36,12,8).scale(.92,.62,1.1).translate(0,.1,.32),"#16202a"),...[-1,1].flatMap(a => [-1,1].flatMap(b => [paint(new THREE.BoxGeometry(.9,.05,.07).translate(a*.55,.12,b*.5),"#9aa3a8"),paint(new THREE.CylinderGeometry(.36,.36,.03,16).translate(a*1,.18,b*.5),"#5b6468")]))]),propMat,120); w.air = []; for(let i=0;i<8;i++){ const R = 30+i*15, y = 19+i*5.6, p = Array.from({length:61},(_,k) => { const a = k/60*2*PI*(i%2?1:-1); return [R*cos(a),y+2*sin(a*2),R*sin(a)]; }); w.air.push(new Path(p)); } }
  yield;
  // ── Landmarks
  w.marks = marks.map(m => { const k = new Kit(); k.S = C.geo?1:C.S||1; k.w = w; m.f(k); const g = raise(k,m);
    g.position.set(m.x,max(0,C.water(m.x,m.z)>-1?0:ground(m.x,m.z)),m.z); g.rotation.y = m.rot; m.g = g; root.add(g); return m; });
  w.dispose = () => { scene.remove(root); root.traverse(o => { o.geometry&&o.geometry.dispose(); if(o.isInstancedMesh) o.dispose(); if(o.material&&![wallMat,cylMat,shellMat,roadMat,roofMat,treeMat,poolMat,bulbMat,propMat].includes(o.material)) o.material.dispose(); }); };
  return w;
}

const yieldMain = () => globalThis.scheduler?.yield?scheduler.yield():new Promise(r => setTimeout(r));
const makeWorld = (type,seed) => { const g = worldSteps(type,seed); let r; do r = g.next(); while(!r.done); return r.value; };
// Same work in slices, so the page keeps responding while a town is laid out. Gives up without a result once `stop` says so
const makeWorldSoon = async (type,seed,stop) => { const g = worldSteps(type,seed); for(let r;;){ r = g.next(); if(r.done) return r.value; await yieldMain(); if(stop?.()) return null; } };
