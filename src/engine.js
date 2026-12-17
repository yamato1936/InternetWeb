// Pure voxel rules. Cells occupy [x,x+1) × [y,y+1) × [z,z+1).
export const BLOCK = Object.freeze({ AIR:0, BEDROCK:1, GRASS:2, DIRT:3, STONE:4, WOOD:5, LEAF:6 });
export const MATERIALS = [BLOCK.DIRT,BLOCK.STONE,BLOCK.WOOD,BLOCK.GRASS];
export const NAMES = ["Air","Bedrock","Grass","Dirt","Stone","Wood","Leaves"];
export const SIZE=48, HEIGHT=24, RADIUS=.30, BODY=1.75, EYE=1.58;
export const SPAWN={x:24.5,y:6,z:24.5};
export const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export class World {
  constructor(size=SIZE,height=HEIGHT) {
    this.size=size; this.height=height; this.cells=new Uint8Array(size*size*height);
  }
  inside(x,y,z) { return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=0&&x<this.size&&z>=0&&z<this.size&&y>=0&&y<this.height; }
  index(x,y,z) { return (y*this.size+z)*this.size+x; }
  get(x,y,z) { return this.inside(x,y,z)?this.cells[this.index(x,y,z)]:BLOCK.AIR; }
  set(x,y,z,id) { if(!this.inside(x,y,z)||!Number.isInteger(id)||id<0||id>NAMES.length-1)return false; this.cells[this.index(x,y,z)]=id; return true; }
  solid(x,y,z) { return x<0||x>=this.size||z<0||z>=this.size||y<0||this.get(x,y,z)!==BLOCK.AIR; }
  exposed(x,y,z) { return FACES.some(([a,b,c])=>this.get(x+a,y+b,z+c)===BLOCK.AIR); }
  *visible() { for(let y=0;y<this.height;y++)for(let z=0;z<this.size;z++)for(let x=0;x<this.size;x++){const id=this.get(x,y,z);if(id&&this.exposed(x,y,z))yield {x,y,z,id};} }
}
function hash(x,z,seed) {
  let v=Math.imul(x+seed,374761393)+Math.imul(z-seed,668265263)|0;
  v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;
}
export function terrainHeight(x,z,seed=42) {
  const r=Math.hypot(x-24,z-24);
  const blend=Math.min(1,Math.max(0,(r-4)/8));
  return 5+Math.round(blend*(2*Math.sin((x+seed)*.16)+1.7*Math.cos((z-seed)*.18)+1.2*Math.sin((x+z)*.13)));
}
export function generateWorld(seed=42) {
  const w=new World();
  for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
    const h=terrainHeight(x,z,seed);
    for(let y=0;y<=h;y++)w.set(x,y,z,y===0?BLOCK.BEDROCK:y===h?BLOCK.GRASS:y>=h-2?BLOCK.DIRT:BLOCK.STONE);
  }
  for(let z=3;z<SIZE-3;z++)for(let x=3;x<SIZE-3;x++){
    if(Math.hypot(x-24,z-24)<9||hash(x,z,seed)>.018)continue;
    const h=terrainHeight(x,z,seed);
    if(w.get(x,h+1,z))continue;
    for(let y=1;y<=3;y++)w.set(x,h+y,z,BLOCK.WOOD);
    for(let dy=3;dy<=5;dy++)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      if(Math.abs(dx)+Math.abs(dz)+(dy===5?2:0)>3)continue;
      if(!w.get(x+dx,h+dy,z+dz))w.set(x+dx,h+dy,z+dz,BLOCK.LEAF);
    }
  }
  return w;
}
const EPS=1e-7;
export function overlapsCell(p,x,y,z) {
  return p.x+RADIUS>x+EPS&&p.x-RADIUS<x+1-EPS&&p.y+BODY>y+EPS&&p.y<y+1-EPS&&p.z+RADIUS>z+EPS&&p.z-RADIUS<z+1-EPS;
}
export function collides(w,p) {
  for(let y=Math.floor(p.y+EPS);y<=Math.floor(p.y+BODY-EPS);y++)
    for(let z=Math.floor(p.z-RADIUS+EPS);z<=Math.floor(p.z+RADIUS-EPS);z++)
      for(let x=Math.floor(p.x-RADIUS+EPS);x<=Math.floor(p.x+RADIUS-EPS);x++)
        if(w.solid(x,y,z))return true;
  return false;
}
export function createPlayer() { return {...SPAWN,vy:0,grounded:true}; }
function moveAxis(w,p,axis,delta) {
  if(!delta)return false;
  const before=p[axis];p[axis]+=delta;
  if(!collides(w,p))return false;
  // Find contact without leaving a step-sized gap against the surface.
  let lo=0,hi=1;
  for(let i=0;i<16;i++){const m=(lo+hi)/2;p[axis]=before+delta*m;if(collides(w,p))hi=m;else lo=m;}
  p[axis]=before+delta*lo;return true;
}
// Caller uses fixed 1/120 s steps; cap externally supplied dt too.
export function stepPlayer(w,p,{forward=0,right=0,yaw=0,jump=false}={},dt=1/120) {
  dt=Math.max(0,Math.min(dt,1/120));
  p.grounded=collides(w,{...p,y:p.y-.002});
  if(jump&&p.grounded){p.vy=7.2;p.grounded=false;}
  const scale=4.6*dt/Math.max(1,Math.hypot(forward,right));
  moveAxis(w,p,"x",(-Math.sin(yaw)*forward+Math.cos(yaw)*right)*scale);
  moveAxis(w,p,"z",(-Math.cos(yaw)*forward-Math.sin(yaw)*right)*scale);
  p.vy=Math.max(-18,p.vy-20*dt);
  const down=p.vy<0;
  if(moveAxis(w,p,"y",p.vy*dt)){p.vy=0;p.grounded=down;}
}
// Grid DDA: return the first solid cell and the face-adjacent air cell.
export function raycast(w,origin,dir,reach=6) {
  const len=Math.hypot(dir.x,dir.y,dir.z);if(!Number.isFinite(len)||len===0)return null;
  const axes=["x","y","z"],cell={},step={},next={},stride={};
  for(const a of axes){
    const d=dir[a]/len;cell[a]=Math.floor(origin[a]);step[a]=Math.sign(d);
    stride[a]=d===0?Infinity:Math.abs(1/d);
    next[a]=d===0?Infinity:((d>0?cell[a]+1:cell[a])-origin[a])/d;
  }
  let distance=0,previous=null;
  while(distance<=reach){
    const {x,y,z}=cell;
    const id=w.get(x,y,z);
    if(id)return {x,y,z,id,distance,previous};
    const a=next.x<=next.y&&next.x<=next.z?"x":next.y<=next.z?"y":"z";
    previous={...cell};distance=next[a];next[a]+=stride[a];cell[a]+=step[a];
  }
  return null;
}
export function mine(w,hit) {
  if(!hit||!w.inside(hit.x,hit.y,hit.z))return false;
  const id=w.get(hit.x,hit.y,hit.z);
  return id!==BLOCK.AIR&&id!==BLOCK.BEDROCK&&w.set(hit.x,hit.y,hit.z,BLOCK.AIR);
}
export function place(w,hit,p,id) {
  const q=hit?.previous;
  if(!q||!MATERIALS.includes(id)||!w.get(hit.x,hit.y,hit.z))return false;
  if(Math.abs(q.x-hit.x)+Math.abs(q.y-hit.y)+Math.abs(q.z-hit.z)!==1)return false;
  return w.inside(q.x,q.y,q.z)&&!w.get(q.x,q.y,q.z)&&!overlapsCell(p,q.x,q.y,q.z)&&w.set(q.x,q.y,q.z,id);
}
