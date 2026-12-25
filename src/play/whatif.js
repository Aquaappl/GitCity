// ───────── What if ─────────
// The same moment twice: once as it was, once with what the player changed. Both go on for the same time out of sight; the town on the page is not touched
// A town that runs beside the open one. d: packed. turn(ms): goes on for so long, answers the share that is done
function beside(d,days){
  const keep = [S,D]; let own; try{ unpack(d); own = [S,D]; }finally{ [S,D] = keep; landBack(); }
  const from = own[0].tick, to = from+days*DAY, day = []; return { get done(){ return own[0].tick>=to; }, turn(ms){
    const keep = [S,D], t0 = now_(); [S,D] = own; hushed = true; try{ while(S.tick<to&&now_()-t0<ms){ for(let i=0;i<24&&S.tick<to;i++) tick(); if(S.tick%HOUR<24&&to-S.tick<=DAY*3) day.push([S.cars.size,standing()]); } }finally{ own = [S,D]; [S,D] = keep; hushed = false; } return (own[0].tick-from)/(to-from); },
    sum(){ const keep = [S,D]; [S,D] = own; try{ return {...outcome(),cars:rint(sum(day,q => q[0])/max(day.length,1)),stuck:rint(sum(day,q => q[1])/max(day.length,1))}; }finally{ [S,D] = keep; } }, pack(){ const keep = [S,D]; [S,D] = own; try{ return pack(); }finally{ [S,D] = keep; } } }; }
// Whether the open town is still the one of the text. All of it counts, not a list of what can be changed: such a list forgets what is added to the game later. Only light, weather and labels do not
const sameTown = text => { const l = [JSON.parse(text),pack()].map(d => { const {hour,sky,names,...opts} = d.opts||{}; delete d.last; delete d.guide; return {...d,opts}; }), [a,b] = l; if(unlike(a,b).some(k => k!=="x")) return false;
  const x = a.x||{}, y = b.x||{}; return Object.keys({...x,...y}).every(k => JSON.stringify(x[k]||blank(k))===JSON.stringify(y[k]||blank(k))); };
let hushed = false;                       // what happens in a town that runs out of sight is not told on the page
const now_ = () => performance.now(), standing = () => { let n = 0; for(const c of S.cars.values()) if(c.w>60) n++; return n; };
// Undo and the land of the open town depend on the last map worked out
const landBack = () => { if(S) makeLand(); };
// What a town comes to: figures where more is not always better, see BETTER
function outcome(){ const m = S.books.at(-1), j = journeys(S.move.last), o = {pop:D.sum.pop,money:rint(S.money/100),net:rint((m?m.close-m.open:0)/100),mid:j?.mid||0,slow:j?.slow||0,noise:0,value:0}; let n = 0; environ(true); for(const l of S.lots.values()) if(up(l)&&isHome(l)&&l.b.r){ n += l.b.r; o.noise += noiseAt(l.x,l.z)*l.b.r; o.value += valueOf(l)*l.b.r; } if(n){ o.noise = rint(o.noise/n*1000)/10; o.value = rint(o.value/n*10)/10; } o.empty = D.sum.empty.home; o.trouble = 0; for(const l of S.lots.values()) if(up(l)&&["road","power","water","sewage","waste"].some(k => l.b.bad[k])) o.trouble++; for(const s of SYS) s.sum?.(o); return o; }
const BETTER = {pop:1,money:1,net:1,mid:-1,slow:-1,cars:0,stuck:-1,noise:-1,value:1,trouble:-1};
