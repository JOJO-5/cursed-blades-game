import assert from 'node:assert/strict';
import {runtime} from './helpers/runtime.mjs';
const {run}=runtime(['scene','boss-combat','random-events','hero-skills','challenges','new-biomes','build-choices','weapon-branches','oath-relics','exploration','journey-shop','hero-journey','trial-contracts','trial-modes','blade-stance','boss-oaths','map-mechanisms']);
run('Game.runSeed=14;Game.resetMapMechanisms();Game.loadLevel("mine");Game.state="playing";Game.levelTime=30;Game.enemies=[];Game.player.x=Game.levelEncounters[0].x;Game.player.y=Game.levelEncounters[0].y;Game.updateLevelEncounters(0);Input._justPressed.KeyE=true;Game.updateLevelEncounters(0);');assert.equal(run('Game.levelEncounters[0].status'),'active','Seed 14: new mechanism cannot steal the existing escort cart interaction');assert.equal(run('Game.mapMechanism.charges'),2,'Original escort must not consume the new cart charge');
assert.equal(run('Game.mechanismConflictsWithSites(Game.mapMechanism)'),false,'Full track and both endpoints avoid old objective interaction zones');
run('Game.levelEncounters[0].status="ready";Game.enemies=[];Game.mapMechanism.x=Game.levelEncounters[0].x-28;Game.mapMechanism.y=Game.levelEncounters[0].y+32;Game.mapMechanism.angle=Math.PI/2;Game.mapMechanism.distance=0;');assert.equal(run('Game.getCurrentObjective().site.id'),'cart','Legacy nearby tracks display the actual existing objective');run('Input._justPressed.KeyE=true;Game.updateLevelEncounters(0);');assert.equal(run('Game.levelEncounters[0].status'),'active','Legacy overlap input follows the displayed objective');assert.equal(run('Game.mapMechanism.charges'),2);
for(const theme of ['village','mine'])for(const seed of [11,22,33,44,55]){run(`Game.runSeed=${seed};Game.resetMapMechanisms();Game.loadLevel(${JSON.stringify(theme)});`);assert.ok(run('!!Game.mapMechanism'),`${theme}/${seed}: a usable mechanism exists`);assert.ok(run('Game.isMechanismPathSafe(Game.mapMechanism)'),`${theme}/${seed}: path includes body clearance`);}
run('Game.resetMapMechanisms();Game.loadLevel("village");Game.state="playing";Game.enemies=[];Game.player.invuln=999;Game.player.x=Game.mapMechanism.x;Game.player.y=Game.mapMechanism.y;');
assert.equal(run('Game.activateMapMechanism()'),true);assert.equal(run('Game.mapMechanism.charges'),1);
run('Game._m=Game.mapMechanism;Game._target=new Enemy("skeleton",Game._m.x+Math.cos(Game._m.angle)*70,Game._m.y+Math.sin(Game._m.angle)*70);Game._target.hp=10000;Game.enemies=[Game._target];Game._before=Game._target.hp;Game.updateMapMechanism(.9);');assert.equal(run('Game._target.hp'),run('Game._before'),'Warning does not damage enemies');
run('Game.updateMapMechanism(.2);Game.updateMapMechanism(.1);');assert.ok(run('Game._target.hp<Game._before'),'Oil deals actual fire damage after warning');assert.equal(run('Game.bladeStance.charge'),0,'Mechanism damage does not create primary blade charge');
run('Game.player.x=Game._target.x;Game.player.y=Game._target.y;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateMapMechanism(.4);');assert.ok(run('Game.player.hp<Game._hp'),'Oil also damages player in the actual lane');
run('Game.state="paused";Game._timer=Game.mapMechanism.timer;Game.updateMapMechanism(2);');assert.equal(run('Game.mapMechanism.timer'),run('Game._timer'),'Paused mechanism freezes');
run('Game.state="playing";Game.saveProgress();Game._saved=JSON.stringify(Game.mapMechanism);Game.loadAndContinue();');assert.equal(run('JSON.stringify(Game.mapMechanism)'),run('Game._saved'),'Burning lane and remaining use restore exactly');
run('Game.state="playing";Game.updateMapMechanism(5);Game.player.x=Game.mapMechanism.x;Game.player.y=Game.mapMechanism.y;');assert.equal(run('Game.activateMapMechanism()'),true);run('Game.updateMapMechanism(1);Game.updateMapMechanism(5);');assert.equal(run('Game.activateMapMechanism()'),false,'Two uses are finite');
run('Game.loadLevel("mine");Game.state="playing";Game.player.invuln=999;Game.player.x=Game.mapMechanism.x;Game.player.y=Game.mapMechanism.y;');assert.equal(run('Game.activateMapMechanism()'),true);
run('Game._cart=Game.mapMechanism;Game._target2=new Enemy("skeleton",Game._cart.x+Math.cos(Game._cart.angle)*80,Game._cart.y+Math.sin(Game._cart.angle)*80);Game._target2.hp=10000;Game.enemies=[Game._target2];Game._before2=Game._target2.hp;Game.updateMapMechanism(1.1);Game.updateMapMechanism(.8);');assert.ok(run('Game._target2.hp<Game._before2'),'Moving cart performs swept actual damage');assert.ok(run('Game.mapMechanism.distance>0'),'Cart moves along its generated track');
run('Game._pos=Game.mechanismPosition();Game.player.x=Game._pos.x;Game.player.y=Game._pos.y;Game.resolvePropCollision(Game.player);');assert.ok(run('dist(Game.player.x,Game.player.y,Game._pos.x,Game._pos.y)>=Game.player.radius+25'),'Cart has real body collision');
run('Game.updateMapMechanism(5);Game._outward=Game.mapMechanism.distance;Game.player.x=Game.mechanismPosition().x;Game.player.y=Game.mechanismPosition().y;Game.activateMapMechanism();Game.updateMapMechanism(1.1);Game.updateMapMechanism(.4);');assert.ok(run('Game.mapMechanism.distance<Game._outward'),'Second launch travels back along the same safe track');
run('Game.loadLevel("frost");');assert.equal(run('Game.mapMechanism'),null,'Unimplemented map mechanisms are not falsely claimed');
run('Game.resetMapMechanisms();Game.loadLevel("mine");Game.state="playing";Game.player.invuln=999;Game.player.x=Game.mapMechanism.x;Game.player.y=Game.mapMechanism.y;Input._justPressed.KeyE=true;Game.updateLevelEncounters(0);');assert.equal(run('Game.mapMechanism.phase'),'warning','E activates the real nearby mechanism');assert.equal(run('Input._justPressed.KeyE'),undefined,'Interaction consumes the key before unrelated objectives');
run('Game._fresh=Game.mapMechanism;Game.enemies=[new Enemy("skeleton",Game._fresh.x+Math.cos(Game._fresh.angle)*80,Game._fresh.y+Math.sin(Game._fresh.angle)*80)];Game.enemies[0].hp=1000;Game.updateMapMechanism(1.1);Game.updateMapMechanism(.5);Game.saveProgress();Game.loadAndContinue();Game.state="playing";Game._reloadHp=Game.enemies[0].hp;Game.updateMapMechanism(.05);');assert.equal(run('Game.enemies[0].hp'),run('Game._reloadHp'),'Cart reload remaps hit identities and cannot hit the same enemy twice');
// Exercise the alternate tactic using the real objective and KeyE path.
run('Game.runSeed=22;Game.resetMapMechanisms();Game.loadLevel("village");Game.state="playing";Game.enemies=[];Game._oil=Game.mapMechanism;Game._end=Game.mechanismControls()[1];Game.player.x=Game._end.x;Game.player.y=Game._end.y;');
assert.ok(run('dist(Game.player.x,Game.player.y,Game._oil.x,Game._oil.y)>85'),'Second control is outside the original activation range');
assert.equal(run('Game.getCurrentObjective().site.x'),run('Game._end.x'),'The visible action follows the closest control');
assert.equal(run('Game.getCurrentObjective().action'),true,'Far lever shows a real action');
run('Input._justPressed.KeyE=true;Game.updateLevelEncounters(0);Game.updateMapMechanism(.25);');
assert.equal(run('Game._oil.charges'),1,'Far lever shares the same two-use budget');
assert.match(run('Game.getCurrentObjective().detail'),/0\.8 秒.*两侧闪避/,'Warning contains a live countdown and escape direction');
run('Game._foe=new Enemy("skeleton",Game._oil.x+Math.cos(Game._oil.angle)*60,Game._oil.y+Math.sin(Game._oil.angle)*60);Game._foe.hp=1000;Game.enemies=[Game._foe];Game.player.x=Game._end.x-Math.sin(Game._oil.angle)*55;Game.player.y=Game._end.y+Math.cos(Game._oil.angle)*55;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateMapMechanism(.85);');
assert.equal(run('Game.player.hp'),run('Game._hp'),'The player can sidestep from the end of the lane');
assert.ok(run('Game._foe.hp<1000'),'An enemy lured into the lane is hit');
run('Game.updateMapMechanism(5);Game.player.x=Game._oil.x;Game.player.y=Game._oil.y;Input._justPressed.KeyE=true;Game.updateLevelEncounters(0);');
assert.equal(run('Game._oil.charges'),0,'The other end can spend the same last use');
run('Game.updateMapMechanism(1);Game.updateMapMechanism(5);Game.player.x=Game._end.x;Game.player.y=Game._end.y;');
assert.equal(run('Game.activateMapMechanism()'),false,'Neither lever can bypass depletion');
console.log('Two map mechanisms: safe tracks, warnings, actual fire/swept damage, finite uses, collision and pause/resume passed.');

// The first opportunity on three recorded seeds is neither within arm's reach nor off across the map.
for(const seed of [1508756695,896233058,794011127]){
 run(`Game.runSeed=${seed};Game.resetMapMechanisms();Game.loadLevel("village");Game.state="playing";`);
 assert.ok(run(`(()=>{
  const p=Game.player,s=Game.mapMechanism,q=Game.nearestMechanismControl(),u=Math.cos(s.angle),v=Math.sin(s.angle);
  const t=clamp((p.x-s.x)*u+(p.y-s.y)*v,0,s.length);
  return dist(p.x,p.y,s.x+t*u,s.y+t*v)>=110&&dist(p.x,p.y,q.x,q.y)<=360;
 })()`),`Opening seed ${seed}: both walk-up distance and spawn clearance are satisfied`);
 assert.equal(run('Game.getCurrentObjective().site.id'),'camp','The passive cue never replaces the camp objective');
 assert.equal(run('Game.mapMechanism.charges'),2,'Showing the cue does not spend a use');
 assert.ok(run('Game.getOilDiscoveryCue()'),'An idle, reachable oil cue is visible');
 run('Game.state="paused"');assert.equal(run('Game.getOilDiscoveryCue()'),null);
 run('Game.state="playing";Game.bossSpawned=true');assert.equal(run('Game.getOilDiscoveryCue()'),null);
 run('Game.bossSpawned=false;Game.mapMechanism.charges=0');assert.equal(run('Game.getOilDiscoveryCue()'),null);
}
console.log('Village opening cue: reachable safe spacing, main-objective priority and state gating passed.');
