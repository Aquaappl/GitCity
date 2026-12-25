// ───────── Renderer ─────────
let renderer;
try{ renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"}); }
catch(e){ const d = document.createElement("p"); d.id="err"; d.className="hud"; d.textContent=tr("nogl"); $("info").hidden = $("bar").hidden = true; document.body.append(d); throw e; }
document.body.prepend(renderer.domElement); renderer.domElement.setAttribute("role","img");
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff,.0012);
const camera = new THREE.PerspectiveCamera(46,1,1.5,2600);
const ctl = new OrbitControls(camera,renderer.domElement);
Object.assign(ctl,{enableDamping:true,dampingFactor:.07,minDistance:14,maxDistance:760,minPolarAngle:.12,maxPolarAngle:1.5,screenSpacePanning:false,autoRotateSpeed:.22,autoRotate:!still});
renderer.domElement.addEventListener("webglcontextrestored",() => { envKey = ""; dirty = true; });   // the sky light and the shadows were lost with the context
let fly = null; ctl.addEventListener("start",() => { ctl.autoRotate = false; fly = null; });
const U = {uN:{value:0},uLit:{value:0},uLate:{value:0},uHour:{value:12},uWet:{value:0},uTime:{value:0},uNeon:{value:0},uSnow:{value:0},uWind:{value:0},uSigns:{value:1},uTown:{value:0},uCalm:{value:1},uRoof:{value:0},uWords:{value:null},uDirt:{value:new THREE.Color(1,1,1)},uLand:{value:new THREE.Color(.15,.22,.07)}};
const lampU = {value:0};

// Road shader. kind 0 sidewalk, 1 street, 2 freeway, 3 ramp, 4 concrete, 5 rails, 6 dirt road, 7 junction, 8 avenue, 9 cobbles, 10 grass bank, 11 freeway with one lane each way, 12 ballast and sleepers of two tracks, 13 steel rail
const NOISE = "float nh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+1.),f.x),f.y);}";
const roadMat = new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide,envMapIntensity:.7});
roadMat.onBeforeCompile = s => {
  Object.assign(s.uniforms,U);
  s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aU;attribute vec4 aK;attribute float aAt;uniform float uN;varying vec2 vU,vQ;varying vec4 vK;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvU=aU;vK=aK;vQ=position.xz;if(aAt>uN)transformed*=0.;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>
    varying vec2 vU,vQ;varying vec4 vK;uniform float uWet,uNeon,uLit,uSnow;uniform vec3 uDirt,uLand;${NOISE}
    float ln(float x,float w){float a=fwidth(x);return clamp((w-abs(x))/max(a,.001)+.5,0.,1.)*min(1.,w*2./max(a,.001));}`)
  .replace("#include <color_fragment>",`#include <color_fragment>
    float kd=floor(vK.x+.5),x=vU.x,v=vU.y,ax=abs(x),mk=0.,nz=nn(vQ*1.3)*.5+nn(vQ*7.)*.3+nn(vQ*.21)*.35,patch_=step(.8,nn(floor(vQ*vec2(.16,.22))*7.3));vec3 neon=vec3(0.);
    vec3 rc=vec3(.088,.09,.096)*(.68+.6*nz)*(1.-.18*patch_),lc=vec3(.5)*(.75+.35*nn(vQ*3.));
    float e0=v-vK.z,e1=vK.y-v-vK.w,e=min(vK.z<0.?99.:e0,vK.w<0.?99.:e1),zb=step(.5,e)*step(e,1.6),in_=step(2.2,e);
    if(kd==0.){rc=vec3(.31,.3,.285)*(.75+.35*nz);
      // Slabs across the pavement, a kerb of its own stone, stains
      float fv=1.-clamp(fwidth(v)*7.-.2,0.,1.),sl=floor(v*1.7);rc*=1.+fv*(.12*(nh(vec2(sl,floor(x*2.+step(.5,fract(sl*.5)))))-.5)-.2*max(step(fract(v*1.7),.035),step(abs(fract(x*2.)-.5),.028)*step(.16,x)));rc=mix(rc,vec3(.37,.365,.35)*(.85+.2*nz)*(1.-.35*fv*step(fract(v*.62),.02)),1.-smoothstep(.11,.13,x));rc*=1.-.2*smoothstep(.62,.8,nn(vQ*2.7))*nn(vQ*9.);}
    else if(kd==1.){mk=ln(x,.035)*step(.5,fract(v/3.4))*in_;mk=max(mk,zb*step(.5,fract(x*1.35+.25))*step(ax,1.35)*.8);rc*=1.-.13*ln(ax-.8,.25);}
    else if(kd==8.){mk=max(ln(ax-.09,.045)*in_,ln(ax-1.55,.05)*step(.5,fract(v/3.4))*in_);mk=max(mk,zb*step(.5,fract(x*1.2+.25))*step(ax,2.9));rc*=1.-.12*max(ln(ax-.8,.22),ln(ax-2.3,.22));}
    else if(kd==14.){mk=max(ln(x,.035)*step(.5,fract(v/3.4))*in_,ln(ax-1.62,.03)*step(3.2,e));rc=mix(rc,rc*vec3(1.12,1.1,1.08)*.94,step(1.64,ax)*step(3.2,e));mk=max(mk,step(1.64,ax)*step(3.2,e)*(1.-smoothstep(.012,.03+fwidth(v),abs(fract((v-3.4)/2.05+.5)-.5)*2.05))*.85);mk=max(mk,zb*step(.5,fract(x*1.35+.25))*step(ax,2.1)*.8);rc*=1.-.13*ln(ax-.8,.25);}
    else if(kd==15.){rc=mix(vec3(.3,.265,.235),vec3(.36,.335,.3),nz);vec2 b=vec2(v*3.4+step(.5,fract(x*4.))*.5,x*8.);float f=1.-clamp(fwidth(b.y)*1.4-.2,0.,1.);rc*=1.+f*(.16*(nh(floor(b))-.5)-.22*max(step(fract(b.x),.07),step(fract(b.y),.1)));rc=mix(rc,vec3(.27,.27,.265)*(.9+.2*nz),step(abs(ax-1.15),.07));}
    else if(kd==16.){float gr=1.-smoothstep(.6,.66,ax);mk=max(ln(ax-2.36,.05)*step(.5,fract(v/3.4))*in_,ln(ax-.82,.04)*in_);mk=max(mk,zb*step(.5,fract(x*1.2+.25))*step(ax,3.8));rc*=1.-.12*max(ln(ax-1.6,.22),ln(ax-3.1,.22));rc=mix(rc,mix(vec3(.33,.32,.3),uLand*(.75+.6*nz),1.-smoothstep(.5,.54,ax)),gr*in_);mk*=1.-gr;}
    else if(kd==17.){mk=max(ln(ax-.09,.045)*in_,ln(ax-1.55,.06)*in_);mk=max(mk,zb*step(.5,fract(x*1.2+.25))*step(ax,2.9));rc=mix(rc,vec3(.23,.095,.075)*(.75+.5*nz),step(1.6,ax)*step(ax,2.95)*in_);rc*=1.-.12*max(ln(ax-.8,.22),ln(ax-2.3,.22));}
    else if(kd==2.){if(ax<.3)rc=vec3(.42);mk=max(ln(ax-5.05,.07),max(ln(ax-.55,.06),ln(ax-2.85,.06)*step(.55,fract(v/6.))));rc*=1.-.12*max(ln(ax-1.7,.3),ln(ax-4.,.3));}
    else if(kd==3.)mk=ln(ax-1.15,.055);
    else if(kd==11.){mk=max(ln(ax-.12,.045),ln(ax-2.42,.05));rc*=1.-.12*ln(ax-1.35,.3);}
    else if(kd==20.){mk=max(ln(x,.035)*step(.5,fract(v/3.4))*in_,ln(ax-1.62,.045)*step(.32,fract(v/1.7)));mk=max(mk,zb*step(.5,fract(x*1.35+.25))*step(ax,2.1)*.8);rc=mix(rc,vec3(.25,.105,.08)*(.75+.5*nz),step(1.66,ax)*step(ax,2.3)*in_);rc*=1.-.13*ln(ax-.8,.25);}
    else if(kd==21.){rc=vec3(.25,.108,.082)*(.75+.5*nz);mk=ln(x,.02)*step(.5,fract(v/1.6))*.8;}
    else if(kd==18.)rc=vec3(.3,.29,.275)*(.8+.35*nz)*(1.-.22*step(.95,fract(v/2.6)));
    else if(kd==19.)rc=vec3(.27,.275,.285);
    else if(kd==4.)rc=vec3(.44,.435,.42)*(.72+.4*nz);
    else if(kd==5.){rc=mix(vec3(.2,.19,.18),vec3(.32,.3,.28),step(.45,fract(v*1.6)))*(.8+.3*nz);mk=ln(ax-.46,.05)*.8;}
    else if(kd==12.){float sl=mix(step(.52,fract(v*2.1)),.48,clamp(fwidth(v)*3.4,0.,1.))*step(abs(ax-.82),.43);rc=mix(vec3(.245,.228,.205)*(.45+.95*nn(vQ*11.)+.25*nz),vec3(.4,.385,.355)*(.78+.3*nz),sl);}
    else if(kd==13.)rc=vec3(.3,.275,.255);
    else if(kd==6.){rc=mix(vec3(.4,.31,.2),vec3(.52,.42,.29),nz)*uDirt;rc*=1.-.22*ln(ax-.55,.16);}
    else if(kd==10.)rc=uLand*(.7+.6*nz);
    else if(kd==9.)rc=vec3(.34,.33,.31)*(.65+.6*nz);
    // Near the ground: grit, cracks that were filled, patches with a seam, covers and drains
    if(kd==1.||kd==8.||kd==7.||kd==11.||kd==14.||kd==17.){float nq=1.-clamp(fwidth(vQ.x)*9.-.15,0.,1.);if(nq>0.){rc*=1.+nq*.32*(nh(floor(vQ*46.))-.5)*(1.-uWet);vec2 pc=vQ*vec2(.16,.22),pf=fract(pc);rc*=1.-.3*nq*patch_*step(min(min(pf.x,1.-pf.x)/.16,min(pf.y,1.-pf.y)/.22),.05);
        float cr=abs(nn(vQ*.9+4.)-.5)+.012*nn(vQ*14.);rc*=1.-.42*nq*(1.-smoothstep(.006,.013,cr))*smoothstep(.45,.62,nn(vQ*.17+11.));
        if(kd!=7.){float hw=kd==8.||kd==17.?3.15:kd==14.?2.4:kd==11.?2.75:1.65,cm=v/11.,mi=floor(cm),mh=nh(vec2(mi,vK.y));vec2 mp=vec2(x-(mh-.5)*hw*1.1,(fract(cm)-.5)*11.);float md=length(mp);if(mh>.25&&in_>.5){rc=mix(rc,vec3(.075,.072,.07)*(1.+.5*step(.5,fract(mp.x*17.))*step(.5,fract(mp.y*17.))),nq*(1.-smoothstep(.115,.125,md)));rc*=1.-.4*nq*(1.-smoothstep(.012,.02,abs(md-.135)));}
          vec2 dp=vec2(ax-hw+.1,(fract(v/7.5)-.5)*7.5);rc=mix(rc,vec3(.02)+.09*step(.5,fract(dp.y*24.)),nq*step(abs(dp.x),.07)*step(abs(dp.y),.13));rc*=1.-.2*nq*step(hw-.22,ax);}}}
    // Ploughed carriageways stay darker than verges, even at city scale.
    float snowCover=kd==0.||kd==10.?.9:clamp(.62-.5*max(ln(ax-.8,.42),ln(ax-2.3,.42)*step(1.5,kd))+.35*(nn(vec2(x*2.,v*.25))-.5),0.,1.);
    if(kd==1.||kd==8.||kd==2.||kd==3.||kd==7.||kd==11.||kd==14.||kd==16.||kd==17.||kd==20.){
      float width_=kd==20.?2.3:kd==8.||kd==17.?3.15:kd==14.?2.4:kd==16.?4.1:kd==2.?5.5:kd==3.?1.35:kd==11.?2.75:1.65;
      float verge=smoothstep(width_-.46,width_,ax);
      float cleared=kd==1.?.48:.22;
      snowCover=mix(cleared*snowCover,.72,verge);
      rc*=mix(vec3(1.),vec3(.63,.66,.69),verge);
      if(kd==8.||kd==17.)mk=max(mk,ln(ax-2.88,.045)*in_);if(kd==16.)mk=max(mk,ln(ax-3.86,.045)*in_);
    }
    diffuseColor.rgb=mix(mix(rc*(1.-.42*uWet),lc,mk*(.4+.35*nn(vQ*5.)+.2*step(.32,nn(vQ*19.)))),vec3(.6,.64,.7),uSnow*snowCover);
    if(uNeon>.5&&kd!=4.&&kd!=6.){float edge=kd==0.?0.:kd==2.?ln(ax-5.1,.12):kd==8.?ln(ax-3.,.1):ln(ax-1.55,.08);neon=mix(vec3(.05,.75,1.),vec3(1.,.15,.6),step(kd,1.5)*.0+step(1.5,kd)*step(kd,2.5))*edge*(.25+uLit*1.8);}
    float puddle=uWet*smoothstep(.45,.75,nn(vQ*.35))*step(.5,kd);`)
  .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.95,.42,uWet*step(.5,kd)),.06,puddle);")
  .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
  .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=neon;");
};
class Ribbon{
  constructor(){ this.p=[];this.n=[];this.u=[];this.k=[];this.at=[];this.ix=[]; }
  add(pts,w,kind,at=0,skirt=0,m0=-1,m1=-1,rail=.45){            // pts: [x,y,z]
    let len = 0; const L = [0]; for(let i=1;i<pts.length;i++) L.push(len += hypot(pts[i][0]-pts[i-1][0],pts[i][2]-pts[i-1][2]));
    const n = pts.length, cl = n>3&&hypot(pts[0][0]-pts[n-1][0],pts[0][2]-pts[n-1][2])<.01;
    const turns = []; if(!skirt) for(let i=1;i<n-1;i++){ const [a,,c] = pts[i-1], [p,,q] = pts[i], [b,,d] = pts[i+1]; if((p-a)*(b-p)+(q-c)*(d-q)<-.1*hypot(p-a,q-c)*hypot(b-p,d-q)) turns.push(i); }
    if(turns.length) return this.fold(pts,w,kind,at,m0,m1,L,turns);
    const E = pts.map((p,i) => { const a = pts[i?i-1:cl?n-2:0], b = pts[i<n-1?i+1:cl?1:n-1], dx=b[0]-a[0], dz=b[2]-a[2], q=hypot(dx,dz)||1; return [-dz/q,dx/q]; });
    const strip = (f,l=pts.map((p,i) => [p,E[i],L[i],0])) => { const base = this.p.length/3; l.forEach(([p,e,v0,cut],i) => { for(const s of [-1,1]){ const v = f(p,e,s,cut); this.p.push(...v[0]); this.n.push(...v[1]); this.u.push(v[2],v0); this.k.push(v[3],len,m0,m1); this.at.push(at); }
      if(i){ const b = base+i*2; this.ix.push(b-2,b-1,b,b-1,b+1,b); } }); };
    strip((p,e,s) => [[p[0]+e[0]*w*s,p[1],p[2]+e[1]*w*s],[0,1,0],w*s,kind]);
    if(skirt) for(const q of [-1,1]) for(const l of this.walls(pts,E,w*q)){
      strip((p,e,s,cut) => [[p[0]+e[0]*(w-cut)*q,p[1]+(s>0?rail:-skirt),p[2]+e[1]*(w-cut)*q],[e[0]*q,0,e[1]*q],0,4],l);
      strip((p,e,s) => [[p[0]+e[0]*(w-.18)*q,p[1]+(s>0?rail:0),p[2]+e[1]*(w-.18)*q],[-e[0]*q,0,-e[1]*q],0,4],l);
      strip((p,e,s,cut) => [[p[0]+e[0]*(w-(s>0?cut:.18))*q,p[1]+rail,p[2]+e[1]*(w-(s>0?cut:.18))*q],[0,1,0],0,4],l);
    }
  }
  // A road that turns back on itself: one strip up to each sharp corner, a round outside there, and no lines where it lies over itself
  fold(pts,w,kind,at,m0,m1,L,turns){ const legs = [0,...turns].map((a,i) => pts.slice(a,(turns[i]??pts.length-1)+1)), wide = kind===8, plain = wide||kind===1?7:kind, free = wide?w*1.5:w*1.05, first = [0,...turns];
    const over = (x,z,l) => legs.some(q => q!==l&&q.some((b,i) => i&&segD(x,z,[q[i-1][0],q[i-1][2]],[b[0],b[2]])<free));
    legs.forEach((l,j) => { let run = [l[0]], s0 = L[first[j]], s = s0, was = null; const flush = () => { if(run.length<2) return; const b = this.p.length/3; this.add(was?run.map(([x,y,z]) => [x,y-.008,z]):run,w,was?plain:kind,at,0,m0,m1); for(let i=b;i<this.p.length/3;i++){ this.u[i*2+1] += s0; this.k[i*4+1] = L.at(-1); if(was) this.u[i*2] = 0; } };
      for(let i=1;i<l.length;i++){ const a = l[i-1], c = l[i], d = hypot(c[0]-a[0],c[2]-a[2]), n = plain===kind?1:max(1,Math.ceil(d/.5)); for(let k=1;k<=n;k++){ const t = (k-.5)/n, o = plain!==kind&&over(lerp(a[0],c[0],t),lerp(a[2],c[2],t),l); if(was!==null&&o!==was&&run.length){ const q = [0,1,2].map(m => lerp(a[m],c[m],(k-1)/n)); if(k>1) run.push(q); flush(); run = [q]; s0 = s; } was = o; s += d/n; } run.push(c); } flush(); });
    for(const i of turns) this.disc(pts[i][0],pts[i][1]+.003,pts[i][2],w,plain,at); }
  // The stretches of an edge that carry a wall: this.gap(x,y,z) is true where another road needs the way free
  walls(pts,E,w){ const line = pts.map((p,i) => [p,E[i],0,0]); if(!this.gap) return [line]; const o = [[]], end = ([p,e]) => [p,e,0,.18];
    line.forEach((b,i) => { const a = line[max(0,i-1)], n = max(1,Math.ceil(hypot(b[0][0]-a[0][0],b[0][2]-a[0][2])/.4)); for(let k=1;k<=n;k++){ const m = k===n?b:[b[0].map((v,j) => lerp(a[0][j],v,k/n)),b[1].map((v,j) => lerp(a[1][j],v,k/n)),0,0], l = o.at(-1); if(this.gap(m[0][0]+m[1][0]*w,m[0][1],m[0][2]+m[1][1]*w)){ if(l.length){ l.push(end(l.at(-1))); o.push([]); } } else { if(!l.length&&o.length+i>1) l.push(end(m)); l.push(m); } } });
    return o.filter(l => l.length>3); }
  disc(x,y,z,r,kind,at){ const b = this.p.length/3, n = 14; for(let i=0;i<=n;i++){ const a = i/n*2*PI, c = i===n; this.p.push(c?x:x+cos(a)*r,y,c?z:z+sin(a)*r); this.n.push(0,1,0); this.u.push(0,0); this.k.push(kind,0,-1,-1); this.at.push(at); if(i<n) this.ix.push(b+n,b+(i+1)%n,b+i); } }
  mesh(parent){ const g = new THREE.BufferGeometry(), A = (n,a,s) => g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); A("position",this.p,3);A("normal",this.n,3);A("aU",this.u,2);A("aK",this.k,4);A("aAt",this.at,1); g.setIndex(this.ix);
    const m = new THREE.Mesh(g,roadMat); m.frustumCulled = false; m.receiveShadow = true; parent.add(m); return m; }
}

// Instanced meshes
class Inst{
  constructor(parent,geo,mat,cap,style,cast=true){ this.m = new THREE.InstancedMesh(geo,mat,max(1,cap)); this.a = this.m.instanceMatrix.array; this.c = new Float32Array(max(1,cap)*3); this.m.instanceColor = new THREE.InstancedBufferAttribute(this.c,3);
    if(style){ this.s = new Float32Array(max(1,cap)*2); geo.setAttribute("aS",new THREE.InstancedBufferAttribute(this.s,2)); } this.geo = geo; this.cap = cap; this.n = 0; this.m.frustumCulled = false; this.m.castShadow = cast; this.m.receiveShadow = cast; parent.add(this.m); }
  put(x,y,z,rot,sx,sy,sz,col,seed=0,style=0,pitch=0){ if(this.n>=this.cap) return; const i = this.n++, o = i*16, a = this.a, c = cos(rot), s = sin(rot);
    a[o]=c*sx;a[o+1]=0;a[o+2]=-s*sx;a[o+3]=0;a[o+4]=0;a[o+5]=sy;a[o+6]=0;a[o+7]=0;a[o+8]=s*sz;a[o+9]=pitch*sz;a[o+10]=c*sz;a[o+11]=0;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1;
    this.c[i*3]=col[0];this.c[i*3+1]=col[1];this.c[i*3+2]=col[2]; if(this.s){this.s[i*2]=seed;this.s[i*2+1]=style;} }
  // Send only the part in use to the GPU, not the whole reserve
  done(){ this.m.count = this.n; for(const a of [this.m.instanceMatrix,this.m.instanceColor,this.s&&this.geo.attributes.aS]) if(a){ a.clearUpdateRanges(); if(this.n){ a.addUpdateRange(0,this.n*a.itemSize); a.needsUpdate = true; } } return this; }
}

// Facade shader. 0 plain, 1 apartments, 2 ribbon windows, 3 curtain glass, 4 shops below, 5 train, 6 Edo, 7 neon future, 8 LED screen, 9 masonry, 10 factory, 11 half-timbered, 12 mud brick
const FH = 1.1;
// How deep windows lie in the wall, in units of three metres. FACADE entries may say it themselves (dp)
const DEEP = {1:.09,2:.06,3:.02,4:.07,7:.02,9:.1,10:.05,11:.07,12:.15,13:.09,14:.06,44:.1,45:.1,46:.07,47:.08,48:.05,49:.05,50:.05,51:.1,52:.095,53:.02,54:.03,55:.1,56:.07};
const wallMaterial = cyl => { const ids = {...DEEP,...Object.fromEntries(FACADE.filter(f => f.dp!==undefined).map(f => [f.id,f.dp]))}, reveal = Object.entries(ids).reduceRight((o,[k,v]) => `st==${k}.?${v.toFixed(3)}:(${o})`,"0."), m = new THREE.MeshStandardMaterial({roughness:.88}); m.customProgramCacheKey = () => "wall"+cyl; m.onBeforeCompile = s => {
  Object.assign(s.uniforms,U);
  s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aS;varying vec3 vP,vNn;flat varying vec3 vSc;flat varying vec2 vS;flat varying float vDk,vOc;flat varying vec3 vAx,vAz;varying vec3 vV;")
   .replace("#include <begin_vertex>","#include <begin_vertex>\nmat4 mi=modelMatrix*instanceMatrix;vAx=normalize(mi[0].xyz);vAz=normalize(mi[2].xyz);vV=(mi*vec4(position,1.)).xyz-cameraPosition;vSc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=position*vSc;vNn=normal;vS=aS;{float hu=floor(aS.x*.01);vS.x-=100.*hu;vDk=abs(hu-1.)<.5?1.:0.;vOc=hu>1.5?(hu-2.)*.125:1.;}");
  s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>
    varying vec3 vP,vNn;flat varying vec3 vSc;flat varying vec2 vS;flat varying float vDk,vOc;flat varying vec3 vAx,vAz;varying vec3 vV;uniform float uLit,uLate,uHour,uTime,uSnow,uSigns,uRoof;uniform sampler2D uWords;${NOISE}
    // Interior mapping: the box-shaped room behind a window
    float room(vec2 p,vec2 sz,vec3 d,float h){float D=1.35;d.z=max(d.z,.02);float tx=d.x>0.?(sz.x-p.x)/d.x:-p.x/min(d.x,-1e-4),ty=d.y>0.?(sz.y-p.y)/d.y:-p.y/min(d.y,-1e-4),tz=D/d.z,t=min(tz,min(tx,ty));vec3 q=vec3(p,0.)+d*t;float dep=clamp(q.z/D,0.,1.),c;
      if(t==tz)c=.62-.3*step(q.y,sz.y*(.25+.3*h))*step(.3,fract(q.x*1.7+h*5.));else if(t==tx)c=.5;else if(d.y>0.)c=.75+.6*step(abs(fract(q.z*1.4)-.5),.16);else c=.26;return c*(1.-.35*dep);}
    float h3(vec3 p){p=fract(p*vec3(.1031,.1103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float bx(float f,float a,float b,float w){return smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));}
    // The face of a wall at a place u,y of it: windows (win), how much of a cell is window (avg, for the distance), what lies in shadow, and the colour of the wall. shop: this is the window of a shop
    void facade(float st,float u,float y,float w,float face,bool sd,float fh,float cw,float cols,float sA,float sB,inout vec3 col_,inout vec3 em,out float win,out float avg,out float shade,out float shop){
          win=0.;avg=.36;shade=0.;shop=0.;float cx=(u/w+.5)*cols,cy=y/fh,fl=floor(cy),ci=floor(cx),fx=fract(cx),fy=fract(cy),wx=fwidth(cx)*.7,wy=fwidth(cy)*.7,far=clamp(max(wx,wy)*1.8-.35,0.,1.);
          if(st==1.){float hx=.5-(.2+.24*sA)*.5-.14*step(.6,sB);win=bx(fx,hx,1.-hx,wx)*bx(fy,sB>.72?.05:.24,.8,wy);avg=(1.-2.*hx)*.6;win*=1.-step(.72,sA)*bx(fx,.485,.515,wx)*.8;shade=bx(fy,.7,.8,wy);if(face>2.5){float rail=bx(fy,.0,.3,wy);col_*=1.+.25*rail-.2*(1.-rail)*(1.-far);}}
          else if(st==2.){win=bx(fy,.3,.86,wy)*bx(fx,.03,.97,wx);avg=.52;shade=bx(fy,.78,.86,wy);}
          else if(st==3.){win=bx(fy,.07,.95,wy)*bx(fx,.05,.95,wx);avg=.8;}
          else if(st==7.){win=bx(fy,.1,.97,wy)*bx(fx,.03,.97,wx);avg=.85;}
          else if(st==9.){win=bx(fx,.27,.73,wx)*bx(fy,.14,.82,wy);avg=.31;shade=bx(fy,.72,.82,wy);col_*=1.+.18*bx(fy,.0,.07,wy)-.1*bx(fy,.9,.97,wy);}
          else if(st==10.){win=bx(fx,.08,.92,wx)*bx(fy,.55,.8,wy);avg=.2;col_*=.93+.07*sin(u*14.)*(1.-min(1.,fwidth(u)*8.));}
          else if(st==11.){win=bx(fx,.3,.7,wx)*bx(fy,.32,.74,wy);avg=.2;vec3 wd=vec3(.11,.065,.04);float bm=max(max(bx(fx,0.,.07,wx),bx(fx,.93,1.,wx)),max(bx(fy,0.,.09,wy),bx(fy,.93,1.,wy)));float dg=(1.-smoothstep(.05,.1,abs(fract(fx+(mod(ci+fl,2.)<.5?fy:-fy))-.5)))*step(.6,h3(vec3(ci,fl,vS.x*13.)));col_=mix(col_,wd,max(bm,dg*(1.-win))*(1.-far*.7)*step(.5,fl+step(.35,vS.x)));}
          else if(st==13.){win=bx(fx,.3,.62,wx)*bx(fy,.42,.72,wy)*step(.5,h3(vec3(ci,fl,vS.x*5.+face)));avg=.08;float sm=max(1.-smoothstep(.0,.03+wx,min(fx,1.-fx)),1.-smoothstep(0.,.03+wy,min(fy,1.-fy)));col_*=(1.-.4*sm*(1.-far))*(.88+.16*h3(vec3(ci,fl,vS.x*3.+face)));col_=mix(col_*vec3(.8,.72,.64),col_,smoothstep(0.,1.2,vP.y+.6*nn(vec2(u*2.,1.))));}
          else if(st==14.){win=bx(fy,.12,.86,wy)*bx(fx,.04,.96,wx);avg=.6;float fin=step(.62,fract(u*2.6))*clamp(1.4-fwidth(u)*7.,0.,1.);col_=mix(col_,vec3(.36,.24,.14)*(.8+.4*nn(vec2(u*9.,vP.y*.6))),fin);win*=1.-fin;shade=bx(fy,.74,.86,wy);}
          ${FACADE.map(f => `else if(st==${f.id}.){${f.glsl.replaceAll("diffuseColor.rgb","col_")}}`).join("\n          ")}
          else if(st==12.){win=bx(fx,.38,.62,wx)*bx(fy,.45,.75,wy)*step(.45,h3(vec3(ci,fl,vS.x*7.+face)));avg=.05;}
          else{win=bx(fx,.2,.8,wx)*bx(fy,.28,.82,wy);avg=.32;shade=bx(fy,.72,.82,wy);}
    }
    // What stands in a shop: shelves with goods along the back, a counter, lamps in rows
    vec3 store(vec2 p,vec2 sz,vec3 d,float h){float D=1.5;d.z=max(d.z,.02);float tx=d.x>0.?(sz.x-p.x)/d.x:-p.x/min(d.x,-1e-4),ty=d.y>0.?(sz.y-p.y)/d.y:-p.y/min(d.y,-1e-4),tz=D/d.z,t=min(tz,min(tx,ty));vec3 q=vec3(p,0.)+d*t,wl=mix(vec3(.5,.46,.38),vec3(.4,.44,.44),h);
      if(t==ty)return d.y>0.?vec3(.5)+1.1*step(abs(fract(q.z*1.6)-.5),.12):vec3(.42,.36,.29)*(1.-.35*q.z/D);float a=t==tz?q.x:q.z,row=floor(q.y*4.6),up=fract(q.y*4.6),it=floor(a*(9.+4.*h)),v=h3(vec3(it,row+h*30.,t==tz?3.:7.));
      vec3 g=.5+.5*cos(6.283*(v*1.7+h+vec3(0.,.33,.6)));g=mix(vec3(dot(g,vec3(.33))),g,.3)*.55+.06;float on=step(.12,up)*step(up,.45+.45*fract(v*7.))*step(.14,fract(a*(9.+4.*h)))*step(row,2.5)*step(.2,v);
      return mix(wl*(step(.12,up)*.5+.5),g,on)*(1.-.32*q.z/D);}`)
  .replace("#include <color_fragment>",`#include <color_fragment>
    float win=0.;vec3 em=vec3(0.);float st=floor(vS.y+.5);
    // 143: a shipping container, 144: a hedge, 145: a wooden case with a frame
    if(st>142.5&&st<145.5){float pn=1.-clamp(fwidth(vP.y)*9.-.2,0.,1.);bool sx_=abs(vNn.x)>.5;float pu=sx_?vP.z:vP.x,pl=sx_?vSc.z:vSc.x;vec2 pe=vec2(pl*.5-abs(pu),min(vP.y,vSc.y-vP.y));
      if(st<143.5){float rb=.5+.5*cos(pu*52.);if(vNn.y>.5)rb=.5+.5*cos(vP.z*52.);float dr=!sx_&&vNn.y<.5?1.:0.;diffuseColor.rgb*=.8+.2*mix(.6,mix(rb,max(step(abs(abs(pu)-.12),.012),.55),dr),pn);diffuseColor.rgb*=1.-.35*pn*step(min(pe.x,pe.y),.035)*step(vNn.y,.5);diffuseColor.rgb*=.82+.3*nn(vec2(pu*2.+vS.x*30.,vP.y*3.));}
      else if(st<144.5){vec2 hq=vNn.y>.5?vP.xz:vec2(pu,vP.y);float a=nn(hq*13.+vS.x*20.),b=nn(hq*34.+3.);if(vNn.y<.5&&vSc.y-vP.y<.075*nn(vec2(pu*11.+vS.x*9.,1.))*pn)discard;diffuseColor.rgb=mix(vec3(.045,.07,.022),vec3(.15,.2,.06),a*.55+b*.45)*mix(.7,1.15,vP.y/vSc.y)*(vNn.y>.5?1.2:1.);}
      else{float pk=step(.9,fract((vNn.y>.5?vP.x:vP.y)*9.)),fr=step(min(pe.x,pe.y),.055);diffuseColor.rgb*=.8+.25*nn(vec2(pu*3.,floor(vP.y*9.)*7.+vS.x*9.));if(vNn.y<.5)diffuseColor.rgb*=1.+pn*(.18*fr-.3*pk*(1.-fr)-.25*step(abs(min(pe.x,pe.y)-.06),.008));else diffuseColor.rgb*=1.-.3*pn*pk;}
      st=0.;}
    // 146: a board with a word or a drawing (src/signs.js), in a frame. Broad ones lie, tall ones stand, square ones have a drawing. Some are lit at night
    if(st>145.5&&st<146.5){if(abs(vNn.y)<.5){bool sx_=abs(vNn.x)>.5;vec2 sz=vec2(sx_?vSc.z:vSc.x,vSc.y),p=vec2(sx_?-vP.z*sign(vNn.x):vP.x*sign(vNn.z),vP.y-sz.y*.5);if(min(sz.x,sz.y)>.14){float as=sz.x/sz.y,k=floor(fract(vS.x*97.3)*24.);vec2 fit,at,cs;
        if(as>1.5){cs=vec2(.25,.0625);at=vec2(mod(k,4.),floor(k/4.))*cs;fit.x=min(sz.x*.86,sz.y*3.1);fit.y=fit.x*.25;}else if(as<.7){cs=vec2(.0625,.25);k=mod(k,16.);at=vec2(k*.0625,.5);fit.y=min(sz.y*.92,sz.x*3.3);fit.x=fit.y*.25;}else{cs=vec2(.125);k=mod(k,16.);at=vec2(mod(k,8.)*.125,.75+floor(k/8.)*.125);fit=vec2(min(sz.x,sz.y)*.82);}
        vec2 q=vec2(p.x,-p.y)/fit+.5,uv=at+clamp(q,.01,.99)*cs;float m=texture2D(uWords,uv).r*step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5),lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));vec3 bg=diffuseColor.rgb*(.9+.2*nn(p*5.+vS.x*9.)),ink=lum>.3?diffuseColor.rgb*.12:vec3(.82,.79,.7);vec2 ed=sz*.5-abs(p);float fr=(1.-smoothstep(.018,.028+fwidth(p.y),min(ed.x,ed.y)))*(1.-clamp(fwidth(p.y)*18.-.3,0.,1.));
        diffuseColor.rgb=mix(mix(bg,ink,m),bg*.45,fr);float lit_=step(.4,fract(vS.x*17.))*uLit*(1.-.8*uLate);em=(lum>.3?bg*(1.-m)*1.1:mix(bg*.5,ink*1.15,m))*lit_;}}st=0.;}
    // 142: a crate of slats, full of fruit
    if(st>141.5&&st<142.5){float cn=1.-clamp(fwidth(vP.x)*24.-.3,0.,1.);if(vNn.y>.5){vec2 g=vP.xz*17.+vec2(step(.5,fract(vP.z*8.5))*.5,0.),b=fract(g)-.5;float hh=h3(vec3(floor(g),vS.x*40.)),d=length(b);float fk=fract(vS.x*7.3);vec3 fr=fk<.22?vec3(.42,.05,.03):fk<.42?vec3(.6,.24,.03):fk<.6?vec3(.13,.24,.04):fk<.78?vec3(.55,.42,.06):vec3(.3,.13,.06);vec2 e=vSc.xz*.5-abs(vP.xz);diffuseColor.rgb=mix(diffuseColor.rgb,mix(fr*.6,fr*(1.25-1.5*d)*(.75+.5*hh),cn),step(.025,min(e.x,e.y)));}else diffuseColor.rgb*=1.-.55*cn*step(.72,fract(vP.y*11.));st=0.;}
    // 140: a railing of bars, 141: one of glass. Between the bars there is nothing
    if(st>139.5&&st<141.5){bool sr=vSc.z>vSc.x;float ru=sr?vP.z:vP.x,rl=sr?vSc.z:vSc.x,rn=1.-clamp(fwidth(ru)*22.-.6,0.,1.),tp=vSc.y-vP.y;if(st<140.5){float bar=max(max(step(tp,.045),step(vP.y,.035)),max(step(rl*.5-abs(ru),.03),step(.5,fract(ru/max(.9,rl/max(1.,floor(rl/1.1+.5)))+.5)*0.)));bar=max(bar,step(abs(fract(ru*9.)-.5),.13));float fill=mix(step(fract(52.983*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))),.4),bar,rn);if(max(fill,step(tp,.045))<.5&&vNn.y<.5)discard;}
      else{diffuseColor.rgb=mix(vec3(.36,.43,.45)*(.85+.25*vP.y/vSc.y),diffuseColor.rgb,max(step(tp,.04),step(abs(fract(ru/1.1)-.5),.018)));}st=0.;}
    if(st>.5){
      if(vNn.y>${cyl?".96":".5"}){if(st!=5.&&st!=8.){vec2 e=vSc.xz*.5-abs(vP.xz);float ed=1.-smoothstep(.12,.2,${cyl?"vSc.x*.5-length(vP.xz)":"min(e.x,e.y)"});vec3 rf=st==7.?vec3(.13,.2,.1):vec3(.27,.275,.28);diffuseColor.rgb=mix(rf*(.7+.4*h3(vec3(floor(vS.x*9.),1.,2.))+.3*nn(vP.xz*2.+vS.x*50.)),diffuseColor.rgb*.9,ed);}}
      else if(abs(vNn.y)<${cyl?".97":".5"}){
        ${cyl?"float face=1.,w=3.1416*vSc.x,u=atan(vP.x,vP.z)*vSc.x*.5;bool sd=false;":"bool sd=abs(vNn.x)>.5;float u=sd?vP.z:vP.x,w=sd?vSc.z:vSc.x,face=sd?(vNn.x>0.?1.:2.):(vNn.z>0.?3.:4.);"}
        if(st!=5.&&st!=8.&&st!=7.)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74);
        diffuseColor.rgb*=.84+.2*nn(vec2(u*.7,vP.y*.35)+vS.x*30.)+.08*nn(vec2(u*6.,vP.y*.7)+face);
        diffuseColor.rgb*=1.-.22*smoothstep(1.4,0.,vP.y)*nn(vec2(u*2.,3.)+vS.x*9.);
        {float nr=1.-clamp(fwidth(u)*22.-.3,0.,1.);if(nr>0.){vec2 bk=vec2(u*3.6+step(.5,fract(vP.y*4.5))*.5,vP.y*9.);vec2 bf=fract(bk);float mort=max(step(bf.y,.14),step(bf.x,.06));if(st==9.)diffuseColor.rgb*=1.-nr*(.16*mort-.1*(nh(floor(bk))-.5));else if(st==1.||st==2.||st==4.)diffuseColor.rgb*=1.-nr*.1*max(step(fract(u*.8),.02),step(fract(vP.y/1.1),.03));}}
        if(st==5.){float a=fwidth(vP.y);win=bx(vP.y,.72,1.22,a)*(sd?step(.16,abs(fract(u*.9)-.5)*2.):1.);float sp=bx(vP.y,.3,.46,a);vec3 sc=vS.x<.5?vec3(.03,.36,.16):vS.x<1.5?vec3(.6,.42,.03):vec3(.02,.4,.6);diffuseColor.rgb=mix(diffuseColor.rgb,sc,sp);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.13,.15),win);em=vec3(1.,.85,.6)*win*uLit*1.1+(vS.x>1.5?sc*sp*uLit*2.:vec3(0.));}
        else if(st==8.){vec2 q=vec2(u,vP.y);float t=floor(uTime*.45+vS.x*9.);vec3 a=.5+.5*cos(6.283*(h3(vec3(t,vS.x*50.,1.))+vec3(0.,.33,.67))),b=.5+.5*cos(6.283*(h3(vec3(t,vS.x*50.,4.))+vec3(0.,.33,.67)));
          float r=nn(q*.8+t*3.),bar=step(.5,fract((q.y+q.x*.4)*.35+t*.37));vec3 c=mix(a,b,smoothstep(.35,.65,r));c=mix(c,vec3(1.),bar*.25);diffuseColor.rgb=c*.25;em=c*(.18+uLit*1.1);}
        else if(st==6.){float cols=max(1.,floor(w/1.7+.01)),cx=(u/w+.5)*cols,fl=floor(vP.y/1.25),fy=fract(vP.y/1.25),fx=fract(cx),a=fwidth(cx),b=fwidth(vP.y);
          win=bx(fx,.12,.88,a)*(fl<.5?bx(fy,.12,.78,b):bx(fy,.38,.76,b));float lat=mix(step(.42,fract(u*4.2)),.58,clamp(fwidth(u)*9.-.6,0.,1.));
          vec3 wood=vec3(.13,.08,.05),pl=diffuseColor.rgb;pl=mix(wood*1.3,pl,step(.5,fl)*.92+(1.-step(.5,fl))*.18);pl=mix(pl,wood,bx(fx,.94,1.,a)+bx(fx,0.,.05,a));
          float on=step(h3(vec3(floor(cx)+face*17.,fl,vS.x*91.)),uLit*.62);diffuseColor.rgb=mix(pl,mix(vec3(.62,.55,.42),wood,lat*.75),win);em=vec3(1.,.5,.17)*win*(1.-lat*.8)*on*1.1;win*=.0;}
        else{
          float fh=st==7.?1.6:st==9.?1.25:${FH},sA=fract(vS.x*13.7),sB=fract(vS.x*31.3),cw=st==1.?1.+sB*.9:st==2.?1.5:st==3.?.75:st==4.?1.15:st==7.?.9:st==9.?.95:st==11.?1.1:st==12.?1.5:st==13.?1.4:st==14.?1.6:2.4;if(st==10.)fh=2.2;if(st==11.)fh=1.25;if(st==12.)fh=1.35;if(st==13.)fh=1.5;if(st==14.)fh=1.45;${FACADE.map(f => `if(st==${f.id}.){cw=${f.cw.toFixed(3)};fh=${f.fh.toFixed(3)};}`).join("")}
          float cols=max(1.,floor(w/cw+.01)),cx=(u/w+.5)*cols,cy=vP.y/fh,fl=floor(cy),ci=floor(cx);
          float fx=fract(cx),fy=fract(cy),wx=fwidth(cx)*.7,wy=fwidth(cy)*.7,far=clamp(max(wx,wy)*1.8-.35,0.,1.);
          float avg,shade,shop;vec3 bare=diffuseColor.rgb,face_=bare;facade(st,u,vP.y,w,face,sd,fh,cw,cols,sA,sB,face_,em,win,avg,shade,shop);diffuseColor.rgb=face_;
          float rw=w/cols;vec3 dl=vec3(dot(vV,vAx),vV.y,dot(vV,vAz)),rd=sd?vec3(dl.z,dl.y,-sign(vNn.x)*dl.x):vec3(dl.x,dl.y,-sign(vNn.z)*dl.z);
          ${cyl?"":`// Windows lie back in the wall. From near, look at the wall once more where the glass is, one reveal deep: what is no longer window there is its side, its sill or the dark under its lintel
          {float dp=${reveal},nd=length(vV),nq=(1.-smoothstep(34.,60.,nd))*(1.-far);if(nq>0.&&win>.02&&dp>0.){vec2 sh=clamp(rd.xy/max(rd.z,nd*.1)*dp,vec2(-.4),vec2(.4));float u1=clamp(u+sh.x,-w*.5,w*.5),y1=max(vP.y+sh.y,.01),w1,a1,s1,p1;vec3 c1=bare,e1=vec3(0.);facade(st,u1,y1,w,face,sd,fh,cw,cols,sA,sB,c1,e1,w1,a1,s1,p1);
            float ud=abs(sh.y)/(abs(sh.x)+abs(sh.y)+1e-4);vec3 jb=mix(bare,vec3(dot(bare,vec3(.33))),.3)*mix(.6,rd.y>0.?.3:.98,smoothstep(.35,.65,ud));float rv=win*(1.-w1)*nq;diffuseColor.rgb=mix(diffuseColor.rgb,jb,rv);em*=1.-rv;win*=mix(1.,w1,nq);shade=mix(shade,s1,nq);
            cx=(u1/w+.5)*cols;cy=y1/fh;ci=floor(cx);fx=fract(cx);if(floor(cy)==fl)fy=fract(cy);}}`}
          bool off=st==2.||st==3.||st==7.||st==14.${FACADE.filter(f => f.office).map(f => `||st==${f.id}.`).join("")};
          // After midnight offices are dark but for a few floors
          float open_=off?mix(1.,step(.87,h3(vec3(fl,vS.x*53.,7.)))*1.2+.1,uLate):1.;
          float on=step(h3(vec3(ci+face*17.,fl,vS.x*91.)),uLit*(off?.5:.52)*open_),tone=h3(vec3(ci+face*5.,fl+9.,vS.x*37.));
          vec3 lc=off?mix(vec3(1.,.7,.34),vec3(.74,.86,1.),step(.72,tone)):mix(vec3(1.,.5,.16),vec3(1.,.72,.36),tone);
          // People come home, go to bed and get up at their own times, flat by flat (two windows are one flat), and not every room is lit. vOc: how much of the house is lived in. In a house of many floors the stairs stay lit
          float hr=uHour<3.5?uHour+24.:uHour,share=1.;
          if(!off&&st!=10.&&st!=54.){vec3 fs=vec3(floor(ci*.5)+face*17.,fl,vS.x*91.);float a=h3(fs),b=h3(fs+5.),ev=smoothstep(0.,.15,hr-16.3-a*3.3)*(1.-smoothstep(0.,.15,hr-21.2-b*3.4)),mo=smoothstep(0.,.12,hr-5.1-b*1.8)*(1.-smoothstep(0.,.12,hr-6.5-a*1.7)),gm=step(b,.4)*step(7.,hr)*step(hr,17.5);
            on=max(max(ev,mo),max(gm,step(.975,a)))*step(h3(vec3(ci+face*7.,fl,vS.x*47.)),.7)*step(h3(fs+9.),vOc)*smoothstep(.02,.3,uLit);
            share=vOc*.7*max(max(clamp((hr-16.3)/3.3,0.,1.)*(1.-clamp((hr-21.2)/3.4,0.,1.)),clamp((hr-5.1)/1.8,0.,1.)*(1.-clamp((hr-6.5)/1.7,0.,1.))),max(.03,.4*step(7.,hr)*step(hr,17.5)));
            if(st>=44.&&vSc.y/fh>2.9&&${cyl?"false":"face==3."}&&ci==floor(h3(vec3(vS.x*13.,1.,4.))*cols)&&fl>.5){on=.75*uLit*step(.1,vOc);lc=vec3(1.,.86,.62);}}
          else on*=step(h3(vec3(fl,vS.x*29.,3.)),vOc*1.15);
          // Shops close in the evening, each at its time, a few never. Then a shutter is down or only a small lamp is left
          float shut_=0.;if(shop>.5){float q=h3(vec3(vS.x*23.,8.,1.)),q2=fract(q*17.);shut_=q>.88?0.:1.-step(6.6+q2*2.6,uHour)*step(uHour,19.4+q*3.2);if(vDk>.5||vOc<.05)shut_=1.;if(shut_>.5&&q2<.55){float rb=mix(.5+.5*sin(vP.y*70.),.5,clamp(fwidth(vP.y)*20.-.4,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.34,.33)*(.72+.3*rb),win);win=0.;}em*=1.-.75*shut_;}
          float cur=st==1.||st==9.||st==11.?step(fy,.8-.5*step(.6,tone)):1.,wash=.85;
          if(st==4.&&fl<.5){win=bx(fract(cx*.5),.05,.95,wx*.5)*bx(fy,.08,.66,wy);shade=0.;on=step(.01,uLit)*step(h3(vec3(vS.x*77.,3.,1.)),uLit*1.3);wash=1.25;
            float sg=bx(fy,.7,.96,wy);vec3 sc=.5+.5*cos(6.283*(vS.x*7.+vec3(0.,.33,.67)));sc=mix(vec3(dot(sc,vec3(.33))),sc,.55);diffuseColor.rgb=mix(diffuseColor.rgb,uSigns>.5?sc*.42:vec3(.1,.065,.042)*(.8+.5*nn(vec2(u*5.,1.))),sg*(uSigns>.5?step(.3,fract(vS.x*17.)):1.));em+=sc*sg*uLit*.7*uSigns*step(.3,fract(vS.x*17.));}
          win=mix(win,avg,far);on=mix(on,off?uLit*.5*mix(1.,.26,uLate)*vOc:uLit*share,far);
          float inr=${cyl?".55":"mix(room(vec2(fx*rw,fy*fh),vec2(rw,fh),rd,tone),.5,far)"};
          vec3 gl=st==3.||st==7.${FACADE.filter(f => f.glass).map(f => `||st==${f.id}.`).join("")}?mix(vec3(.38,.5,.58),vec3(.56,.56,.5),fract(vS.x*5.)):vec3(.3,.36,.41);if(st==7.)gl=mix(vec3(.3,.44,.52),vec3(.55,.56,.54),fract(vS.x*3.));
          vec3 in_=vec3(.5,.47,.42)*inr;float gk=.55;
          if(!off&&shop<.5&&far<1.){float cq=h3(vec3(ci+face*11.,fl+3.,vS.x*61.)),cu=max(step(.38,cq)*smoothstep(.0,.03,abs(fx-.5)-.07-.13*fract(cq*7.)),step(.8,cq)*step(.86-.5*fract(cq*13.),fy));vec3 cl=mix(vec3(.6,.57,.5),.42+.3*cos(6.283*(fract(cq*29.)+vec3(0.,.2,.45))),.35)*(.82+.18*sin(u*75.)*(1.-far));in_=mix(in_,cl,cu*(1.-far));gk=mix(.55,.3,cu);}
          if(shop>.5&&far<1.){float bw=max(1.,floor(w/1.65+.5)),bx_=(u/w+.5)*bw;in_=mix(in_,store(vec2(fract(bx_*.5)*2.*w/bw,fy*fh),vec2(2.*w/bw,fh),rd,h3(vec3(floor(bx_*.5),vS.x*17.,2.))),1.-far)*1.15;gk=.26;}if(shop>.5)em+=in_*win*mix(1.,.07,shut_)*(mix(.16,1.25,uLit)*mix(vec3(1.),vec3(1.,.84,.62),uLit))*(1.-.6*shade);
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.5*shade*win),mix(in_*mix(.55,.8,shop),gl,gk)*(1.-.45*shade),win);
          // Street-level occlusion and cooler sky reflections above the roof line.
          if(st>=44.){
            float height=clamp(vP.y/max(vSc.y,.01),0.,1.);
            float sky=smoothstep(.12,.98,height)*(1.-uLit);
            diffuseColor.rgb*=.76+.16*smoothstep(0.,2.,vP.y)+.12*height;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.57,.7),sky*win*.28);
          }
          em+=(1.-shop)*lc*win*on*wash*cur*step(.02,uLit)*(.3+.55*tone)*(1.-shade*.5)*(.25+1.35*inr);
          if(st==7.){float p=5.+floor(vS.x*4.),l=bx(fract((fl+fy)/p),0.,.035,fwidth(vP.y)/p/fh);vec3 nc=vS.x<.5?vec3(.05,.8,1.):vS.x<.8?vec3(1.,.15,.55):vec3(.5,1.,.35);l*=step(.55,fract(vS.x*7.7));nc=mix(nc,vec3(.7,.85,1.),.55);em+=nc*l*uLit*1.6;}
        }
      }
    }
    ${cyl?"":`// A thin board that slopes is a roof of metal sheets: standing seams down the slope, laps, dirt that runs down
    if(st<.5&&vNn.y>.5&&abs(vAz.y)>.02&&vSc.y<.2&&min(vSc.x,vSc.z)>1.6){float fw=fwidth(vP.x),nq=clamp(1.-fw*6.,0.,1.),sx=vSc.x/max(1.,floor(vSc.x/.46+.5)),f=fract(vP.x/sx+.5),lp=fract(vP.z/1.9+.5*step(.5,fract(vP.x/sx*.5+.25)));vec2 e=vSc.xz*.5-abs(vP.xz);diffuseColor.rgb*=.8+.3*nn(vec2(vP.x*1.6,vP.z*.5)+vSc.xz*3.)+.12*nn(vP.xz*8.);diffuseColor.rgb*=1.+nq*(.3*(1.-smoothstep(.03,.05+fw,abs(f-.5)))-.3*(1.-smoothstep(.02,.05+fw,abs(f-.58)))-.18*(1.-smoothstep(.0,.03,lp)));diffuseColor.rgb*=1.-.25*(1.-smoothstep(.05,.09,min(e.x,e.y)));}
    // Flat roofs seen from above (in the game): sheets with seams, stains towards the edge, a parapet. Thin slabs are pavement and stay as they are
    if(uRoof>.5&&vNn.y>.5&&st!=5.&&st!=8.&&min(vSc.x,vSc.z)>2.&&(st>.5||vSc.y>.13)){float sd=fract(vSc.x*3.17+vSc.z*7.31+vS.x*5.);vec2 e=vSc.xz*.5-abs(vP.xz);float m=min(e.x,e.y),ed=1.-smoothstep(.13,.17,m);vec3 rf=sd<.4?vec3(.2,.205,.21):sd<.7?vec3(.31,.3,.28):sd<.9?vec3(.25,.265,.27):vec3(.4,.41,.41);vec2 q=vSc.x>vSc.z?vP.zx:vP.xz;float fw=fwidth(q.x);rf*=.72+.42*nn(vP.xz*.9+sd*40.)+.16*nn(vP.xz*7.);rf*=1.-.22*(1.-smoothstep(.02,.035+fw,abs(fract(q.x/1.2)-.5)*1.2))*clamp(1.-fw*9.,0.,1.);rf*=1.-.3*smoothstep(.75,.17,m)*nn(vP.xz*2.3+sd*9.);diffuseColor.rgb=mix(rf,diffuseColor.rgb*(st>.5?1.:.86),ed);}
    `}if(vNn.y>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.68,.75),uSnow*.92);`)
  .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.1,win);")
  .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.6,win);")
  .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em*(1.-vDk);");
}; return m; };
const wallMat = wallMaterial(false), cylMat = wallMaterial(true);
const unitBox = () => new THREE.BoxGeometry(1,1,1).translate(0,.5,0), unitCyl = () => new THREE.CylinderGeometry(.5,.5,1,24,1).translate(0,.5,0);
const unitPrism = () => { const s = new THREE.Shape([[-.5,0],[.5,0],[0,1]].map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(PI/2); };
const unitHip = () => { const g = new THREE.BufferGeometry(), a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],e=[-.22,1,0],f=[.22,1,0]; g.setAttribute("position",new THREE.Float32BufferAttribute([d,c,f,d,f,e,b,a,e,b,e,f,a,d,e,c,b,f].flat(),3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(new Float32Array(36),2)); g.computeVertexNormals(); return g; };
const roofMat = new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide}); roofMat.onBeforeCompile = s => { s.uniforms.uSnow = U.uSnow; s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vP,vO,vG;").replace("#include <begin_vertex>","#include <begin_vertex>\nvO=position;vG=normal;vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));");
  s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>\nvarying vec3 vP,vO,vG;uniform float uSnow;${NOISE}`).replace("#include <color_fragment>","#include <color_fragment>\nif(abs(vG.y)<.03&&abs(vG.x)>.9&&vO.y>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.46,.4),.8)*(.7+.4*nn(vP.zy*2.));else{diffuseColor.rgb*=1.-.35*smoothstep(.93,.97,vO.y);diffuseColor.rgb*=.78+.45*nn(vec2(vP.x*.8,vP.z*3.))*nn(vP.xz*.35+9.)*1.6;}\nfloat fw=clamp(1.-fwidth(vP.x)*6.,0.,1.);float th=step(2.,diffuseColor.r/max(diffuseColor.b,.001))*step(diffuseColor.r/max(diffuseColor.g,.001),1.7);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.72);diffuseColor.rgb*=.85+.3*nn(vP.xz*1.5)-(1.-th)*fw*(.2*step(.72,fract(vP.x*4.))+.12*step(.8,fract(vP.y*6.)))+th*fw*.35*(nn(vec2(vP.x*22.,vP.y*2.5))-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.68,.75),uSnow*.9);"); };
const paint = (g,h,shade=0) => { const c = Array.isArray(h)?h:lin(h), p = g.attributes.position, n = p.count, a = new Float32Array(n*3); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y; for(let i=0;i<n;i++){ const k = shade?lerp(1-shade,1,smooth(0,1,(p.getY(i)-y0)/(y1-y0||1))):1; a.set(c.map(v => v*k),i*3); } g.setAttribute("color",new THREE.BufferAttribute(a,3)); g.deleteAttribute("uv"); return g.index?g.toNonIndexed():g; };
// Trees: trunks plus cards with a painted leaf texture; normals point outwards from the crown so light wraps around it
const leafTex = (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 2048; const g = c.getContext("2d"); let k = 0; const R = () => hash(k++,777), tone = v => { const q = Math.round(v); return `rgb(${q},${q},${q})`; };
  const leaf = (x,y,a,l,w,v) => { g.save(); g.translate(x,y); g.rotate(a); g.fillStyle = tone(v); g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(l*.5,-w,l,0); g.quadraticCurveTo(l*.5,w,0,0); g.fill(); g.restore(); };
  for(let i=0;i<620;i++){ const r = Math.sqrt(R())*214*(.72+.28*sin(R()*40)), t = R()*2*PI; leaf(256+r*cos(t),256+r*sin(t),R()*2*PI,26+R()*16,8+R()*5,110+120*(i/620)+R()*25); }
  g.strokeStyle = tone(120); g.lineWidth = 5; g.beginPath(); g.moveTo(520,256); g.lineTo(1008,256); g.stroke(); for(let i=0;i<34;i++){ const x = 530+i*14, L = 205*(1-i/36)**.8+14; for(const q of [-1,1]) for(let j=0;j<L/7;j++){ const u = j*7; leaf(x+u*.45,256+q*u*.9,q*(.5+R()*.7),26+R()*10,3.4,105+110*R()+(j*7/L)*35); } }
  g.strokeStyle = tone(175); g.lineWidth = 5; g.beginPath(); g.moveTo(8,768); g.lineTo(500,768); g.stroke(); for(let i=0;i<58;i++){ const x = 14+i*8.3, L = 128*sin(PI*min(1,(i+5)/62))**.6; for(const q of [-1,1]) leaf(x,768,q*(.95-i*.009),L,5.5,135+95*R()); }
  for(let i=0;i<900;i++){ const r = Math.sqrt(R())*200, t = R()*2*PI; leaf(768+r*cos(t),768+r*sin(t)*.62,R()*2*PI,30+R()*14,2.6,95+130*(i/900)+R()*25); }
  // Bare crowns: one trunk that keeps forking into thinner twigs
  g.lineCap = "round"; const fork = (x,y,a,l,w,n) => { const X = x+sin(a)*l, Y = y-cos(a)*l, b = a+(R()-.5)*.24; g.strokeStyle = tone(105+R()*50+n*3); g.lineWidth = w; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+sin(b)*l*.5,y-cos(b)*l*.5,X,Y); g.stroke(); if(n<=0) return; const m = n>3?3:2; for(let i=0;i<m;i++) fork(X,Y,a*.86+(i-(m-1)/2)*(.62+R()*.3)+(R()-.5)*.3,l*(.7+R()*.18),max(2.2,w*.62),n-1); };
  for(const x of [256,768]){ g.save(); g.beginPath(); g.rect(x-254,1026,508,508); g.clip(); fork(x,1530,(R()-.5)*.1,118,13,5); g.restore(); }
  // Plain white for trunks, on a strip that no leaf card shows and wide enough for the small mipmaps
  g.fillStyle = "#fff"; g.fillRect(0,1700,1024,348); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 4; return t; })();
const treeMat = new THREE.MeshStandardMaterial({map:leafTex,alphaTest:.36,vertexColors:true,roughness:.9,envMapIntensity:.75,side:THREE.DoubleSide}); treeMat.onBeforeCompile = s => { s.uniforms.uSnow = U.uSnow; s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind; s.vertexShader = s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vP;uniform float uTime,uWind;").replace("#include <color_vertex>","#include <color_vertex>\nif(uv.y<.1)vColor.rgb=color;").replace("#include <begin_vertex>","#include <begin_vertex>\nvP=(instanceMatrix*vec4(position,1.)).xyz;{float sw=max(position.y-.8,0.)*.018;transformed.x+=sin(uTime*(1.7+uWind*3.)+vP.x*.4+vP.z*.3)*sw*(1.+uWind*7.)+uWind*sw*9.;transformed.z+=cos(uTime*1.3+vP.z*.5)*sw;}");
  s.fragmentShader = s.fragmentShader.replace("#include <common>",`#include <common>\nvarying vec3 vP;uniform float uSnow;${NOISE}`).replace("#include <map_fragment>","#include <map_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb/max(diffuseColor.a,.05),vec3(2.2));diffuseColor.a*=1.+max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*1024.))*(vMapUv.y<.5?.2:.55);").replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=1.25+.9*nn(vP.xz*.35+vP.y*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.65,.73),uSnow*.7*smoothstep(-.1,.55,vNormal.y));").replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);"); };
// Trunks keep the colour they are given here: the instance colour of a tree is that of its leaves
const treeGeo = (trunks,cards,cy,bark="#64574a") => { const P=[],N=[],T=[],C=[],B=lin(bark); for(const [h,r0,r1,x0=0,y0=0,lx=0] of trunks){ const g = new THREE.CylinderGeometry(r1,r0,h,5,1,true).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for(let i=0;i<p.count;i++){ const y = p.getY(i)+h/2; P.push(p.getX(i)+x0+lx*y/h,y+y0,p.getZ(i)); N.push(n.getX(i),n.getY(i),n.getZ(i)); T.push(.5,.06); C.push(...B.map(v => v*(.85+.3*hash(i/6|0,620)))); } }
  const e = new THREE.Euler(), v = new THREE.Vector3(), Q = [[0,.5],[.5,.5],[0,0],[.5,0],[0,-.5],[.5,-.5]]; for(const [x,y,z,w,h,rx,ry,rz,q,pv=0] of cards){ e.set(rx,ry,rz,"YXZ"); const c = [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,-.5],[.5,.5],[-.5,.5]]; for(const [a,b] of c){ v.set((a+pv)*w,b*h,0).applyEuler(e); const X=v.x+x,Y=v.y+y,Z=v.z+z; P.push(X,Y,Z); const l = hypot(X,(Y-cy)*.9+.25,Z)||1; N.push(X/l,((Y-cy)*.9+.25)/l,Z/l); T.push(Q[q][0]+(a+.5)*.5,.5+.5*(Q[q][1]+(b+.5)*.5)); const sh = clamp(.42+.5*l+.22*(Y-cy),.42,1.12); C.push(sh,sh,sh); } }
  const g = new THREE.BufferGeometry(), A = (n,a,s) => g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); A("position",P,3);A("normal",N,3);A("uv",T,2);A("color",C,3); return g; };
const crown = (n,cx,cy,cz,rx,ry,size,q,k) => Array.from({length:n},(_,i) => { const y = 1-2*(i+.5)/n, r = Math.sqrt(1-y*y), a = i*2.4+k, u = .62; return [cx+rx*u*r*cos(a),cy+ry*u*y,cz+rx*u*r*sin(a),size,size*(.86+.2*hash(i,k)),(hash(i,k+1)-.5)*1.5,PI/2-a+(hash(i,k+2)-.5)*1.2,hash(i,k+3)*6,q]; });
const TREE = {
  leaf:() => treeGeo([[1.2,.1,.06]],[...crown(11,0,1.62,0,.78,.74,1.1,0,3),...crown(5,.1,1.7,0,.3,.3,1.25,0,9)],1.55),
  wild:() => treeGeo([[1.1,.11,.06]],[...crown(8,0,1.65,0,.86,.86,1.4,0,5),[0,1.7,0,1.7,1.7,0,.4,0,0],[0,1.7,0,1.7,1.7,0,1.97,0,0]],1.6),
  bare:() => treeGeo([[1.1,.095,.05]],[0,1,2,3].map(i => [0,1.62,0,2.1,2.25,0,i*PI/4+.2,0,4+i%2]),1.5),
  fir:() => treeGeo([[2.6,.09,.02]],[0,1,2,3].flatMap(l => Array.from({length:6},(_,i) => { const L = [1.0,.82,.6,.36][l], a = i*PI/3+l*.5; return [0,.75+l*.55,0,L,L*.92,-.95,a,-.42,1,.5]; })).concat([[0,2.75,0,.5,.34,0,0,PI/2,1],[0,2.75,0,.5,.34,0,PI/2,PI/2,1]]),1.5),
  palm:() => treeGeo([[3.6,.1,.065,0,0,.25]],Array.from({length:13},(_,i) => [.25,3.62,0,1.75,.72,-.75,i*.483,i%3===0?.35:i%3===1?-.12:-.62,2,.5]),3.3,"#6c6052"),
  pine:() => treeGeo([[1.9,.1,.05,0,0,.18]],[[0,1.3,.1,1.5,1.1,-1.35,.3,0,3],[.3,1.72,-.1,1.6,1.15,-1.4,1.6,0,3],[-.15,2.08,.1,1.35,1,-1.38,2.7,0,3],[.15,2.38,0,.95,.8,-1.4,.9,0,3],[0,1.4,0,1.3,.6,0,.5,0,3],[.15,1.85,0,1.3,.6,0,1.9,0,3],[.1,2.2,0,1,.5,0,1,0,3]],1.6),
  cactus:() => treeGeo([[1.5,.13,.1],[.45,.07,.07,.3,.75],[.32,.07,.07,-.27,.55],[.3,.05,.06,.14,.78,.16],[.3,.05,.06,-.1,.58,-.17]],[[.5,.12,.3,.9,.5,-.2,.6,0,3],[-.4,.1,-.3,.8,.45,-.2,2,0,3]],.8,"#5d7747")
};
const blob = (r,d,x,y,z,sq=1,k=0) => { const g = new THREE.IcosahedronGeometry(r,max(1,d)), p = g.attributes.position, nn = g.attributes.normal; for(let i=0;i<p.count;i++){ const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),q = .84+.34*vnoise(X*2.6/r+9+k,Z*2.6/r+Y*2.1/r+4); nn.setXYZ(i,X/r,Y/r*.8+.25,Z/r); p.setXYZ(i,X*q,Y*q*sq,Z*q); } return paint(g.translate(x,y,z),"#ffffff",.5); };
const GREEN = ["#5a763c","#677f42","#4c6a39","#6f7f45","#537244"].map(lin), FIR = ["#4a7050","#547a54","#42664a"].map(lin), BARK = ["#8c8072","#827566","#918577","#7a6f62","#978b7c"].map(lin), AUTUMN = ["#b98544","#c79a4c","#ad6236","#949050","#cfae52"].map(lin), SAKURA = ["#e6b3bf","#eec5cd","#d9a0b0"].map(lin);
let LEAF = GREEN;                                           // replaced by season when a town is built
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32,32,0,32,32,32); for(let i=0;i<=10;i++){ const v = Math.round(255*(1-i/10)**2.6); r.addColorStop(i/10,`rgb(${v},${v},${v})`); } g.fillStyle = r; g.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
const poolMat = new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
const bulbMat = new THREE.PointsMaterial({map:glowTex,color:0xffc98a,size:1.5,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
const quad = () => new THREE.PlaneGeometry(1,1).rotateX(-PI/2);
const propMat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65});
const STONE = lin("#8d9091"), PAVE = lin("#a5a299"), GRASS = lin("#7b9650"), CAR = ["#e8e8e4","#20262b","#a9b0b4","#8d2f2a","#2f4d77","#dcdedd","#5b6e62","#b9bcbf"].map(lin);
