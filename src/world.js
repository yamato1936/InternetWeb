import * as THREE from "three";
import { App } from "@modelcontextprotocol/ext-apps";
import { gameKey, MOVE_KEYS } from "./input.js";
import { BLOCK,MATERIALS,NAMES,EYE,generateWorld,createPlayer,stepPlayer,raycast,mine,place } from "./engine.js";

const view=document.querySelector("#world"),status=document.querySelector("#status"),fullscreen=document.querySelector("#fullscreen");
const app=new App({name:"NOWHERE",version:"0.2.1"},{availableDisplayModes:["inline","fullscreen"]});
app.ontoolresult=()=>{};
let connected=false,graphicsReady=false,hostMode="inline";
function applyMode(mode){hostMode=mode==="fullscreen"?"fullscreen":"inline";document.body.classList.toggle("fullscreen",hostMode==="fullscreen");fullscreen.textContent=hostMode==="fullscreen"?"Exit fullscreen":"Fullscreen";}
app.onhostcontextchanged=ctx=>{if(ctx.displayMode)applyMode(ctx.displayMode);};
app.connect().then(()=>{connected=true;fullscreen.disabled=false;if(graphicsReady)status.textContent="Click to explore";}).catch(()=>{status.textContent="AI host connection unavailable";});
fullscreen.addEventListener("click",async e=>{
  e.stopPropagation();
  try{const result=await app.requestDisplayMode({mode:hostMode==="fullscreen"?"inline":"fullscreen"});if(result?.mode)applyMode(result.mode);}
  catch{status.textContent="Fullscreen unavailable in this host";}
  finally{view.focus({preventScroll:true});}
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
  let selected=MATERIALS[0],yaw=0,pitch=-.40,drag=null,jumpQueued=false;
  const feedback=document.querySelector("#feedback");
  function report(message){feedback.textContent=message;}
  function focusGame(){view.focus({preventScroll:true});}
  function queueJump(){jumpQueued=true;report("Jump requested");}
  const materialBar=document.querySelector("#materials");
  function select(index){
    selected=MATERIALS[index];
    [...materialBar.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  }
  MATERIALS.forEach((id,i)=>{
    const b=document.createElement("button");b.textContent=(i+1)+" "+NAMES[id];
    b.style.borderBottom="3px solid #"+colors[id].toString(16).padStart(6,"0");
    b.addEventListener("click",()=>{select(i);report("Selected "+NAMES[selected]);focusGame();});materialBar.append(b);
  });select(0);
  const keys=new Set();
  const direction=new THREE.Vector3();
  function target(){camera.getWorldDirection(direction);return raycast(world,camera.position,direction);}
  function edit(kind){
    const hit=target();
    if(!hit){report("No target within 6 blocks — aim down or move closer");return;}
    if(kind==="mine"&&hit.id===BLOCK.BEDROCK){report("Bedrock cannot be mined");return;}
    const changed=kind==="mine"?mine(world,hit):place(world,hit,player,selected);
    if(changed){rebuild();report(kind==="mine"?"Mined "+NAMES[hit.id]:"Placed "+NAMES[selected]);}
    else report(kind==="place"?"Placement blocked: occupied, outside world or player overlap":"Cannot mine this block");
  }
  document.querySelector("#mine").addEventListener("click",()=>{edit("mine");focusGame();});
  document.querySelector("#place").addEventListener("click",()=>{edit("place");focusGame();});
  document.querySelector("#jump").addEventListener("click",()=>{queueJump();focusGame();});
  // Window capture is confined to this game's iframe. Buttons and canvas can
  // hold focus; keyboard gameplay must not depend on the exact event target.
  window.addEventListener("keydown",e=>{
    const k=gameKey(e);
    if(!k)return;
    e.preventDefault();
    e.stopPropagation();
    if(MOVE_KEYS.has(k)){keys.add(k);return;}
    if(e.repeat)return;
    if(k===" ")queueJump();
    else if(k==="q")edit("mine");
    else if(k==="e")edit("place");
    else {select(Number(k)-1);report("Selected "+NAMES[selected]);}
  },true);
  window.addEventListener("keyup",e=>{const k=gameKey(e);if(k&&MOVE_KEYS.has(k)){keys.delete(k);e.preventDefault();}},true);
  function clear(){keys.clear();jumpQueued=false;drag=null;}
  window.addEventListener("blur",clear);
  document.addEventListener("focusout",e=>{if(e.relatedTarget===null)clear();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});
  view.addEventListener("pointerdown",e=>{
    if(e.target.closest("button"))return;
    if(e.button!==0)return;
    const wasFocused=document.activeElement===view;
    focusGame();drag={x:e.clientX,y:e.clientY,id:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false,wasFocused};view.setPointerCapture(e.pointerId);
    if(!wasFocused)report("Keyboard active — Space / Q / E / 1–4");
  });
  view.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
    yaw-=(e.clientX-drag.x)*.005;pitch-=(e.clientY-drag.y)*.005;drag.x=e.clientX;drag.y=e.clientY;
  });
  view.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    const click=drag.wasFocused&&!drag.moved;
    drag=null;if(click)edit("mine");
  });
  for(const event of ["pointercancel","lostpointercapture"])view.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  view.addEventListener("contextmenu",e=>{
    if(e.target.closest("button"))return;
    e.preventDefault();focusGame();edit("place");
  });
  for(const b of document.querySelectorAll("[data-key]")){
    const k=b.dataset.key;
    b.addEventListener("pointerdown",e=>{e.preventDefault();view.focus({preventScroll:true});b.setPointerCapture(e.pointerId);keys.add(k);});
    for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>keys.delete(k));
    b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();keys.add(k);}});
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
      const requested=jumpQueued,grounded=player.grounded;
      stepPlayer(world,player,{forward:Number(keys.has("w"))-Number(keys.has("s")),right:Number(keys.has("d"))-Number(keys.has("a")),yaw,jump:jumpQueued},fixed);
      if(requested)report(player.vy>0&&grounded?"Jumped":"Jump unavailable while airborne");
      jumpQueued=false;acc-=fixed;
    }
    camera.position.set(player.x,player.y+EYE,player.z);camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld();
    const hit=target();outline.visible=!!hit;
    if(hit)outline.position.set(hit.x+.5,hit.y+.5,hit.z+.5);
    const msg=(connected?"":"Offline host · ")+NAMES[selected]+" selected · "+(hit?"Aim: "+NAMES[hit.id]:"Aim at a block")+" · "+Math.floor(player.x)+", "+Math.floor(player.y)+", "+Math.floor(player.z);
    if(msg!==lastStatus){status.textContent=msg;lastStatus=msg;}
    renderer.render(scene,camera);requestAnimationFrame(frame);
  }
  camera.position.set(player.x,player.y+EYE,player.z);camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld();
  requestAnimationFrame(frame);
}
