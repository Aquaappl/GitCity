// Runs the joined GitCity module in Node: real three.js maths and geometry, no WebGL. Usage: const X = await boot({width, html, days, now})
import {readFileSync, writeFileSync, mkdtempSync} from "node:fs"; import {tmpdir} from "node:os"; import {join} from "node:path"; import {pathToFileURL} from "node:url";
export async function boot({width=900,height=560,html="dist/index.html",days=[["2026-12-20",3]],now="2026-12-23T03:00:00Z",three="node_modules/three",reduced=false}={}){
  const el = tag => { const s = {tagName:tag,style:{setProperty(){}},dataset:{},hidden:true,children:[],value:"auto",textContent:"",firstChild:null,lastChild:null,offsetHeight:0,offsetLeft:0,contains:()=>false,querySelector:()=>null,getAttribute:()=>null,classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){},append(...a){s.children.push(...a)},prepend(){},replaceChildren(...a){s.children=a},querySelectorAll:()=>[],addEventListener(){},removeEventListener(){},focus(){},getRootNode:()=>document,width:0,height:0,
    getContext:()=>new Proxy({},{get:(t,k)=>k==="createImageData"?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):k in t?t[k]:(()=>({addColorStop(){}})),set:(t,k,v)=>(t[k]=v,true)})}; if(tag!=="x"){ s.firstChild = el("x"); s.lastChild = el("x"); } return s; };
  const ids = {}, G = globalThis; G.innerWidth = width; G.innerHeight = height; G.devicePixelRatio = 1;
  G.document = {getElementById:i=>ids[i]||(ids[i]=el("x")&&el("div")),createElement:el,createElementNS:(n,t)=>el(t),querySelectorAll:()=>[],body:el("body"),documentElement:el("html"),addEventListener(){}};
  G.ResizeObserver = class{ observe(){} }; G.matchMedia = () => ({matches:reduced}); G.addEventListener = () => {}; G.location = {protocol:"http:",search:""}; const store = {}; G.localStorage = {getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
  Object.defineProperty(G,"navigator",{value:{languages:["en"],language:"en"},configurable:true}); G.requestAnimationFrame = () => 0; G.setInterval = () => 0;
  G.fetch = async () => ({ok:true,json:async()=>({user:"tester",days})});
  const RD = Date, off = +new RD(now)-RD.now(); G.Date = class extends RD{ constructor(...a){ a.length?super(...a):super(RD.now()+off); } static now(){ return RD.now()+off; } };
  let s = 5; Math.random = () => { s = s+0x6D2B79F5|0; let t = Math.imul(s^s>>>15,1|s); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  let src = [...readFileSync(html,"utf8").matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
  src = src.replace(/^import .*$/gm,"");
  if(!src.includes("window.__x")) src = src.replace("translate(); digest(await load())","window.__x=c=>eval(c);\ntranslate(); digest(await load())");
  const head = `import * as T0 from ${JSON.stringify(pathToFileURL(three+"/build/three.module.js").href)}; import {mergeGeometries} from ${JSON.stringify(pathToFileURL(three+"/examples/jsm/utils/BufferGeometryUtils.js").href)};
class WebGLRenderer{ constructor(){ this.domElement = document.createElement("canvas"); this.info = {reset(){},memory:{},programs:[]}; this.shadowMap = {}; } setPixelRatio(){} getPixelRatio(){ return 1; } setSize(){} setRenderTarget(){} render(){} }
class PMREMGenerator{ fromScene(){ return {texture:null,dispose(){}}; } }
class OrbitControls{ constructor(){ this.target = new T0.Vector3(); } update(){} addEventListener(){} listenToKeyEvents(){} }
const THREE = {...T0,WebGLRenderer,PMREMGenerator};\n`;
  G.window = G; const f = join(mkdtempSync(join(tmpdir(),"gc-")),"m.mjs"); writeFileSync(f,head+src); await import(pathToFileURL(f).href); return G.__x;
}
