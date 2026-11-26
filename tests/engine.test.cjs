const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createGame, CONFIG, DIFFICULTIES } = require('../src/engine.js');
function running(difficulty='medium') { const g=createGame(()=>.5,difficulty); g.start(); return g; }
function advance(g,seconds,input={}) { while(seconds>1e-9){const dt=Math.min(seconds,1/60);g.step(dt,input);seconds-=dt;} }
function encounter(mode) { const g=running();Object.assign(g.state.grandma,{stage:'running',x:g.state.player.x-8,mode,dir:1});return g; }
test('ready state does not advance or whistle',()=>{const g=createGame();g.step(1);assert.equal(g.state.time,0);assert.equal(g.whistle(),false);});
test('one whistle lifts one zone and refreshes one second on medium',()=>{const g=running();g.state.altitude=.8;g.state.hold=.5;assert.equal(g.whistle(),true);assert.equal(g.state.altitude,1.8);assert.equal(g.state.hold,1);assert.equal(g.state.whistles,1);});
test('no automatic whistle; falling starts only after one second on medium',()=>{const g=running();g.state.grandma.wait=100;const initial=g.state.altitude;advance(g,.9);assert.equal(g.state.altitude,initial);advance(g,.3);assert.ok(g.state.altitude<initial);assert.ok(g.state.altitude>initial-.2);assert.equal(g.state.whistles,0);});
test('a new whistle stops falling and never exceeds green ceiling',()=>{const g=running();g.state.hold=0;g.state.altitude=2.9;g.whistle();assert.equal(g.state.altitude,3);assert.equal(g.whistle(),false);advance(g,.3);g.whistle();assert.equal(g.state.altitude,3);assert.equal(g.state.hold,1);});
test('warriors reaching ground ends the game',()=>{const g=running();g.state.altitude=.005;g.state.hold=0;advance(g,.1);assert.equal(g.state.phase,'over');assert.equal(g.state.reason,'fallen');});
test('left and right move hero and respect world boundaries',()=>{const g=running();g.state.grandma.wait=100;g.state.hold=100;advance(g,2,{left:true});assert.equal(g.state.player.x,CONFIG.left);advance(g,3,{right:true});assert.equal(g.state.player.x,CONFIG.right);});
test('jump leaves ground, cannot double jump and lands',()=>{const g=running();g.jump();advance(g,.1);assert.ok(g.state.player.jump>0);assert.equal(g.jump(),false);advance(g,1);assert.equal(g.state.player.jump,0);assert.equal(g.state.player.vy,0);});
test('ground attack catches a standing or crouching hero',()=>{for(const down of [false,true]){const g=encounter('run');g.step(1/60,{down});assert.equal(g.state.reason,'caught');}});
test('jump dodges a ground attack',()=>{const g=encounter('run');g.state.player.jump=145;g.step(1/60);assert.equal(g.state.phase,'playing');assert.equal(g.state.dodges,1);});
test('high cane catches a standing hero',()=>{const g=encounter('cane');g.step(1/60);assert.equal(g.state.reason,'caught');});
test('crouching dodges a high cane, releasing removes protection',()=>{const g=encounter('cane');g.step(1/60,{down:true});assert.equal(g.state.phase,'playing');assert.equal(g.state.dodges,1);g.step(1/60);assert.equal(g.state.reason,'caught');});
test('pause freezes timer, physics, grandma and whistle',()=>{const g=running();g.togglePause();const before=JSON.stringify(g.state);g.step(.2,{left:true});g.whistle();g.jump();assert.equal(JSON.stringify(g.state),before);g.togglePause();g.step(.1);assert.ok(g.state.time>0);});
test('grandma warns and returns from the opposite side even when the same attack repeats',()=>{const g=running();g.state.grandma.wait=0;g.step(.01);assert.equal(g.state.grandma.stage,'warning');assert.equal(g.state.grandma.mode,'cane');g.state.grandma.x=1319;g.state.grandma.stage='running';g.step(.1);assert.equal(g.state.grandma.stage,'waiting');assert.equal(g.state.grandma.dir,-1);g.state.grandma.wait=0;g.step(.01);assert.equal(g.state.grandma.mode,'cane');assert.equal(g.state.grandma.x,1290);});
test('restart creates fresh game state',()=>{const g=running();g.end('caught');const fresh=running();assert.equal(fresh.state.time,0);assert.equal(fresh.state.phase,'playing');assert.equal(fresh.state.whistles,0);assert.equal(fresh.state.reason,null);});
test('invalid frame durations do not corrupt state',()=>{const g=running();const before=JSON.stringify(g.state);for(const dt of [0,-1,NaN,Infinity])g.step(dt);assert.equal(JSON.stringify(g.state),before);});
for(const [id,settings] of Object.entries(DIFFICULTIES)) {
  test(`${id}: hold duration controls the exact start of falling and refreshes after whistle`,()=>{
    const g=running(id);g.state.grandma.wait=100;
    assert.equal(g.state.hold,settings.whistleHold);
    if(settings.whistleHold>0) {
      advance(g,settings.whistleHold-.05);assert.equal(g.state.altitude,1.5);
      advance(g,.1);assert.ok(Math.abs(g.state.altitude-(1.5-.05*settings.fallSpeed))<1e-8);
    } else {
      advance(g,.1);assert.ok(Math.abs(g.state.altitude-(1.5-.1*settings.fallSpeed))<1e-8);
    }
    assert.equal(g.whistle(),true);assert.equal(g.state.hold,settings.whistleHold);
  });
  test(`${id}: warriors descend at selected speed`,()=>{
    const g=running(id);g.state.grandma.wait=100;g.state.hold=0;
    advance(g,1);assert.ok(Math.abs(g.state.altitude-(1.5-settings.fallSpeed))<1e-8);
  });
  test(`${id}: grandma runs at selected speed without a hidden time multiplier`,()=>{
    const g=running(id);g.state.time=100;g.state.hold=100;
    Object.assign(g.state.grandma,{stage:'running',x:100});g.state.player.x=1090;
    advance(g,1);assert.ok(Math.abs(g.state.grandma.x-(100+settings.grandmaSpeed))<1e-8);
  });
}
test('whistle is blocked at takeoff and in flight, then becomes available after landing',()=>{
  const g=running();g.jump();
  const before=JSON.stringify(g.state);assert.equal(g.canWhistle(),false);assert.equal(g.whistle(),false);assert.equal(JSON.stringify(g.state),before);
  advance(g,.4);assert.ok(g.state.player.jump>0);assert.equal(g.whistle(),false);
  advance(g,.7);assert.equal(g.state.player.jump,0);assert.equal(g.state.whistles,0);assert.equal(g.whistle(),true);
});
test('crouch blocks whistle from initial input through release, without queued whistles',()=>{
  const g=running();assert.equal(g.canWhistle({down:true}),false);
  assert.equal(g.whistle({down:true}),false);g.step(1/60,{down:true});
  const before=JSON.stringify(g.state);assert.equal(g.whistle(),false);assert.equal(JSON.stringify(g.state),before);
  g.step(1/60);assert.equal(g.state.whistles,0);assert.equal(g.whistle(),true);
});
test('jumping while holding down cannot re-enable whistle',()=>{
  const g=running();g.jump();advance(g,.2,{down:true});
  assert.ok(g.state.player.jump>0);assert.equal(g.state.player.duck,false);assert.equal(g.whistle({down:true}),false);
  advance(g,1,{down:true});assert.equal(g.state.player.duck,true);assert.equal(g.canWhistle(),false);
});
test('invalid difficulty falls back to medium',()=>{
  for(const id of ['unknown','toString',null])assert.equal(createGame(()=>.5,id).settings,DIFFICULTIES.medium);
});

test('hard whistle raises warriors but never pauses their descent',()=>{
  const g=running('hard');g.state.grandma.wait=100;g.state.altitude=.5;
  assert.equal(g.whistle(),true);assert.equal(g.state.altitude,1.5);assert.equal(g.state.hold,0);
  advance(g,.1);assert.ok(Math.abs(g.state.altitude-1.42)<1e-8);
  advance(g,.2);assert.equal(g.whistle(),true);const lifted=g.state.altitude;
  assert.equal(g.state.hold,0);advance(g,.1);assert.ok(Math.abs(g.state.altitude-(lifted-.08))<1e-8);
});

for(const direction of [1,-1]) {
  for(const [value,expectedAttack] of [[0,'run'],[.4999,'run'],[.5,'cane'],[.9999,'cane']]) {
    test(`attack ${expectedAttack} is possible from direction ${direction} with random ${value}`,()=>{
      const game=createGame(()=>value);game.start();
      Object.assign(game.state.grandma,{dir:direction,wait:0,runs:direction===1?2:3});
      game.step(.01);
      assert.equal(game.state.grandma.stage,'warning');
      assert.equal(game.state.grandma.mode,expectedAttack);
      assert.equal(game.state.grandma.x,direction===1?-90:1290);
    });
  }
}
test('returning to the same side can select a different attack',()=>{
  const values=[.1,.5,.1,.5,.9];const game=createGame(()=>values.shift());game.start();
  const attacks=[];
  for(let passage=0;passage<3;passage++) {
    game.state.grandma.wait=0;game.step(.01);
    attacks.push([game.state.grandma.dir,game.state.grandma.mode]);
    if(passage<2) {
      Object.assign(game.state.grandma,{stage:'running',x:game.state.grandma.dir===1?1319:-119});
      game.step(.1);
    }
  }
  assert.deepEqual(attacks,[[1,'run'],[-1,'run'],[1,'cane']]);
});
test('attack is selected once per passage and stays consistent with the warning',()=>{
  let calls=0;const game=createGame(()=>{calls++;return .9;});game.start();
  game.state.grandma.wait=0;game.step(.01);assert.equal(calls,1);
  game.step(.2);assert.equal(game.state.grandma.mode,'cane');assert.equal(calls,1);
  game.state.grandma.warning=0;game.step(.1);
  assert.equal(game.state.grandma.stage,'running');assert.equal(game.state.grandma.mode,'cane');assert.equal(calls,1);
});
