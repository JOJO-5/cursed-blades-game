import assert from 'node:assert/strict';
import {runtime} from './helpers/runtime.mjs';

const {run}=runtime(['scene','boss-combat','random-events','hero-skills','challenges','new-biomes','build-choices','weapon-branches','oath-relics','exploration','journey-shop','hero-journey','trial-contracts','trial-modes','blade-stance','boss-oaths','map-mechanisms','journey-consequences','treasure-extraction','journey-endings','salt-expedition']);
assert.equal(run('CONFIG.CAMPAIGN_TIERS.flat().length'),8,'Existing campaign saves and route graph do not change');
assert.equal(run('Game.getMenuLayout().expeditions.at(-1).id'),'salt');
run(`Game.selectedExpedition='salt';Game.state='menu';Game.startNewGame();Game.enemies=[];Game.pickups=[];`);
assert.equal(run('Game.levelData.theme'),'salt');
assert.equal(run('Game.campaignMode'),false);
assert.equal(run('Game.levelData.bossSpawnTime'),180);
assert.equal(run('Game.levelEncounters[0].id'),'saltBeacon');
assert.equal(run('Game.isCircleBlocked(Game.player.x,Game.player.y,Game.player.radius)'),false);
assert.ok(run('Game.mapData.props.length>=4'));
const original=run('JSON.stringify(Game.collisionProps)');

run('Game.levelTime=10.25;Game.player.y+=142;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateThemeHazards(.2)');
assert.equal(run('Game.getSaltFractures().warning'),true);
assert.equal(run('Game.getCurrentObjective().detail.includes("离开亮线")'),true);
assert.equal(run('Game.player.hp'),run('Game._hp'),'Warning is never damaging');
run('Game.levelTime=13;Game.updateThemeHazards(.1)');
assert.ok(run('Game.player.hp<Game._hp'),'Active strip causes real player damage');
run('Game.player.y-=142;Game.player.invuln=0;Game._hp=Game.player.hp;Game.updateThemeHazards(1)');
assert.equal(run('Game.player.hp'),run('Game._hp'),'Centre terrace is outside the active strip');
run('Game.levelTime=17;Game.player.y+=142;Game.updateThemeHazards(1)');
assert.equal(run('Game.player.hp'),run('Game._hp'),'Expired strip stops doing damage');
run('Game.levelTime=33;Game.player.y-=142');
assert.equal(run('Game.getSaltFractures().axis'),'vertical');
assert.equal(run('Game.getSaltFractures().lanes.every(z=>!BossCombat.hit(z,Game.player))'),true);
run('Game.player.x+=196;Game.updateThemeHazards(.1)');
assert.ok(run('Game.player.hp<Game._hp'),'Second cycle swaps dangerous axis');

run('Game.levelTime=36;Game.player.x=Game.levelEncounters[0].x;Game.player.y=Game.levelEncounters[0].y;Game.updateLevelEncounters(0)');
assert.equal(run('Game.levelEncounters[0].status'),'active');
assert.equal(run('Game.enemies.filter(e=>e.encounterId==="saltBeacon").length'),3);
run('Game.saveProgress();Game.loadAndContinue()');
assert.equal(run('Game.levelData.theme'),'salt');
assert.equal(run('Game.campaignMode'),false);
assert.equal(run('Game.levelEncounters[0].status'),'active');
assert.equal(run('Game.enemies.filter(e=>e.alive&&e.encounterId==="saltBeacon").length'),3);
assert.equal(run('JSON.stringify(Game.collisionProps)'),original,'Deterministic collision layout survives save/continue');
run('for (const e of Game.enemies.filter(e=>e.encounterId==="saltBeacon"))e.alive=false;Game.updateLevelEncounters(0);Game.updateLevelEncounters(0)');
assert.equal(run('Game.levelEncounters[0].status'),'complete');
assert.equal(run('Game.pickups.filter(p=>p.objectiveId==="saltBeacon").length'),1,'Optional encounter chest is once only');

assert.equal(run('BossCombat.profiles.saltColossus.join(",")'),'saltFault,saltFall');
assert.equal(run(`(()=>{
 const b=new Enemy('saltColossus',650,650,true);b.abilityDir=0;
 const p=Game.player, lane=BossCombat.make(b,p,'saltFault'), burst=BossCombat.make(b,p,'saltFall');
 return lane.length===3&&lane.every(z=>z.kind==='lane'&&z.warn>0)&&burst.length===3&&burst.every(z=>z.kind==='circle'&&z.warn>0);
})()`),true);
run('Game.bossDefeated=true;Game.startVictorySequence()');
assert.equal(run('Game.state'),'victory','Winning an independent expedition never transitions campaign');
assert.equal(run('Game.getSaltFractures()'),null);
run('Game.state="menu";Game.selectedExpedition="campaign";Game.startNewGame()');
assert.equal(run('Game.levelData.theme'),'village');
assert.equal(run('Game.getSaltFractures()'),null);
console.log('Salt expedition: menu entry, alternating hazards, optional encounter, persistence, boss signatures and isolated victory passed.');
