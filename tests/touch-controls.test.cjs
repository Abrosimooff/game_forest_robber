const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createJoystick } = require('../src/touch-controls.js');
const { createGame } = require('../src/engine.js');
test('joystick combines horizontal run and downward crouch on both diagonals',()=>{
  const j=createJoystick();j.begin(1,40,40,50);
  assert.equal(j.state.right,true);assert.equal(j.state.down,true);assert.equal(j.state.left,false);
  j.move(1,-40,40,50);assert.equal(j.state.left,true);assert.equal(j.state.down,true);assert.equal(j.state.right,false);
});
test('up diagonals preserve course and trigger one jump until rearmed',()=>{
  let jumps=0;const j=createJoystick(()=>jumps++);j.begin(1,40,-40,50);
  assert.equal(j.state.right,true);assert.equal(jumps,1);
  j.move(1,-40,-40,50);assert.equal(j.state.left,true);assert.equal(jumps,1);
  j.move(1,-40,0,50);j.move(1,-40,-40,50);assert.equal(jumps,2);
});
test('center dead zone stops movement and crouch without spurious jumps',()=>{
  let jumps=0;const j=createJoystick(()=>jumps++);j.begin(1,0,0,50);
  for(const [x,y] of [[3,4],[-4,-3],[0,0]])j.move(1,x,y,50);
  for(const direction of ['left','right','up','down'])assert.equal(j.state[direction],false);
  assert.equal(jumps,0);
});
test('a second finger cannot steal, move or release the joystick',()=>{
  const j=createJoystick();j.begin(7,40,0,50);
  assert.equal(j.begin(8,-40,40,50),false);assert.equal(j.move(8,-40,40,50),false);
  assert.equal(j.end(8),false);assert.equal(j.state.right,true);
  j.end(7);assert.equal(j.state.right,false);
});
test('release and cancel reset all axes and allow a fresh owner',()=>{
  const j=createJoystick();j.begin(1,40,40,50);j.end(1);
  assert.deepEqual(j.state,{left:false,right:false,down:false,up:false,x:0,y:0});
  assert.equal(j.begin(2,-40,0,50),true);j.reset();
  assert.equal(j.move(2,40,0,50),false);assert.equal(j.state.left,false);
});
test('thumb visual stays inside the circle even when finger moves outside',()=>{
  const j=createJoystick();j.begin(1,400,-400,50);
  assert.ok(Math.abs(Math.hypot(j.state.x,j.state.y)-1)<1e-10);
});
test('invalid move coordinates do not corrupt the joystick',()=>{
  const j=createJoystick();j.begin(1,40,0,50);const before={...j.state};
  for(const args of [[1,NaN,0,50],[1,0,0,0],[1,Infinity,0,50]])assert.equal(j.move(...args),false);
  assert.deepEqual(j.state,before);
});
test('diagonal joystick input runs and jumps together in the real engine',()=>{
  const g=createGame();g.start();const j=createJoystick(()=>g.jump());
  const x=g.state.player.x;j.begin(1,40,-40,50);g.step(.1,j.state);
  assert.ok(g.state.player.x>x);assert.ok(g.state.player.jump>0);
  assert.equal(g.whistle(j.state),false);
});
test('down diagonal moves while crouched, blocks whistle, and release restores whistle',()=>{
  const g=createGame();g.start();const j=createJoystick(()=>g.jump());
  const x=g.state.player.x;j.begin(1,-40,40,50);g.step(.1,j.state);
  assert.ok(g.state.player.x<x);assert.equal(g.state.player.duck,true);assert.equal(g.whistle(j.state),false);
  j.end(1);g.step(.02,j.state);assert.equal(g.whistle(j.state),true);
});
test('left thumb whistle does not interrupt right thumb course',()=>{
  const g=createGame();g.start();const j=createJoystick(()=>g.jump());j.begin(10,40,0,50);
  assert.equal(g.whistle(j.state),true);assert.equal(j.state.right,true);
  const x=g.state.player.x;g.step(.1,j.state);assert.ok(g.state.player.x>x);
});
