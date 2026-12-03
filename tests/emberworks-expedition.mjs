import assert from 'node:assert/strict';
import {runtime} from './helpers/runtime.mjs';

const {run}=runtime(['scene','boss-combat','random-events','hero-skills','challenges','new-biomes','build-choices','weapon-branches','oath-relics','exploration','journey-shop','hero-journey','trial-contracts','trial-modes','blade-stance','boss-oaths','map-mechanisms','journey-consequences','treasure-extraction','journey-endings','salt-expedition','emberworks-expedition']);
assert.equal(run('CONFIG.CAMPAIGN_TIERS.flat().length'),8,'Expedition adds no campaign save or route changes');
run(`Game.selectedExpedition='emberworks';Game.state='menu';Game.startNewGame();Game.enemies=[];Game.pickups=[];`);
assert.equal(run('Game.levelData.theme'),'emberworks');
assert.equal(run('Game.campaignMode'),false);
assert.equal(run('Game.levelData.bossSpawnTime'),240);
assert.equal(run('Game.levelEncounters[0].id'),'emberworksValve');
assert.equal(run('Game.isCircleBlocked(Game.player.x,Game.player.y,Game.player.radius)'),false);
assert.equal(run('Game.mapData.props.filter(p=>p.type==="props/emberworks_furnace").length'),4);
const original=run('JSON.stringify(Game.collisionProps)');

run(`Game.levelTime=8;const s=Game.getEmberworksVent().vent;Game.player.x=s.x+Math.cos(s.angle)*85;Game.player.y=s.y+Math.sin(s.angle)*85;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateThemeHazards(.2)`);
assert.equal(run('Game.getEmberworksVent().index'),0);
assert.equal(run('Game.getEmberworksVent().warning'),true);
assert.match(run('Game.getCurrentObjective().detail'),/向两侧撤离/);
assert.equal(run('Game.player.hp'),run('Game._hp'),'Warning does not damage');
run('Game.levelTime=11;Game.updateThemeHazards(.1)');
assert.ok(run('Game.player.hp<Game._hp'),'Visible sector does real damage');
run('Game.player.y-=30;Game.player.x+=175;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateThemeHazards(1)');
assert.equal(run('Game.player.hp'),run('Game._hp'),'Side outside cone is safe');
run('Game.levelTime=14.5;Game.player.x-=175;Game.player.y+=30;Game.updateThemeHazards(1)');
assert.equal(run('Game.player.hp'),run('Game._hp'),'Cooldown is quiet');
assert.equal(run('Game.getEmberworksVent().cooldown'),true);
run('Game.levelTime=29;Game.player.x+=35;Game.updateThemeHazards(1)');
assert.equal(run('Game.getEmberworksVent().index'),1);
assert.equal(run('Game.player.hp'),run('Game._hp'),'Next vent rotates, the old sector is now safe');

run(`Game.levelTime=31;Game.player.x=Game.levelEncounters[0].x;Game.player.y=Game.levelEncounters[0].y;Game.updateLevelEncounters(0)`);
assert.equal(run('Game.levelEncounters[0].status'),'active');
assert.equal(run('Game.enemies.filter(e=>e.encounterId==="emberworksValve").length'),3);
run('Game.saveProgress();Game.loadAndContinue()');
assert.equal(run('Game.levelData.theme'),'emberworks');
assert.equal(run('Game.levelEncounters[0].status'),'active');
assert.equal(run('Game.enemies.filter(e=>e.alive&&e.encounterId==="emberworksValve").length'),3);
assert.equal(run('JSON.stringify(Game.collisionProps)'),original);
run('for (const e of Game.enemies.filter(e=>e.encounterId==="emberworksValve"))e.alive=false;Game.updateLevelEncounters(0);Game.updateLevelEncounters(0)');
assert.equal(run('Game.levelEncounters[0].status'),'complete');
assert.equal(run('Game.pickups.filter(p=>p.objectiveId==="emberworksValve").length'),1);
assert.equal(run(`(()=>{
 const site=Game.levelEncounters[0],cx=Game.levelData.mapW*24,cy=Game.levelData.mapH*24;
 const i=site.y<cy-100?0:site.x>cx+100?1:site.y>cy+100?2:3;
 Game.levelTime=i*18+11;Game.player.x=site.x;Game.player.y=site.y;Game.player.invuln=0;
 const hp=Game.player.hp;
 if(!BossCombat.hit(Game.getEmberworksVent().vent,Game.player))return false;
 Game.updateThemeHazards(1);
 return Game.player.hp===hp;
})()`),true,'A cleared coolant valve protects a player inside the active sector');

assert.equal(run('BossCombat.profiles.emberworksGolem.join(",")'),'emberBellows,emberRings');
assert.equal(run(`(()=>{
 const b=new Enemy('emberworksGolem',690,590,true);b.abilityDir=0;
 const p=Game.player, sweep=BossCombat.make(b,p,'emberBellows'), rings=BossCombat.make(b,p,'emberRings');
 return sweep.length===1&&sweep[0].sweep&&rings.length===2&&rings[0].kind==='circle'&&rings[1].expand&&rings[1].warn>rings[0].warn&&!!rings[0].safe;
})()`),true);
run('Game.bossDefeated=true;Game.startVictorySequence()');
assert.equal(run('Game.state'),'victory');
assert.equal(run('Game.getEmberworksVent()'),null);
run('Game.state="menu";Game.selectedExpedition="campaign";Game.startNewGame()');
assert.equal(run('Game.levelData.theme'),'village');
assert.equal(run('Game.getEmberworksVent()'),null);
console.log('Emberworks expedition: rotating sectors, valve shelter/reward, persistence, boss signatures, isolated victory and campaign compatibility.');
