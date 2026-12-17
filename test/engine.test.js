import {test} from "node:test";
import assert from "node:assert/strict";
import {BLOCK,World,generateWorld,createPlayer,collides,stepPlayer,raycast,mine,place,SIZE,HEIGHT,SPAWN} from "../src/engine.js";

test("seeded terrain is reproducible and spawn is safe",()=>{
  const w=generateWorld(42);
  assert.deepEqual(w.cells,generateWorld(42).cells);
  assert.notDeepEqual(w.cells,generateWorld(43).cells);
  assert.equal(w.cells.length,SIZE*SIZE*HEIGHT);
  assert.equal(collides(w,createPlayer()),false);
  assert.equal(collides(w,{...createPlayer(),y:SPAWN.y-.01}),true);
  assert.equal(w.get(0,0,0),BLOCK.BEDROCK);
});
test("jump rises and lands without penetrating floor",()=>{
  const w=generateWorld(),p=createPlayer();let max=p.y;
  for(let i=0;i<240;i++){stepPlayer(w,p,{jump:i===0});max=Math.max(max,p.y);assert.equal(collides(w,p),false);}
  assert.ok(max>SPAWN.y+1);assert.ok(Math.abs(p.y-SPAWN.y)<.002);assert.equal(p.grounded,true);
});
test("wall blocks horizontal motion",()=>{
  const w=generateWorld(),p=createPlayer();
  for(let y=6;y<=8;y++)w.set(24,y,22,BLOCK.STONE);
  for(let i=0;i<120;i++)stepPlayer(w,p,{forward:1});
  assert.ok(p.z>=23.299&&p.z<23.31);assert.equal(collides(w,p),false);
});
test("DDA hits first block, reports adjacent cell, respects reach",()=>{
  const w=new World(8,8);w.set(3,2,3,BLOCK.STONE);w.set(3,2,5,BLOCK.DIRT);
  const o={x:3.5,y:2.5,z:.5},d={x:0,y:0,z:1};
  const hit=raycast(w,o,d);
  assert.equal(hit.id,BLOCK.STONE);assert.deepEqual(hit.previous,{x:3,y:2,z:2});
  assert.equal(hit.distance,2.5);assert.equal(raycast(w,o,d,2),null);
  assert.equal(raycast(w,o,{x:0,y:0,z:0}),null);
});
test("mine and creative place enforce bedrock, occupancy and player safety",()=>{
  const w=new World(8,8),p={x:3.5,y:1,z:2.5};
  w.set(3,2,3,BLOCK.STONE);w.set(3,0,3,BLOCK.BEDROCK);
  const hit={x:3,y:2,z:3,previous:{x:3,y:2,z:2}};
  assert.equal(place(w,hit,p,BLOCK.DIRT),false);
  assert.equal(place(w,hit,{x:0.5,y:1,z:0.5},BLOCK.DIRT),true);
  assert.equal(place(w,hit,{x:0.5,y:1,z:0.5},BLOCK.DIRT),false);
  assert.equal(mine(w,{x:3,y:0,z:3}),false);
  assert.equal(mine(w,hit),true);assert.equal(w.get(3,2,3),BLOCK.AIR);
});
test("out of bounds edits fail and world edges remain solid",()=>{
  const w=new World(8,8);assert.equal(w.set(-1,2,2,BLOCK.STONE),false);
  assert.equal(w.set(1,8,1,BLOCK.STONE),false);
  assert.equal(w.solid(-1,2,2),true);
  assert.equal(w.solid(1,-1,1),true);
});
