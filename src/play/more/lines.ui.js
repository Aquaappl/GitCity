// ───────── Trams, depots and timetables on the page ─────────
// Tracks: a bed of concrete with two rails in each inner lane, led through every junction where tracks meet
const RAIL_G = .24, TRAM_W = 2.12, tramTurns = n => { const L = joint(n.id).list.filter(a => ROADS[edge(a.e).k].tram), o = []; for(const a of L) for(const b of L) if(a!==b){ const r = edge(a.e).b===n.id?a.e:-a.e, r2 = edge(b.e).a===n.id?b.e:-b.e; o.push(turnOf(r,0,r2,0)); } return o; };
PAVE.edge.push((P,e,line,L,len) => { const R = ROADS[e.k]; if(!R.tram) return; for(const q of [-1,1]){ const c = laneSide(e.k,0)*q; P.strip(line(c-.46,TOP+.014),line(c+.46,TOP+.014),18,0,0,L,len); for(const g of [-RAIL_G,RAIL_G]) P.strip(line(c+g-.024,TOP+.024),line(c+g+.024,TOP+.024),19,0,0,L,len); } });
PAVE.node.push((P,n,J) => { if(J.list.filter(a => ROADS[edge(a.e).k].tram).length<2) return; for(const t of tramTurns(n)){ const at = (o,up) => t.p.map((p,i) => { const a = t.p[max(0,i-1)], b = t.p[min(8,i+1)], d = hypot(b[0]-a[0],b[1]-a[1])||1; return [p[0]-(b[1]-a[1])/d*o,lerp(t.y0,t.y1,i/8)+up,p[1]+(b[0]-a[0])/d*o]; }); for(const g of [-RAIL_G,RAIL_G]) P.strip(at(g-.024,TOP+.024),at(g+.024,TOP+.024),19,0,0,t.L,t.len); } });
// Poles on both pavements, wires across and along
FURNISH.push((g,mine) => {
  const L = [], steel = lin("#4a5357"), wire_ = lin("#22282b"), bar_ = (a,b,w,c) => { const dx = b[0]-a[0], dz = b[2]-a[2], d = hypot(dx,dz)||.01; L.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,atan2(dx,dz),w,w,d,c,.3,0,(b[1]-a[1])/d]); }, along = (P_,up) => { for(let i=1;i<P_.length;i++) bar_([P_[i-1][0],P_[i-1][2]+up,P_[i-1][1]],[P_[i][0],P_[i][2]+up,P_[i][1]],.022,wire_); };
  for(const e of S.edges.values()){ const R = ROADS[e.k]; if(!R.tram) continue; const m = e.p[e.p.length>>1]; if(!mine(m[0],m[1])) continue; const a = backOf(e,e.a), b = e.len-backOf(e,e.b), n = b-a<3?0:max(1,rint((b-a)/12)), w = R.hw+.26; if(b<=a) continue; for(let i=0;i<=n;i++){ const s = !n?(a+b)/2:clamp(lerp(a,b,i/n),a+.8,max(a+.8,b-.8)), o = on(e,s), P_ = [-1,1].map(q => [o[0]-o[3]*w*q,o[4],o[1]+o[2]*w*q]); if(buriedAt(o[0],o[1],o[4])) continue; for(const p of P_){
      const post = (h,w,d,c) => L.push([p[0],p[1]+h,p[2],atan2(o[2],o[3]),w,d,w,c,.3,0,0]);
      post(KERB,.18,.1,lin("#817f77"));
      post(KERB+.1,.125,.32,steel);
      post(KERB+.42,.083,TRAM_W+.51-KERB-.42,steel);
      post(KERB+.39,.14,.044,lin("#889496"));
      post(TRAM_W+.38,.13,.08,lin("#b6aaa0"));
      post(TRAM_W+.5,.105,.04,wire_);
    }
    // Hang the contact wires from the span at both track centres.
    for(const q of [-1,1]){
      const c = laneSide(e.k,0)*q;
      L.push([o[0]-o[3]*c,o[4]+TRAM_W+.33,o[1]+o[2]*c,0,.032,.1,.032,wire_,.3,0,0]);
    }
    bar_([P_[0][0],P_[0][1]+TRAM_W+.42,P_[0][2]],[P_[1][0],P_[1][1]+TRAM_W+.42,P_[1][2]],.02,wire_); }
    const k = max(1,ceil((b-a)/3)); for(const q of [1,-1]) along(Array.from({length:k+1},(_,i) => { const o = on(e,lerp(a,b,i/k)), c = laneSide(e.k,0)*q; return [o[0]-o[3]*c,o[1]+o[2]*c,o[4]]; }),TRAM_W+.34); }
  for(const n of S.nodes.values()) if(mine(n.x,n.z)&&arms(n.id).filter(i => ROADS[edge(i).k].tram).length>1&&!joint(n.id).smooth) for(const t of tramTurns(n)) along(t.p.map((p,i) => [p[0],p[1],lerp(t.y0,t.y1,i/8)]),TRAM_W+.34);
  if(L.length){ const I = new Inst(g,unitBox(),wallMat,L.length,true,false); for(const p of L) I.put(...p); I.done(); }
});
// ── The tram: three parts with joints between them. The last one goes where the middle one was
function tramGeo(end){
  const q = new Hull(), b = .47, G = lin("#141c22"), z0 = -1.02, z1 = end?1.0:1.02, S_ = end?[[z0,b,b-.02,.16,1.3],[.62,b,b-.02,.16,1.3],[.9,b-.03,b-.08,.18,1.26],[1.06,b-.1,b-.2,.22,1.02]]:[[z0,b,b-.02,.16,1.3],[z1,b,b-.02,.16,1.3]]; q.loft(S_,"#e8e6df",1); q.loft(S_.map(([z,x,,y]) => [z,x+.006,x+.006,y+.02,.5]),"#fff",0,true);
  for(const s of [-1,1]){ q.quad([s*(b+.004),.58,z0+.06],[s*(b+.004),.58,end?.66:z1-.06],[s*(b-.006),1.08,end?.62:z1-.06],[s*(b-.006),1.08,z0+.06],G,2); for(let i=0;i<4;i++) q.quad([s*(b+.007),.58,z0+.34+i*.42],[s*(b+.007),.58,z0+.38+i*.42],[s*(b-.003),1.08,z0+.38+i*.42],[s*(b-.003),1.08,z0+.34+i*.42],lin("#d9d7cf"),1); q.box(s*(b-.002),.2,end?-.3:0,.024,.86,.56,"#27323a",2); q.box(s*(b+.004),.2,end?-.3:0,.02,.86,.02,"#c9c7bf"); q.box(s*(b-.03),.1,0,.05,.12,1.9,"#1b1d1f"); if(end) q.box(s*.3,.36,1.0,.12,.07,.06,"#f3f0e4",3); }
  if(end){ q.quad([-.36,.62,1.068],[.36,.62,1.068],[.29,1.12,.99],[-.29,1.12,.99],G,2); q.box(0,1.12,.93,.5,.09,.05,"#c98b1e",3); q.box(0,.2,1.05,.6,.1,.05,"#1c1e20"); q.box(0,1.3,-.35,.62,.1,.9,"#c3c6c6"); } else { q.box(0,1.3,-.55,.62,.1,.6,"#c3c6c6"); q.box(0,1.3,.55,.62,.1,.6,"#c3c6c6"); }
  for(const s of [-1,1]) if(!end) q.box(s*.0,.3,s*1.1,.78,.86,.16,"#1d2124"); return q.axle(-.42,.86,.15,.1).axle(.42,.86,.15,.1).done();
}
FLEET.tram0 = () => tramGeo(true); FLEET.tram1 = () => tramGeo(false);
const TRAIL = new Map(); CLOSED.push(() => TRAIL.clear());
MOVES_OF.tram = (c,o,y,lamps) => {
  const [x,z,dx,dz] = o, col = lin(S.lines.get(c.line)?.color||"#8a8f94"), G_ = 2.14; let T_ = TRAIL.get(c.id); if(!T_){ TRAIL.set(c.id,T_ = [[x-dx*3,z-dz*3,y],[x,z,y]]); if(TRAIL.size>200) for(const id of TRAIL.keys()) if(!S.cars.has(id)) TRAIL.delete(id); } const l = T_.at(-1), d = hypot(x-l[0],z-l[1]); if(d>6){ T_.length = 0; T_.push([x-dx*3,z-dz*3,y],[x,z,y]); } else if(d>.18){ T_.push([x,z,y]); if(T_.length>30) T_.shift(); }
  let left = G_, a = [x,z,y], b = null; for(let i=T_.length;i--;){ const q = T_[i], k = hypot(q[0]-a[0],q[1]-a[1]); if(k>=left){ b = [lerp(a[0],q[0],left/k),lerp(a[1],q[1],left/k),lerp(a[2],q[2],left/k)]; break; } left -= k; a = q; } if(!b) b = [x-dx*G_,z-dz*G_,y]; const r = atan2(dx,dz), rb = atan2(x-b[0],z-b[1]), F = [x+dx*G_,z+dz*G_];
  V.cars.tram1.put(x,y,z,r,1,1,1,col); V.cars.tram0.put(F[0],y,F[1],r,1,1,1,col); V.cars.tram0.put(b[0],b[2],b[1],rb+PI,1,1,1,col); const h = TRAM_W+.24-1.42; V.bits.put(x-dx*.2,y+1.4,z-dz*.2,r,.5,.05,.3,lin("#2b3033"),.3,0); V.bits.put(x-dx*.2,y+1.42,z-dz*.2,r,.03,h,.03,lin("#2b3033"),.3,0); V.bits.put(x-dx*.2,y+1.42+h,z-dz*.2,r,.7,.03,.05,lin("#2b3033"),.3,0);
};
// ── Choosing the road, drawing a line, the times

// What a line runs with: buses, and what else there is to run
const LINE_KINDS = [["bus",() => true],["tram",() => [...S.edges.values()].some(e => ROADS[e.k].tram)]];
const kindChosen = () => LN.of||(LN.tram?"tram":"bus"), chooseKind = k => { LN.tram = k==="tram"; LN.of = OWN_LINES[k]?k:null; if(LN.of) LN.mode = "line"; LN.stops = []; LN.id = 0; show("plan",null); linesDrawn = ""; drawLines(true); bar(); busTool.panel(); };
{ const o = busTool.options, h = busTool.hint, e = busTool.end; busTool.options = function(){ const l = o.call(this); if(LN.rail||LN.stops.length) return l; const K = LINE_KINDS.filter(q => q[1]()); if(K.length<2) return l; return [...K.map(([k]) => el("button",{textContent:say("lk_"+k),"aria-pressed":kindChosen()===k,on:() => chooseKind(k)})),...l]; }; busTool.hint = function(){ return LN.tram&&!LN.of&&LN.mode==="line"&&!LN.rail&&!LN.stops.length?"tr_hint":h.call(this); }; busTool.end = function(){ LN.of = null; LN.tram = false; e.call(this); }; }
const hourText = h => String(h%24).padStart(2,"0")+":00";
LINE_ROWS.push((l,step_) => { if(l.rail) return [];  const again = () => busTool.panel(), D_ = free()||l.of?null:DEPOT.of(l), a = firstOf(l), z = lastOf(l), set = o => { order(() => setTimes(l.id,o)); again(); }, row = (k,v,f) => el("div",{className:"line"},el("span",{textContent:say(k)}),step_(v,f,say(k))); return [row("ln_first",hourText(a),d => set({a:a+d})),row("ln_last",hourText(z),d => set({z:z+d})),row("ln_rush","+"+(l.rush||0),d => set({rush:(l.rush||0)+d})),free()||l.of?null:row_(say("ln_depot"),D_?nameLot(D_):say(l.tram?"ln_nodepot":"ln_outside"),D_||!l.tram?"":"bad")]; });
LINES_HEAD.push(() => free()||LN.rail||!S.lines.size?[]:[el("label",{className:"line"},el("span",{textContent:say("ln_fare")}),el("input",{type:"range",min:0,max:200,step:10,value:its("lines").fare,"aria-label":say("ln_fare"),oninput:e => { e.target.nextSibling.textContent = e.target.value+"%"; },onchange:e => { const v = +e.target.value; e.target.blur(); order(() => setFare(v)); busTool.panel(); drawHud(); }}),el("b",{textContent:its("lines").fare+"%"}))]);
INFO.push(l => { const T = DEPOTS[l.b.k]; if(!T) return []; const M = depots(), L = [...S.lines.values()].filter(q => M.get(q.id)===l.id); return [row_(say("ln_places"),`${nf(T.n-(D.depotLeft.get(l.id)??T.n))} / ${T.n}`),...L.map(q => row_(q.name,nf(q.n+(q.rush||0)))),el("p",{className:"dim",textContent:say(T.does==="tramdepot"?"ln_abouttram":"ln_aboutbus")})]; });
