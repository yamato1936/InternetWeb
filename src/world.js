import * as THREE from "three";
import { App } from "@modelcontextprotocol/ext-apps";
import { BLOCK,MATERIALS,NAMES,EYE,generateWorld,createPlayer,stepPlayer,raycast,mine,place } from "./engine.js";

const view=document.querySelector("#world"),status=document.querySelector("#status"),fullscreen=document.querySelector("#fullscreen");
const app=new App({name:"NOWHERE",version:"0.2.0"},{availableDisplayModes:["inline","fullscreen"]});
app.ontoolresult=()=>{};
let connected=false,graphicsReady=false,hostMode="inline";
function applyMode(mode){hostMode=mode==="fullscreen"?"fullscreen":"inline";document.body.classList.toggle("fullscreen",hostMode==="fullscreen");fullscreen.textContent=hostMode==="fullscreen"?"Exit fullscreen":"Fullscreen";}
app.onhostcontextchanged=ctx=>{if(ctx.displayMode)applyMode(ctx.displayMode);};
app.connect().then(()=>{connected=true;fullscreen.disabled=false;if(graphicsReady)status.textContent="Click to explore";}).catch(()=>{status.textContent="AI host connection unavailable";});
fullscreen.addEventListener("click",async e=>{
  e.stopPropagation();
  try{const result=await app.requestDisplayMode({mode:hostMode==="fullscreen"?"inline":"fullscreen"});if(result?.mode)applyMode(result.mode);}
  catch{status.textContent="Fullscreen unavailable in this host";}
});
try{startWorld();graphicsReady=true;if(connected)status.textContent="Click to explore";}
catch(error){console.error(error);status.textContent="3D graphics unavailable in this host.";}

function startWorld(){
  const world=generateWorld(),player=createPlayer();
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));view.prepend(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xa9c6d2);scene.fog=new THREE.Fog(0xa9c6d2,25,60);
  const camera=new THREE.PerspectiveCamera(70,1,.05,90);camera.rotation.order="YXZ";
  scene.add(new THREE.HemisphereLight(0xe5f1ff,0x45513b,2));
  const sun=new THREE.DirectionalLight(0xffe7b8,2.3);sun.position.set(-15,25,12);scene.add(sun);
  const cube=new THREE.BoxGeometry(1,1,1),colors=[0,0x414647,0x709756,0x896747,0x909595,0x967047,0x47784b];
  const palette=colors.map(color=>new THREE.MeshLambertMaterial({color}));
  const group=new THREE.Group();scene.add(group);
  const transform=new THREE.Matrix4();
  function rebuild(){
    for(const m of [...group.children]){group.remove(m);m.dispose();}
    const byType=colors.map(()=>[]);
    for(const b of world.visible())byType[b.id].push(b);
    for(let id=1;id<byType.length;id++){
      const cells=byType[id];if(!cells.length)continue;
      const mesh=new THREE.InstancedMesh(cube,palette[id],cells.length);
      cells.forEach(({x,y,z},i)=>mesh.setMatrixAt(i,transform.makeTranslation(x+.5,y+.5,z+.5)));
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  rebuild();
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(cube),new THREE.LineBasicMaterial({color:0xffffff}));
  outline.scale.setScalar(1.004);outline.visible=false;scene.add(outline);
  let selected=MATERIALS[0],yaw=0,pitch=-.13,drag=null,jumpQueued=false;
  const materialBar=document.querySelector("#materials");
  function select(index){
    selected=MATERIALS[index];
    [...materialBar.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  }
  MATERIALS.forEach((id,i)=>{
    const b=document.createElement("button");b.textContent=(i+1)+" "+NAMES[id];
    b.style.borderBottom="3px solid #"+colors[id].toString(16).padStart(6,"0");
    b.addEventListener("click",()=>{select(i);view.focus({preventScroll:true});});materialBar.append(b);
  });select(0);
  const keys=new Set(),controls=new Set(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown"," "]);
  const direction=new THREE.Vector3();
  function target(){camera.getWorldDirection(direction);return raycast(world,camera.position,direction);}
  function edit(kind){
    const hit=target();
    if(kind==="mine"?mine(world,hit):place(world,hit,player,selected))rebuild();
  }
  document.querySelector("#mine").addEventListener("click",()=>{edit("mine");view.focus({preventScroll:true});});
  document.querySelector("#place").addEventListener("click",()=>{edit("place");view.focus({preventScroll:true});});
  view.addEventListener("keydown",e=>{
    if(e.target!==view)return;
    const k=e.key.toLowerCase();
    if(controls.has(k)||k==="q"||k==="e"||/^[1-4]$/.test(k))e.preventDefault();
    if(controls.has(k)){if(k===" "&&!e.repeat)jumpQueued=true;keys.add(k);}
    if(!e.repeat){if(k==="q")edit("mine");if(k==="e")edit("place");if(/^[1-4]$/.test(k))select(Number(k)-1);}
  });
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  function clear(){keys.clear();jumpQueued=false;drag=null;}
  window.addEventListener("blur",clear);view.addEventListener("blur",clear);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});
  view.addEventListener("pointerdown",e=>{
    if(e.target.closest("button"))return;
    if(e.button!==0)return;
    view.focus({preventScroll:true});drag={x:e.clientX,y:e.clientY,id:e.pointerId};view.setPointerCapture(e.pointerId);
  });
  view.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw-=(e.clientX-drag.x)*.005;pitch-=(e.clientY-drag.y)*.005;drag.x=e.clientX;drag.y=e.clientY;
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])view.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  for(const b of document.querySelectorAll("[data-key]")){
    const k=b.dataset.key;
    b.addEventListener("pointerdown",e=>{e.preventDefault();view.focus({preventScroll:true});b.setPointerCapture(e.pointerId);if(k===" ")jumpQueued=true;keys.add(k);});
    for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>keys.delete(k));
    b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(k===" "&&!e.repeat)jumpQueued=true;keys.add(k);}});
    b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter")keys.delete(k);});
    b.addEventListener("blur",()=>keys.delete(k));
  }
  function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(view);resize();
  const fixed=1/120;let last=performance.now(),acc=0,lastStatus="";
  function frame(t){
    const dt=Math.min(Math.max((t-last)/1000,0),.05);last=t;acc+=dt;
    yaw+=(Number(keys.has("arrowleft"))-Number(keys.has("arrowright")))*1.8*dt;
    pitch+=(Number(keys.has("arrowup"))-Number(keys.has("arrowdown")))*1.5*dt;
    pitch=Math.max(-1.45,Math.min(1.45,pitch));
    while(acc>=fixed){
      stepPlayer(world,player,{forward:Number(keys.has("w"))-Number(keys.has("s")),right:Number(keys.has("d"))-Number(keys.has("a")),yaw,jump:jumpQueued},fixed);
      jumpQueued=false;acc-=fixed;
    }
    camera.position.set(player.x,player.y+EYE,player.z);camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld();
    const hit=target();outline.visible=!!hit;
    if(hit)outline.position.set(hit.x+.5,hit.y+.5,hit.z+.5);
    const msg=(connected?"":"Offline host · ")+NAMES[selected]+" selected · "+(hit?"Aim: "+NAMES[hit.id]:"Aim at a block")+" · "+Math.floor(player.x)+", "+Math.floor(player.y)+", "+Math.floor(player.z);
    if(msg!==lastStatus){status.textContent=msg;lastStatus=msg;}
    renderer.render(scene,camera);requestAnimationFrame(frame);
  }
  camera.position.set(player.x,player.y+EYE,player.z);camera.rotation.set(pitch,yaw,0);
  requestAnimationFrame(frame);
}
