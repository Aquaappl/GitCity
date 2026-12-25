// ───────── Where the chosen building could stand, shown on the ground ─────────
// Looked for a few milliseconds in a frame, again when the building, its size, the town or the view has changed
const PLS = {on:true,key:"",it:null,found:[],drawn:0,done:false,told:false};
const placesAt = () => { const t = ctl.target, o = orderNow(); return P.now==="place"&&o&&PLS.on&&!CT.free&&!CT.row?[o,t.x,t.z,[JSON.stringify([o.k,o.size,o.w,o.d]),D.ver,D.count,S.areas.size,rint(t.x/40),rint(t.z/40),CT.move].join()]:null; };
EYES.push(() => { if(!P?.now) return; const A = placesAt(); if(!A){ if(PLS.key){ PLS.key = ""; PLS.it = null; PLS.found = []; show("room",null); } return; }
  if(A[3]!==PLS.key){ Object.assign(PLS,{key:A[3],it:placesFor(A[0],A[1],A[2]),found:[],drawn:0,done:false}); }
  if(PLS.done) return; const t = performance.now(); let n = 0; while(performance.now()-t<4&&n++<400){ const r = PLS.it.next(); if(r.done){ PLS.done = true; break; } if(r.value&&PLS.found.length<90) PLS.found.push(r.value); } if(PLS.found.length!==PLS.drawn||PLS.done){ PLS.drawn = PLS.found.length; show("room",PLS.found.length?plates(PLS.found.map(l => [l,null])):null,"#5fd08a"); dirty = true; }
});
// A click where it cannot stand says where it can
const refusePlace = r => { if(!PLS.on||CT.free||CT.row||!["noplot","taken","onroad","wet","slope","edge","shore","nowater","nostreet"].includes(r.err)) return refuse(r); refuse(r); if(PLS.done||PLS.found.length) toast(why(r)+". "+say(PLS.found.length?"pl_here":"pl_none")); };
{ const opts = placeTool.options, go_ = placeTool.go; placeTool.options = function(){ const L = opts.call(this); if((CT.it||CT.move)&&!CT.free&&!CT.row) L.push(el("button",{textContent:say("pl_show"),"aria-pressed":PLS.on,on:() => { PLS.on = !PLS.on; PLS.key = PLS.on?"":"x"; bar(); }})); return L; }; placeTool.go = function(){ if(CT.plan&&!CT.plan.ok) return refusePlace(CT.plan); return go_.call(this); }; }
CLOSED.push(() => { Object.assign(PLS,{key:"",it:null,found:[]}); });
