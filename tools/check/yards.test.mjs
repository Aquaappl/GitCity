// The land behind the houses: never on a road, in water, under another house or in somebody else's garden, and no matter for the rules
import test from "node:test"; import assert from "node:assert/strict"; import {rules} from "./play.mjs"; const G = await rules(), run = n => G(`for(let i=0;i<${n};i++) tick()`), DAY = G("DAY"), J = c => JSON.parse(G(`JSON.stringify(${c})`));
G(`globalThis.base = (map,seed) => { newTown({map,seed}); S.money = 9e8; S.grace = 1e9; S.opts.calm = true; lay_("avenue",[-32,20],[30,10],[90,8]); quarter(-20,16,3,76,30); const [a,b] = [[-20,-22],[70,-22]]; lay_("street",a,b); for(const [use,l] of [["low",[[-20,-3],[10,-3],[40,-3],[70,-3]]],["flats",[[-20,-41],[10,-41],[40,-41]]],["shops",[[-14,10],[20,24]]],["works",[[60,24],[80,0]]]]) for(const p of l) zone_(use,p); };
  globalThis.plan_ = (l,Y) => { const c = cos(l.rot), s = sin(l.rot), P = (u,v) => [l.x+c*u+s*v,l.z-s*u+c*v], a = -l.d/2; return [P(-l.w/2,a),P(l.w/2,a),P(l.w/2+Y.r,a-Y.b),P(-l.w/2-Y.l,a-Y.a)]; };
  globalThis.yards_ = () => [...S.lots.values()].map(l => [l,yardOf(l)]).filter(q => q[1]).map(([l,Y]) => ({l,Y,p:plan_(l,Y)}));
  // Points in a garden, a little inside its edges
  globalThis.dots_ = p => { const o = []; for(let i=1;i<10;i++) for(let j=1;j<8;j++){ const a = i/10, b = j/8, x = k => lerp(lerp(p[0][k],p[1][k],a),lerp(p[3][k],p[2][k],a),b); o.push([x(0),x(1)]); } return o; }`);
for(const [name, more] of [["a grid", ""], ["a bow", `{ const P = []; for(let i=0;i<=8;i++) P.push([-20+sin(i/8*PI)*-34,-22-i*7]); lay_("street",...P); for(const p of P) zone_("low",p); }`]]) test(`gardens keep to free land: ${name}`, () => {
  G(`base("river",1);${more}`); run(DAY * 7); const n = G("yards_().length"); assert.ok(G("yards_().every(({Y}) => Y.a===Y.b&&!Y.l&&!Y.r)")); assert.ok(n > 8, "gardens " + n);
  assert.deepEqual(J(`(() => { const Y = yards_(), bad = []; for(const {l,p} of Y) for(const [x,z] of dots_(p)){ if(isWet(x,z)) bad.push("wet"); for(const id of D.roads.near(x,z,6)){ const e = edge(id); if(nearest(e,x,z).d<e.hw+ROADS[e.k].side) bad.push("road "+l.id); } for(const id of D.lots.near(x,z,.2)) if(id!==l.id&&toLot(lot(id),x,z)<.01) bad.push("house "+l.id+" "+id); for(const q of Y) if(q.l!==l&&within(x,z,q.p)&&!q.p.some((a,i) => { const b = q.p[(i+1)%4], L = hypot(b[0]-a[0],b[1]-a[1]); return abs((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/L<.35; })) bad.push("garden "+l.id+" "+q.l.id); } return bad.slice(0,6); })()`), []);
});
test("a road, a house or a square put there takes the land, and nothing of it is in the save", () => {
  G('base("river",1)'); run(DAY * 7); const id = G("yards_().filter(q => q.Y.a>4&&USES[q.l.use].of==='home').sort((a,b) => b.Y.a-a.Y.a)[0].l.id"), was = G(`yardOf(lot(${id})).a`); assert.equal(G("(a => { yards_(); return a===packed(); })(packed())"), true);
  G(`{ const l = lot(${id}), c = cos(l.rot), s = sin(l.rot), at = (u,v) => [l.x+c*u+s*v,l.z-s*u+c*v], v = -l.d/2-2.5; const r = layArea("plaza",[at(-1.5,v),at(1.5,v),at(1.5,v-1.5),at(-1.5,v-1.5)]); if(!r.ok) throw Error(r.err); }`); assert.ok(G(`(yardOf(lot(${id}))?.a||0)`) < min_(was, 2.7));
});
const min_ = Math.min;
