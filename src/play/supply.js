// ───────── Power, water and sewage ─────────
// Pipes and cables lie under the roads: whatever is joined by roads for cars shares what there is. If it is not enough, the buildings farthest from a source go without. A unit is what one resident needs
// GEAR: what a building of the catalogue does. cap: units, run: cents a month for a unit used, air and noise: see environ.js, by: needs the river beside it
const GEAR = {
  "electricity substation":{does:"power",cap:1100,run:85,price:5200,bought:1}, "Gas power station":{does:"power",cap:1500,run:34,price:15500,air:70,noise:30}, "Wind turbine":{does:"power",cap:110,run:3,price:2700,wind:1,noise:16}, "Solar Farm":{does:"power",cap:260,run:4,price:5400,sun:1}, "Battery hall":{does:"power",cap:0,store:2600,run:0,price:4600},
  "Water works":{does:"water",cap:1600,run:16,price:9800,by:1}, "Well house":{does:"water",cap:260,run:24,price:2300}, "Sewage works":{does:"sewage",cap:1700,run:14,price:11500,air:18}, "Small treatment plant":{does:"sewage",cap:300,run:20,price:3300,air:8}
};
const GRID = ["power","water","sewage"], BOUGHT = {power:{cap:400,run:80},water:{cap:400,run:45},sewage:{cap:400,run:26}};   // what the region sells through the first road
const gear = l => l?.b&&GEAR[l.b.k], runs = l => up(l)&&!l.b.off&&l.e;
// A works switched off costs nothing and gives nothing
const setOff = (id,on_) => { const l = lot(id); if(!l?.b||!USES[l.use].hand) return no("gone"); on_?l.b.off = true:delete l.b.off; hourly(); return {ok:true}; };
MINE_B.push("off");
const DAYTIME = [.55,.5,.48,.48,.5,.6,.8,.95,1,1.05,1.05,1.1,1.1,1.05,1.05,1.05,1.1,1.2,1.35,1.4,1.35,1.2,.95,.7], hourNow = () => floor(S.tick%DAY/HOUR);
const needOf = (l,k) => { if(!up(l)||l.of) return 0; const w = min(l.b.n,jobs(l)); return (k==="power"?(l.b.r+w*1.6+(USES[l.use].hand&&l.use!=="old"?3:0))*DAYTIME[hourNow()]:l.b.r+w*.5)*gain("need",k,l); };
const sunNow = () => { const h = S.tick%DAY/HOUR; return max(0,sin((h-5.5)/13*PI))*(1-.65*weatherAt(S.tick).cover); }, windNow = () => .45+.75*vnoise(S.tick/HOUR/9+S.seed%50,7);
// How much a source gives right now
const givesOf = (l,g) => g.sun?g.cap*sunNow():g.wind?g.cap*windNow():g.cap*gain("yield",l,g);
// STORES[kind]: where the stock of a kind is kept, {get(),set(v)}. SELLS_[kind]: cents a unit when what is left may be sold, or 0. LOSS(l,far): share that is lost on the way to a plot
const STORES = {power:{get:() => S.bat||0,set:v => { S.bat = v; }}}, SELLS_ = {now:() => 0}; let LOSS = null, CUT = null;
const shoreOf = (x,z) => { let d = 99; for(let i=0;i<16;i++) for(let r=0;r<34;r+=2){ const a = i*PI/8; if(isWet(x+cos(a)*r,z+sin(a)*r)){ d = min(d,r); break; } } return d; };
// Which roads hang together, and how far each junction is from the sources of a kind
function islands(){ const m = new Map(); let n = 0; for(const s of S.nodes.keys()){ if(m.has(s)) continue; n++; const q = [s]; m.set(s,n); while(q.length) for(const id of arms(q.pop())){ const e = edge(id); if(!ROADS[e.k].lanes) continue; for(const k of [e.a,e.b]) if(!m.has(k)){ m.set(k,n); q.push(k); } } } return m; }
function farFrom(list){ const O = new Map(), H = new Heap(), push = (n,c) => { if(c>=(O.get(n)??1e9)) return; O.set(n,c); H.push(c,n); }; for(const s of list) if(s.node) push(s.node,0); else{ const e = edge(s.l.e); push(e.a,s.l.s); push(e.b,e.len-s.l.s); } while(H.n){ const c = H.top(), n = H.pop(); if(c>O.get(n)) continue; for(const id of arms(n)){ const e = edge(id); if(ROADS[e.k].lanes) push(other(e,n),c+e.len); } } return O; }
// Once an hour. D.grid: {kind: {need,cap,used,bought,short: buildings without,out: Set of plots}}
function supply(look){                     // look: only to know, nothing that is saved moves
  const isle = D.isle ||= islands(), G = {}, free_ = new Map(); D.far ||= {}; for(const k of GRID){
    const src = [], ext = [...S.nodes.values()].filter(n => n.ext), g = G[k] = {need:0,cap:0,used:0,cost:0,bought:0,short:0,out:new Set(),src:0,bat:0}; for(const n of ext) src.push({node:n.id,isle:isle.get(n.id),cap:S.grace>S.tick&&!(k==="power"&&S.scene?.k==="dark")?1e6:BOUGHT[k].cap,run:BOUGHT[k].run,store:0,bought:1}); for(const l of S.lots.values()){ const q = gear(l); if(q?.does!==k||!runs(l)) continue; if(q.by&&(l.b.far??=shoreOf(l.x,l.z))>34) continue; src.push({l,isle:isle.get(edge(l.e).a),cap:givesOf(l,q),run:q.run,store:q.store||0,bought:q.bought}); g.src++; }
    const key = D.ver+","+src.map(s => s.node||s.l.id).join(); if(D.far[k]?.key!==key) D.far[k] = {key,O:farFrom(src)}; const O = D.far[k].O, users = new Map(); for(const l of S.lots.values()){ if(!up(l)) continue; let n = needOf(l,k); if(n<=0) continue; const e = l.e&&edge(l.e), i = e&&isle.get(e.a), d = e?min((O.get(e.a)??1e9)+l.s,(O.get(e.b)??1e9)+e.len-l.s):1e9; if(k==="power"&&LOSS&&d<1e9){ const v = n*LOSS(l,d); g.lost = (g.lost||0)+v; n += v; } g.need += n; const u = users.get(i||0)||[]; u.push([d,l,n]); users.set(i||0,u); }
    for(const [i,u] of users){ const own = i?src.filter(s => s.isle===i):[]; let cap = sum(own,s => s.cap), need = sum(u,x => x[2]); g.cap += cap; const store = sum(own,s => s.store); const box = STORES[k]; if(store&&box){ const have = clamp(box.get(),0,store); g.store = (g.store||0)+store; if(cap>need){ const c = min(cap-need,store/5,store-have); box.set(look?have:have+c); cap -= c; need = min(need,cap); } else { const c = min(need-cap,store/4,have); box.set(look?have:have-c); cap += c; } } u.sort((a,b) => a[0]-b[0]||a[1].id-b[1].id); let left = cap; for(const [d,l,n] of u){ if(d>=1e9||left<n*.999||CUT&&CUT(l,k)){ g.out.add(l.id); g.short++; if(d<1e9&&!(CUT&&CUT(l,k))) left = min(left,n*.5); } else { left -= n; g.used += n; } }
      // The cheap sources first; what is bought last
      let use = cap-left; for(const s of own.sort((a,b) => a.run-b.run)){ const q = min(s.cap,use); use -= q; (g.by ||= []).push([s.l?s.l.id:0,q]); g.cost += q*s.run; if(s.bought) g.bought += q; else if(i&&s.cap>q&&!s.store){ const p = SELLS_.now(k), v = p>s.run&&own.some(o => o.node)?min(s.cap-q,600-(g.sold||0)):0; if(v>0){ g.sold = (g.sold||0)+v; g.cost -= v*(p-s.run); } } } } }
  D.grid = G; if(look) return; for(const l of S.lots.values()) if(up(l)) for(const k of GRID){ const was = k in l.b.bad, is = G[k].out.has(l.id); if(was===is) continue; trouble(l,k,is); if(k==="power") touch("s",l.x,l.z,1); }
}
const dark = l => !!l.b?.bad?.power, shut = l => "power" in l.b.bad||"water" in l.b.bad||"flood" in l.b.bad;     // a shop without power or water does not open
// CUT(l,kind): a system can cut a plot off, as a storm does with the lines
