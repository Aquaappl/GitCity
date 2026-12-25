// ───────── The land ─────────
// Heights are kept on a grid of points two units apart; everything asks the same grid, the picture as well as the rules. S.land holds what the player has changed, in centimetres
const STEP = 2, HALF = 256, N1 = HALF*2/STEP+1;
const MAPS = {
  river:{clim:[-1,25],way:[-1,.12],lines:s => [{w:9+hash(s,1)*4,p:meander(s,[-300,90],[300,40],38)}]},
  meet:{clim:[1,27],way:[1,-.45],lines:s => [{w:10,p:meander(s,[-300,-40],[300,70],30)},{w:6.5,p:meander(s+7,[60,-300],[95,48],26)}]},
  coast:{clim:[6,26],way:[-1,-.35],sea:s => (x,z) => z-(92+34*sin(x/88+hash(s,3)*6)+26*vnoise(x/46+s%91,3)-34*exp2((x-40*hash(s,4)-20)/42))},
  own:{own:1,clim:[4,25],way:[-1,0]},
  hills:{clim:[-5,22],way:[-1,.3],lines:s => [{w:6,p:meander(s,[-300,-10],[300,-60],44)}],hill:1}
};
const exp2 = v => Math.exp(-v*v);
// A river between two points that swings to both sides
function meander(s,a,b,k){ const o = [], dx = b[0]-a[0], dz = b[1]-a[1], l = hypot(dx,dz); for(let i=0;i<=60;i++){ const t = i/60, q = k*(sin(t*9+hash(s,11)*6)*.6+sin(t*17+hash(s,12)*6)*.25+(vnoise(t*7+s%53,5)-.5)*.9)*smooth(0,.12,t)*smooth(1,.88,t); o.push([a[0]+dx*t-dz/l*q,a[1]+dz*t+dx/l*q]); } return o; }

// How far a place lies inside the water (negative on land), and the height of the untouched ground
function mapFns(type,seed){
  if(MAPS[type].own) return ownFns();
  const m = MAPS[type], lines = m.lines?m.lines(seed):[], sea = m.sea?.(seed);
  const wet = (x,z) => { let d = -99; for(const l of lines) d = max(d,l.w*(.85+.3*vnoise(x/60+3,z/60))-lineD(x,z,l.p)); return sea?max(d,sea(x,z)):d; };
  const high = (x,z) => { const r = hypot(x,z), w = wet(x,z), far = smooth(SIZE+10,SIZE+260,r)*46*(.25+.75*(vnoise(x/110+5+seed%50,z/110)*.7+vnoise(x/42,z/42+8)*.3)**1.3);
    let h = far+.5*vnoise(x/34+seed%71,z/34)*smooth(-8,-30,w); if(m.hill) h += 17*smooth(.5,.86,vnoise(x/92+seed%37,z/92+4))*smooth(-10,-44,w)+3.2*vnoise(x/48+9,z/48+seed%29)*smooth(-8,-26,w);
    return w>-7?lerp(h*smooth(-1,-7,w),-7,smooth(-1.4,6,w)):h; };
  return {wet,high};
}
// The land of a town taken over from GitCity: S.own holds its heights every four units, in centimetres. Beyond it the shore goes on and hills rise
function ownFns(){ const n = HALF*2/4+1, at = (i,j) => S.own[clamp(j,0,n-1)*n+clamp(i,0,n-1)]/100, inner = (x,z) => { const u = clamp((x+HALF)/4,0,n-1.001), v = clamp((z+HALF)/4,0,n-1.001), i = floor(u), j = floor(v), a = u-i, b = v-j; return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b); }; const high = (x,z) => { const h = inner(x,z), r = max(abs(x),abs(z)); return r<=HALF||h<-.5?h:h+smooth(HALF,HALF+260,r)*34*(vnoise(x/110+5,z/110)*.7+vnoise(x/42,z/42+8)*.3); }; return {high,wet:(x,z) => { if(inner(x,z)<-.5) return 3; let d = -20; for(const r of [4,9]) for(let k=0;k<8;k++) if(d<-r&&inner(x+cos(k*PI/4)*r,z+sin(k*PI/4)*r)<-.5) d = -r; return d; }}; }
let landOf = "", landNow = null;            // the last map worked out: undo and loading need it again
function makeLand(){
  const key = S.map+S.seed+(MAPS[S.map].own?":"+S.own.reduce((a,v) => (a*31+v)|0,7):""); if(landOf===key){ Object.assign(D,landNow); return; }
  const {wet,high} = mapFns(S.map,S.seed), h = new Float32Array(N1*N1); for(let j=0;j<N1;j++) for(let i=0;i<N1;i++) h[j*N1+i] = high(i*STEP-HALF,j*STEP-HALF);
  landOf = key; landNow = {base:h,high,wetFar:wet}; Object.assign(D,landNow);
}
const grid = (i,j) => { const k = clamp(j,0,N1-1)*N1+clamp(i,0,N1-1); return D.base[k]+(S.land?S.land[k]/100:0); };
// Height of the ground before roads and lots level it
function height(x,z){ if(abs(x)>=HALF-1||abs(z)>=HALF-1) return D.high(x,z); const u = (x+HALF)/STEP, v = (z+HALF)/STEP, i = floor(u), j = floor(v), a = u-i, b = v-j; return lerp(lerp(grid(i,j),grid(i+1,j),a),lerp(grid(i,j+1),grid(i+1,j+1),a),b); }
const isWet = (x,z) => height(x,z)<-.55, inside = (x,z,m=0) => abs(x)<=SIZE-m&&abs(z)<=SIZE-m&&(!PERMIT.of||PERMIT.of(x,z));
// PERMIT.of(x,z): whether the town may build here at all, see more/progress.js
const PERMIT = {};

// The road that is there from the start leads in from the edge of the land and stops where there is room for a town
function firstRoad(){
  const [wx,wz] = MAPS[S.map].way, x0 = wx*(SIZE+90), z0 = wz*(SIZE+90); let best = null;
  for(let k=0;k<40;k++){ const a = hash(S.seed*3+k,21)*70*wx, z1 = z0*.35+(hash(S.seed*3+k,22)-.5)*150, x1 = a+wx*18; let bad = 0; for(let t=0;t<=1;t+=.02){ const x = lerp(x0,x1,t), z = lerp(z0,z1,t); if(height(x,z)<0) bad += 4; bad += abs(height(x,z)-height(x+2,z)); }
    let room = 0; for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++){ const h = height(x1+i*8,z1+j*8); if(h>-.1&&h<2) room++; } const near = D.wetFar(x1,z1), v = room-bad*3-abs(near+34)*1.2; if(!best||v>best.v) best = {v,x1,z1}; }
  const {x1,z1} = best, ex = wx*(SIZE-2), ez = lerp(z0,z1,(ex-x0)/(x1-x0)), A = addNode(x0,z0,max(.1,height(x0,z0))), B = addNode(ex,ez,max(.1,height(ex,ez))), M = addNode(x1,z1,max(.1,height(x1,z1)));
  A.ext = true; B.lock = true; for(const [a,b] of [[A,B],[B,M]]){ const e = {id:newId(),a:a.id,b:b.id,c:null,k:"avenue",h:null}; e.h = profile(bez([a.x,a.z],null,[b.x,b.z]),a.y,b.y,"avenue").h; if(a===A) e.lock = true; S.edges.set(e.id,e); shape(e); fellRoad(e); }
  S.start = [x1,z1];
}
