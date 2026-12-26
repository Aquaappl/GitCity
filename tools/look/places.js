// The same places of the game at the same hours, for a before and an after: not part of the page.
// tools/look/shoot.py drives it. By hand: town.play({map:"river",seed:1,mode:"free"}), paste this file into town.game.run(`...`), then lookTown("bridge") and lookSpot("homes","walk",17.5).
// The towns are built by orders from fixed seeds, so they are the same in every version as long as the rules stay the same.
globalThis.LOOK_TOWNS = {
  // A road and a railway below the river, a mouth at either side
  tunnel(){
    newTown({map:"river",seed:1,mode:"free"}); S.opts.calm = true; lay_("street",[-32,20],[0,-50],[60,-50]); let n = {x:0,z:-50}, h = 0; n = at_(0,-50); for(const [z,a,b] of [[30,0,-8.5],[100,-9,-9],[182,-9,0]]){ const r = must(buildRoad({a:n,b:{x:0,z},c:null,k:"street",lift:[a,b]}),"tunnel"); n = {n:r.nodes.at(-1)}; }
    lay_("street",[0,182],[60,182]); zone_("low",[30,-50],[30,182],[-16,-16]); n = null; for(const [z,a,b] of [[-20,0,0],[60,0,-9],[120,-9,-9],[186,-9,0],[196,0,0]]){ if(n===null){ n = {x:-60,z}; continue; } const r = buildRoad({a:n,b:{x:-60,z},c:null,k:"rail",lift:[a,b]}); if(!r.ok) break; n = {n:r.nodes.at(-1)}; }
    pass_(1);
  },
  // The task with one bridge: homes, shops, workshops
  bridge(){ newScene("bridge"); S.scene = null; S.opts.calm = true; pass_(1); },
  // Streets in curves down to the sea
  shore(){
    newTown({map:"coast",seed:2,mode:"free"}); S.opts.calm = true; const T = ROADS.boulevard?"boulevard":"avenue"; lay_("avenue",[-88,7],[-30,10]); lay_("street",[-30,10],[16,32,-4,8],[66,30,40,54]); lay_("street",[-30,10],[-12,-34,-34,-14],[34,-30,8,-56],[52,4,58,-14],[16,32,44,22]); lay_("street",[-12,-34],[-52,-46,-34,-32]); lay_("street",[52,4],[88,0,72,8]);
    zone_("low",[-26,-14],[-2,-44],[24,-38],[-34,-36],[54,-10],[72,6],[0,18]); zone_("rows",[36,22]); zone_("shops",[-60,8]); zone_("flats",[40,46]); pass_(1);
  },
  // A railway above the streets, the main station, a shopping street, factories
  line(){
    newTown({map:"river",seed:4,mode:"free"}); S.opts.calm = true; lay_("avenue",[-34,-32],[30,-36],[90,-36]); lay_("street",[-30,-70],[90,-70]); for(const x of [-30,0,30,60,90]) lay_("street",[x,x<30?-34:-36],[x,-70]); lay_("street",[30,-36],[30,10],[-30,12],[-30,-34]); lay_("street",[0,-70],[0,-104],[60,-104],[60,-70]);
    lookTrack([[-215,-87,0],[-60,-87,4.6],[-15,-87,4.6],[45,-87,4.6],[110,-87,4.6],[215,-87,1.4]]);
    zone_("low",[-30,-50],[30,-14],[0,11],[-30,-10],[30,-104]); zone_("shops",[-15,-70],[15,-70],[45,-70],[14,-35],[45,-36]); zone_("mixed",[0,-52],[30,-52]); zone_("office",[60,-52],[75,-36]); zone_("works",[-60,-34]); zone_("flats",[90,-52]); must(buildStation(20,-80,"Main station"),"station"); pass_(1);
  }
};
globalThis.lookTrack = P => { let n = null; for(const [x,z,h] of P){ if(!n){ n = at_(x,z,3,true); n.h = h; continue; } const r = buildRoad({a:n,b:{x,z},c:null,k:"rail",lift:[n.h,h]}); must(r,"track to "+x); n = {n:r.nodes.at(-1),h}; } };
// A road beside a place, and a view along it from the pavement
globalThis.lookAlong = (x,z,back=9,side=1,f=e => !isRail(e)) => { let b = null; for(const e of S.edges.values()){ if(e.lock||!f(e)||e.len<8||e.p.some((p,i) => buriedAt(p[0],p[1],e.y?.[i]??0))) continue; const n = nearest(e,x,z); if(!b||n.d<b.d) b = {d:n.d,e,s:n.s}; } const s = clamp(b.s,3,b.e.len-3), o = on(b.e,s), w = b.e.hw+ROADS[b.e.k].side*.6; return {x:o[0]-o[3]*w*side,z:o[1]+o[2]*w*side,ux:o[2],uz:o[3],y:o[4]??height(o[0],o[1])}; };
globalThis.lookMouths = k => { const L = []; for(const e of S.edges.values()){ if(e.k!==k) continue; let was = null; for(let s=0;s<=e.len;s+=.5){ const o = on(e,s), b = buriedAt(o[0],o[1],o[4]); if(was!==null&&b!==was) L.push({x:o[0],z:o[1],y:o[4],ux:o[2]*(b?1:-1),uz:o[3]*(b?1:-1)}); was = b; } } return L; };
// name: [town, () => {x,z,y, ux,uz: the way one looks}]
globalThis.SPOTS = {
  mouthN:["tunnel",() => { const m = lookMouths("street").sort((a,b) => a.z-b.z)[0]; return {...m,back:13}; }],
  mouthS:["tunnel",() => { const m = lookMouths("street").sort((a,b) => b.z-a.z)[0]; return {...m,back:13}; }],
  homes:["bridge",() => lookAlong(10,-40)],
  shops:["bridge",() => lookAlong(60,9)],
  works:["bridge",() => lookAlong(160,80)],
  curve:["shore",() => lookAlong(-4,-46)],
  sea:["shore",() => lookAlong(50,38,9,-1)],
  station:["line",() => lookAlong(-10,-70)],
  under:["line",() => lookAlong(0,-80)]
};
globalThis.lookTown = (k,was) => { was?begin(verify(was).d):LOOK_TOWNS[k](); globalThis.lookAt_ = k; setSpeed(0); S.opts.names = false; S.opts.sky = "clear"; S.opts.season = 1; inspect(null); flushView(true); return D.sum.pop; };
// how: "walk" eyes at 1.6 m, "floor" from a window of the first floor, "above" the block from the air. hour 0 to 24, sky as in S.opts.sky
globalThis.lookSpot = (k,how="walk",h=12.5,sky_="clear") => {
  const q = SPOTS[k][1](), b = q.back||9; S.opts.hour = h; S.opts.sky = sky_; SHOOT.lead = true; ctl.enabled = false; fly = null; const [B,H,A,T] = {walk:[b,.53,7,.62],floor:[b*1.25,1.75,8,.7],above:[b*3.4,21,6,0]}[how];
  camera.near = how==="above"?.5:.1; const x = q.x-q.ux*B, z = q.z-q.uz*B, g = how==="above"?q.y:max(height(x,z),q.back?q.y:-9); camera.position.set(x,g+H,z); ctl.target.set(q.x+q.ux*A,q.y+T,q.z+q.uz*A); camera.updateProjectionMatrix(); camera.lookAt(ctl.target); dirty = true; sky(true); return [x,z];
};
// What a picture costs. mem: an estimate from the sizes of buffers and textures, in MB; what the driver adds is not known
globalThis.lookCost = () => {
  const G = new Set(), X = new Set(); let b = 0, t = 0; const tex = q => { if(!q?.isTexture||X.has(q)) return; X.add(q); const i = q.image||{}, w = i.width||0, h = i.height||0; t += w*h*(i.depth||1)*(q.type===THREE.HalfFloatType?8:q.format===THREE.RedFormat?1:4)*(q.generateMipmaps?4/3:1); };
  scene.traverse(o => { if(o.geometry&&!G.has(o.geometry)){ G.add(o.geometry); for(const k in o.geometry.attributes) b += (o.geometry.attributes[k].array||o.geometry.attributes[k].data?.array).byteLength; b += o.geometry.index?.array.byteLength||0; } if(o.instanceMatrix) b += o.instanceMatrix.array.byteLength; for(const m of [o.material].flat()) if(m){ for(const k in m) tex(m[k]); for(const k in m.uniforms||{}) tex(m.uniforms[k].value); } });
  const s = sun.shadow.mapSize.x, px = renderer.domElement.width*renderer.domElement.height; return {calls:renderer.info.render.calls,tri:renderer.info.render.triangles,geo:rint(b/1e5)/10,tex:rint(t/1e5)/10,targets:rint((s*s*4+px*(8*5+4*5))/1e5)/10,size:[renderer.domElement.width,renderer.domElement.height],quality};
};
// Pictures in which things come to rest are worked out but not drawn: only the last one is. That is what makes many of them quick
globalThis.lookQuiet = n => { const r = post.render, m = renderer.render; post.render = () => {}; for(let i=0;i<n;i++) frame(.05); post.render = r; return n; };
globalThis.lookPicture = () => { frame(.001); return renderer.domElement.toDataURL("image/jpeg",.93); };
