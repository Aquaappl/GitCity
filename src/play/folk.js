// ───────── People ─────────
// One mesh for everybody: trunk, head, hair, arms and legs that swing from hip and shoulder, for some a coat or a bag. put(x,y,z,turn,height,number,swing)
const FOLK = {legs:["#293041","#4a4540","#5d5348","#2f3a35","#3b3f46","#6b5f50","#1f2430","#7a746a"],skin:["#c99a78","#a87a58","#e0b594","#7d5a42","#d7a889","#5e4232"],hair:["#2b221c","#5a4330","#8b7c6c","#15130f","#3d2b1f","#b08d5b"],top:["#7d8a94","#3f4d5e","#8c5a4a","#b9b2a2","#4e6352","#2c323b","#a5684f","#5f6f86","#c8c3b6","#6d4b52","#8a7f5e","#39505a","#d0a24c","#474747","#9a8fa0","#2f5d62"]};
function folkGeo(){
  const G = [], add = (g,part,limb=0,pivot=0) => { g = g.index?g.toNonIndexed():g; g.deleteAttribute("uv"); const n = g.attributes.position.count; g.setAttribute("aP",new THREE.Float32BufferAttribute(Array.from({length:n},() => [part,limb,pivot]).flat(),3)); G.push(g); }, cyl = (a,b,h,s=8) => new THREE.CylinderGeometry(b,a,h,s,1).translate(0,h/2,0), ball = (r,a=8,b=6,...m) => new THREE.SphereGeometry(r,a,b,...m);
  // Cross sections from shoes to crown. The same shoulder/hip pivots
  // drive both halves of each limb, with the knee bending on the return.
  const oval = (x,y,z,w,h,d,part,limb=0,pivot=0) =>
    add(ball(1,8,5).scale(w,h,d).translate(x,y,z),part,limb,pivot);
  for(const q of [-1,1]){
    const x = q*.035;
    add(cyl(.024,.036,.146).translate(x,.161,0),1,q,.30);
    add(cyl(.016,.025,.148).translate(x,.022,0),1,q,.30);
    oval(x,.019,.014,.023,.019,.051,4,q,.30);
    oval(q*.079,.46,0,.029,.036,.033,0,-q,.46);
    add(cyl(.018,.026,.118).rotateZ(q*.11).translate(q*.09,.353,0),0,-q,.46);
    add(cyl(.013,.019,.09).rotateX(-.27).translate(q*.097,.273,.011),0,-q,.46);
    oval(q*.097,.26,.025,.014,.024,.017,2,-q,.46);
  }
  oval(0,.3,0,.071,.044,.046,1);
  add(cyl(.073,.065,.086).scale(1,1,.68).translate(0,.286,0),0);
  add(cyl(.065,.091,.095).scale(1,1,.64).translate(0,.371,0),0);
  oval(0,.463,0,.091,.038,.055,0);
  add(cyl(.026,.022,.052).translate(0,.49,0),2);
  oval(0,.565,.004,.04,.054,.046,2);
  oval(0,.564,.048,.008,.011,.008,2);
  for(const q of [-1,1]) oval(q*.039,.563,0,.006,.011,.009,2);
  add(ball(.046,10,7,0,2*PI,0,PI*.57).scale(.97,1.17,1.12).rotateX(.38).translate(0,.576,-.004),3);
  oval(0,.558,-.025,.041,.04,.027,3);
  add(cyl(.091,.071,.165,10).scale(1,1,.69).translate(0,.165,0),5);
  // Shoulder bag and strap, toggled together.
  add(new THREE.BoxGeometry(.036,.08,.102).translate(.106,.298,-.02),6);
  add(new THREE.BoxGeometry(.012,.153,.018).rotateZ(.16).translate(.096,.406,-.029),6);
  return mergeGeometries(G);
}
const folkMat = () => { const m = new THREE.MeshStandardMaterial({roughness:.85}), v = l => l.map(c => new THREE.Vector3(...lin(c))); m.customProgramCacheKey = () => "folk"; m.onBeforeCompile = s => { s.uniforms.uL = {value:v(FOLK.legs)}; s.uniforms.uK = {value:v(FOLK.skin)}; s.uniforms.uH = {value:v(FOLK.hair)};
  s.vertexShader = s.vertexShader.replace("#include <common>",`#include <common>\nattribute vec3 aP;attribute vec4 aF;varying vec3 vF;uniform vec3 uL[${FOLK.legs.length}];uniform vec3 uK[${FOLK.skin.length}];uniform vec3 uH[${FOLK.hair.length}];`).replace("#include <begin_vertex>",`#include <begin_vertex>
    float pt=aP.x;if(aP.y!=0.){float a=aP.y*aF.w;
      if(aP.z<.4 && transformed.y<.164){
        float bend=max(0.,-a)*1.18;
        float y=transformed.y-.164,z=transformed.z;
        transformed.y=.164+y*cos(bend)-z*sin(bend);
        transformed.z=y*sin(bend)+z*cos(bend);
      }
      float yy=transformed.y-aP.z,c=cos(a),n=sin(a);transformed.y=aP.z+yy*c-transformed.z*n;transformed.z=yy*n+transformed.z*c;}
    if(pt>4.5&&pt<5.5&&mod(aF.z,2.)<.5||pt>5.5&&aF.z<1.5)transformed*=0.;
    vF=pt<.5||pt>4.5&&pt<5.5?instanceColor:pt<1.5?uL[int(aF.x)]:pt<2.5?uK[int(floor(aF.y/8.))]:pt<3.5?uH[int(mod(aF.y,8.))]:pt<4.5?vec3(.035,.03,.028):vec3(.16,.09,.05);`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vF;").replace("#include <color_fragment>","diffuseColor.rgb=vF;"); }; return m; };
class Folk{ constructor(parent,cap){ const g = folkGeo(); this.f = new Float32Array(cap*4); g.setAttribute("aF",new THREE.InstancedBufferAttribute(this.f,4)); this.i = new Inst(parent,g,folkMat(),cap); this.cap = cap; this.top = FOLK.top.map(lin); }
  put(x,y,z,r,k,swing = 0){ if(afoot()&&hypot(x-camera.position.x,z-camera.position.z)<1.4) return; const n = this.i.n; if(n>=this.cap) return; const h = .93+.14*hash(k,84); this.i.put(x,y,z,r,h*(.95+.1*hash(k,96)),h,h,this.top[floor(hash(k,97)*this.top.length)]); this.f[n*4] = floor(hash(k,98)*FOLK.legs.length); this.f[n*4+1] = floor(hash(k,99)*FOLK.skin.length)*8+floor(hash(k,100)*FOLK.hair.length); this.f[n*4+2] = (hash(k,101)<.34?1:0)+(hash(k,102)<.3?2:0); this.f[n*4+3] = swing; }
  clear(){ this.i.n = 0; } done(){ this.i.done(); const a = this.i.geo.attributes.aF; a.clearUpdateRanges(); if(this.i.n){ a.addUpdateRange(0,this.i.n*4); a.needsUpdate = true; } } }
