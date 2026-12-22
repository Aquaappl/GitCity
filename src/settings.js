import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// ───────── Settings you can change ─────────
const DEFAULT_CITY = "auto";     // a key of CITY such as "harbor" or "tokyo"; "auto" picks a town that fits your pace
const DEFAULT_SEED = null;       // a number fixes how the town grows; null derives it from the user name
const RANKS = [0,.015,.05,.15,.35,.65,1];                  // share of the town that is built -> rank
const NEED = [0,150,300,600,1000,1700,2800,4500,7500,12000,20000]; // difficulty 1-10 -> commits needed to finish the town
const DAMAGE = [[7,.06],[14,.16],[30,.35],[60,.5],[120,.65]];       // days without commits -> share of the progress lost
const WEATHER = {cloudy:2, rain:3, storm:4};               // days since the last commit
const TRAIN = [[3,1,2],[7,2,4],[14,4,6]];                  // [streak in days, number of trains, cars per train]
const REPLAY_SECONDS = 14;

// ───────── Helpers ─────────
const $ = id => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const {PI, sin, cos, hypot, floor, abs, min, max, atan2} = Math;
const clamp = (v,a,b) => max(a,min(b,v)), lerp = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,v) => { const t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
const hash = (n,k=0) => { let x = Math.imul(n+1,374761393)^Math.imul(k+7,668265263); x = Math.imul(x^(x>>>13),1274126177); return ((x^(x>>>16))>>>0)/4294967296; };
const vnoise = (x,z) => { const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j),h=(a,b)=>hash(a*157+b*7919,3); return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v); };
let SEED = 1;                                              // random seed of the current town
const rnd = (n,k=0) => hash(n+Math.imul(SEED,7919),k);
const sn = (x,z) => vnoise(x+(SEED%977)*3.7,z+(SEED%613)*5.3);
const lin = h => { const c = new THREE.Color(h); return [c.r,c.g,c.b]; };
const pick = (a,r) => a[min(a.length-1,floor(r*a.length))];
// Polylines: smooth curve through points, resampled at even steps
function curve(pts,closed=false,step=7){ const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0],0,p[1])),closed,"centripetal"), n = max(2,Math.round(c.getLength()/step)); return c.getSpacedPoints(n).map(p => [p.x,p.z]); }
function dense(pts,step=8){ const o = [pts[0]]; for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i],n=max(1,Math.round(hypot(b[0]-a[0],b[1]-a[1])/step)); for(let k=1;k<=n;k++) o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]); } return o; }
const segD = (x,z,a,b) => { const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1); return hypot(x-a[0]-dx*t,z-a[1]-dz*t); };
const lineD = (x,z,p) => { let d = 1e9; for(let i=1;i<p.length;i++) d = min(d,segD(x,z,p[i-1],p[i])); return d; };
const polySD = (x,z,p) => { let d = 1e9, s = false; for(let i=0,j=p.length-1;i<p.length;j=i++){ d = min(d,segD(x,z,p[j],p[i])); const a=p[i],b=p[j]; if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) s = !s; } return s?d:-d; };
class Grid{ constructor(s){ this.s=s; this.m=new Map(); } k(x,z){ return floor(x/this.s)*100003+floor(z/this.s); }
  add(x,z,r,v){ const s=this.s; for(let i=floor((x-r)/s);i<=floor((x+r)/s);i++) for(let j=floor((z-r)/s);j<=floor((z+r)/s);j++){ const k=i*100003+j; let a=this.m.get(k); if(!a) this.m.set(k,a=[]); a.push(v); } }
  at(x,z){ return this.m.get(this.k(x,z))||[]; } }


// Building catalogue. Each era file adds its own entries: TYPES[key].push({n,s,v:[from,to],p,f}); see docs in buildings.js
const TYPES = {}, FACADE = [];
