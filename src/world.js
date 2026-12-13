import * as THREE from "three";
import { App } from "@modelcontextprotocol/ext-apps";

const view = document.querySelector("#world");
const status = document.querySelector("#status");
const fullscreen = document.querySelector("#fullscreen");
const app = new App({ name: "NOWHERE", version: "0.1.0" }, { availableDisplayModes: ["inline", "fullscreen"] });
app.ontoolresult = () => {};
let connected = false;
let graphicsReady = false;
function ready() {
  if (!connected || !graphicsReady) return;
  status.textContent = "Click to explore";
}
app.connect().then(() => {
  connected = true;
  fullscreen.disabled = false;
  ready();
}).catch(() => { status.textContent = "AI host connection unavailable"; });
fullscreen.addEventListener("click", async () => {
  try { await app.requestDisplayMode({ mode: "fullscreen" }); }
  catch { status.textContent = "Fullscreen unavailable in this host"; }
});
try { startWorld(); graphicsReady = true; ready(); }
catch (error) { console.error(error); status.textContent = "3D graphics unavailable in this host."; }

function startWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cbab7);
  scene.fog = new THREE.Fog(0x9cbab7, 16, 52);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 80);
  camera.position.set(0, 1.65, 7);
  camera.rotation.order = "YXZ";
  scene.add(new THREE.HemisphereLight(0xdceee3, 0x344b40, 2.1));
  const sun = new THREE.DirectionalLight(0xffefd2, 2.2);
  sun.position.set(-12, 20, 8);
  scene.add(sun);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const palette = [0x55755b,0x5f7e5d,0x688765,0x466b55,0x92978c,0x58645e].map(color => new THREE.MeshLambertMaterial({color}));
  const obstacles = [];
  function block(x,y,z,color,solid=false) {
    const mesh = new THREE.Mesh(cube,palette[color]);
    mesh.position.set(x,y,z); scene.add(mesh);
    if(solid) obstacles.push([x,z]);
  }
  // Flat, walkable voxel ground and a small ruin. Deterministic layout.
  const ground = new THREE.InstancedMesh(cube,palette[0],41*41);
  const transform = new THREE.Matrix4();
  let n=0;
  for(let z=-20;z<=20;z++) for(let x=-20;x<=20;x++){
    ground.setMatrixAt(n, transform.makeTranslation(x,-.5,z));
    ground.setColorAt(n++,new THREE.Color([0xffffff,0xe0efcf,0xbacdb9][Math.abs(x*17+z*23)%3]));
  }
  scene.add(ground);
  for(const x of [-3,3]) for(let y=0;y<5;y++) block(x,y+.5,-5,y===4?5:4,y===0);
  for(let x=-2;x<=2;x++) block(x,4.5,-5,5);
  for(let i=0;i<28;i++){
    const x=(i*13%37)-18,z=(i*19%39)-19;
    if(Math.abs(x)<5 && Math.abs(z)<9) continue;
    const h=1+i%3;
    for(let y=0;y<h;y++) block(x,y+.5,z,3,y===0);
  }
  let yaw=0,pitch=0,drag=null;
  const keys=new Set();
  const controls=new Set(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown"]);
  view.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(controls.has(k)){e.preventDefault();keys.add(k);}});
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur",()=>keys.clear());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)keys.clear();});
  view.addEventListener("blur",()=>keys.clear());
  view.addEventListener("pointerdown",e=>{view.focus({preventScroll:true});drag=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId);});
  view.addEventListener("pointermove",e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.006;pitch-=(e.clientY-drag[1])*.006;drag=[e.clientX,e.clientY];});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])view.addEventListener(event,()=>drag=null);
  for(const button of document.querySelectorAll("[data-key]")){
    const k=button.dataset.key;
    button.addEventListener("pointerdown",e=>{e.preventDefault();view.focus({preventScroll:true});button.setPointerCapture(e.pointerId);keys.add(k);});
    for(const event of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(event,()=>keys.delete(k));
    button.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();keys.add(k);}});
    button.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")keys.delete(k);});
    button.addEventListener("blur",()=>keys.delete(k));
  }
  const resize=()=>{const w=view.clientWidth,h=view.clientHeight; if(!w||!h)return; renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  new ResizeObserver(resize).observe(view);resize();
  const valid=(x,z)=>Math.abs(x)<19.6&&Math.abs(z)<19.6&&!obstacles.some(([a,b])=>Math.abs(x-a)<.78&&Math.abs(z-b)<.78);
  let last=performance.now();
  function frame(t){
    const dt=Math.min((t-last)/1000,.05);last=t;
    yaw+=((keys.has("arrowleft")?1:0)-(keys.has("arrowright")?1:0))*1.8*dt;
    pitch+=((keys.has("arrowup")?1:0)-(keys.has("arrowdown")?1:0))*1.5*dt;
    pitch=Math.max(-1.45,Math.min(1.45,pitch));camera.rotation.set(pitch,yaw,0);
    const f=Number(keys.has("w"))-Number(keys.has("s")),r=Number(keys.has("d"))-Number(keys.has("a"));
    const step=4*dt/Math.max(1,Math.hypot(f,r));
    const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*step,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*step;
    if(valid(camera.position.x+dx,camera.position.z))camera.position.x+=dx;
    if(valid(camera.position.x,camera.position.z+dz))camera.position.z+=dz;
    renderer.render(scene,camera);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
