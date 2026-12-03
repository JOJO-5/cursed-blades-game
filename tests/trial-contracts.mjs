import assert from 'node:assert/strict';
import {runtime} from './helpers/runtime.mjs';
const {run,ctx}=runtime(['boss-combat','random-events','hero-skills','challenges','new-biomes','build-choices','weapon-branches','oath-relics','exploration','journey-shop','hero-journey','trial-contracts']);
assert.equal(run('Game.selectTrialContract("relentless")'),false,'Contracts require a campaign clear');
run('Game.meta.campaignClears=1;Game.state="menu"');
assert.equal(run('Game.selectTrialContract("relentless")'),true);
assert.equal(run('Game.selectTrialContract("pursuit")'),true);
run('Game.startNewGame();Game.state="playing";const contractBoss=new Enemy("boss",Game.player.x+200,Game.player.y);contractBoss.bossState="idle";contractBoss.abilityTimer=1;Game.enemies=[contractBoss];contractBoss.update(.3)');
assert.ok(run('contractBoss.abilityTimer<.7'),'Boss contract actually accelerates attack recovery');
run('Game.enemies=[];Game.updateTrialContracts(50.1)');assert.equal(run('Game.enemies.filter(e=>e.contractHunter).length'),1);
run('Game.updateTrialContracts(50.1);Game.updateTrialContracts(50.1)');assert.equal(run('Game.enemies.filter(e=>e.contractHunter).length'),2,'Pursuit is bounded');
run('Game.saveProgress();Game.loadAndContinue()');assert.equal(run('Game.enemies.filter(e=>e.contractHunter).length'),2,'Continue retains actual hunters');
run('Game.runContracts=["scarcity"];Game.state="routeChoice";Game.bossDefeated=true;Game.runCoins=100;Game.openJourneyShop("camp")');
assert.equal(run('Game.buyJourneyOffer(1)'),true);const coins=run('Game.runCoins');assert.equal(run('Game.buyJourneyOffer(0)'),false);assert.equal(run('Game.runCoins'),coins,'Second shop purchase cannot charge');
run('Game.runContracts=["deadline"];Game.loadLevel("village");Game.state="playing";Game.levelTime=65;const deadlineSite=Game.exploration.sites[0];deadlineSite.status="ready";Game.player.x=deadlineSite.x;Game.player.y=deadlineSite.y;Game.startExplorationSite(deadlineSite);Game.levelTime=deadlineSite.deadline+1;Game.updateExploration(.1)');
assert.equal(run('deadlineSite.status'),'expired');assert.equal(run('Game.state'),'playing','Contract deadline does not end normal journey');
run('Game.runContracts=[];Game.enemies=[];const protector=new Enemy("corrupted_knight",Game.player.x+100,Game.player.y);const protectedEnemy=new Enemy("skeleton",Game.player.x+120,Game.player.y);protectedEnemy.hp=protectedEnemy.maxHp=1000;Game.assignEliteAffix(protector,"guardian");Game.enemies=[protector,protectedEnemy];protectedEnemy.takeDamage(100,false,0,Game.player.x,Game.player.y)');
assert.equal(run('protectedEnemy.hp'),935,'Guardian reduces real nearby ordinary enemy damage');
run('protector.alive=false;protectedEnemy.takeDamage(100,false,0,Game.player.x,Game.player.y)');assert.equal(run('protectedEnemy.hp'),835);
// This checks the charge on a clear path, not whether a random village prop blocks it.
const clearHunterLane=run(`(()=>{
 const r=CONFIG.ENEMIES.corrupted_knight.radius,w=Game.levelData.mapW*CONFIG.TILE_SIZE;
 return Game.getExplorationReachable().find(p=>p.x+200+r<w&&
  Array.from({length:21},(_,i)=>i*10).every(dx=>!Game.isCircleBlocked(p.x+dx,p.y,r)));
})()`);
assert.ok(clearHunterLane,'The generated village has a clear lane for the hunter fixture');
run(`Game.player.x=${clearHunterLane.x};Game.player.y=${clearHunterLane.y};Game.player.isMoving=false;
 const hunter=new Enemy("corrupted_knight",Game.player.x+200,Game.player.y);
 Game.assignEliteAffix(hunter,"hunter");Game.enemies=[hunter];hunter.affix.timer=0;
 const hunterX=hunter.x,hunterY=hunter.y;hunter.update(.1);const hunterAngle=hunter.affix.angle`);
assert.ok(run('hunter.affix.warn>0'));assert.equal(run('hunter.x'),run('hunterX'),'Hunter visibly warns before moving');
// Change the target after the warning; the attack must keep the direction it already showed.
run('Game.player.y+=80;hunter.update(.7);hunter.update(.1)');
assert.ok(run('hunter.x<hunterX && Math.abs(hunter.y-hunterY)<1e-6 && hunter.affix.angle===hunterAngle'),
 'Hunter charges along locked prediction, not the player’s new position');
run('Game.loadLevel("village");Game.state="playing";const theftSite=Game.exploration.sites[0];theftSite.status="active";theftSite.progress=4;const thief=new Enemy("corrupted_knight",theftSite.x+50,theftSite.y);Game.assignEliteAffix(thief,"thief");Game.enemies=[thief];Game.updateEliteAffix(thief,1)');
assert.ok(run('theftSite.progress<4'));run('thief.takeDamage(99999,false,0,Game.player.x,Game.player.y)');assert.equal(run('theftSite.progress'),4,'Killing thief returns exactly stolen progress');
run('const mirrorPoint=Game.getExplorationReachable().find(p=>!Game.isCircleBlocked(p.x+75,p.y,14));const mirror=new Enemy("corrupted_knight",mirrorPoint.x,mirrorPoint.y);Game.assignEliteAffix(mirror,"mirror");Game.enemies=[mirror];Game.player.invuln=0;Game.player.activeSkill.active=0;Game.player.x=mirror.x+75;Game.player.y=mirror.y;const mirrorHp=Game.player.hp;mirror.affix.angle=0;Game.updateEliteAffix(mirror,.001)');
assert.ok(run('Game.player.hp<mirrorHp'),'Mirror orbit applies real, finite damage');
run('Game.saveProgress();Game.loadAndContinue()');assert.equal(run('Game.enemies.find(e=>e.affix?.id==="mirror").affix.weaponId'),'sword');
run('Game.state="paused";const clock=Game.trialContracts.hunterTimer;Game.updateTrialContracts(10)');assert.equal(run('Game.trialContracts.hunterTimer'),run('clock'));
run('Game.loadLevel("hell");Game.runContracts=["deadline"];Game.state="playing";Game.levelTime=65;const vaultSite=Game.exploration.sites[0];vaultSite.status="ready";Game.player.x=vaultSite.x;Game.player.y=vaultSite.y;Game.startExplorationSite(vaultSite);Game.chooseVaultRisk(true)');assert.equal(run('vaultSite.deadline'),100,'Vault risk choice honors same contract deadline');
run('Game.state="playing";const burningHunter=new Enemy("corrupted_knight",Game.player.x+100,Game.player.y);Game.assignEliteAffix(burningHunter,"hunter");burningHunter.affix.warn=.6;burningHunter.applyStatusEffect("burn",2,20);const burningHp=burningHunter.hp;Game.enemies=[burningHunter];burningHunter.update(.3)');assert.ok(run('burningHunter.hp<burningHp'),'Hunter warning does not grant immunity to periodic status damage');
run('Game.runSeed=12;Game.loadLevel("village");Game.state="playing";Game.enemies=[];Game.spawnContractHunter();Game.spawnContractHunter();');
assert.equal(run('Game.enemies.filter(e=>e.contractHunter).length'),2);
assert.ok(run('Game.enemies.filter(e=>e.contractHunter).every(e=>!Game.isCircleBlocked(e.x,e.y,e.radius))'),'Seed 12 hunters must fit their actual 28-unit body radius');
run('Game.saveProgress();Game.loadAndContinue();');assert.equal(run('Game.enemies.filter(e=>e.contractHunter).length'),2,'Boundary hunters survive exact geometry reload');
console.log('Composable contracts, actual elite attacks, theft return, purchase limits and persisted hunters passed.');
