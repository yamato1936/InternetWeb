import {test} from "node:test";
import assert from "node:assert/strict";
import {gameKey,MOVE_KEYS} from "../src/input.js";
import {generateWorld,createPlayer,EYE,raycast,mine,place,BLOCK,stepPlayer} from "../src/engine.js";
test("keyboard controls work by physical code and logical key",()=>{
  for(const [code,key] of Object.entries({Space:" ",KeyQ:"q",KeyE:"e",Digit1:"1",Digit2:"2",Digit3:"3",Digit4:"4",Numpad4:"4",KeyW:"w"})){
    assert.equal(gameKey({code,key:"Unidentified"}),key);
    assert.equal(gameKey({key}),key);
  }
  assert.equal(gameKey({key:"Spacebar"})," ");
  assert.equal(MOVE_KEYS.has(" "),false);
});
test("ignore text fields, composing and modifier shortcuts",()=>{
  assert.equal(gameKey({code:"KeyQ",ctrlKey:true}),null);
  assert.equal(gameKey({code:"Space",isComposing:true}),null);
  assert.equal(gameKey({code:"Digit1",target:{closest:()=>true}}),null);
  assert.equal(gameKey({key:"Tab"}),null);
});
test("initial view can mine and place, then jump",()=>{
  const world=generateWorld(),p=createPlayer();
  const origin={x:p.x,y:p.y+EYE,z:p.z};
  const dir={x:0,y:-Math.sin(.4),z:-Math.cos(.4)};
  const first=raycast(world,origin,dir);
  assert.ok(first,"spawn camera targets terrain within reach");
  assert.equal(place(world,first,p,BLOCK.STONE),true);
  const second=raycast(world,origin,dir);
  assert.equal(second.id,BLOCK.STONE);
  assert.equal(mine(world,second),true);
  stepPlayer(world,p,{jump:true});
  assert.ok(p.vy>0);
});
