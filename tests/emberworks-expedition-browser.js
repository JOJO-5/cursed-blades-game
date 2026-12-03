async page=>{
 const checks=[],errors=[],screenshots=[],browser=page.context().browser();
 const check=(name,ok)=>{checks.push({name,passed:!!ok});if(!ok)throw Error(name);};
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.stack||String(e)));
  const point=async(x,y)=>p.evaluate(([x,y])=>{const b=Game.canvas.getBoundingClientRect();return{x:b.x+x*b.width/960,y:b.y+y*b.height/540};},[x,y]);
  const click=async r=>{const q=await point(r.x+r.w/2,r.y+r.h/2);if(mobile)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);};
  const story=async()=>{for(let i=0;i<10&&await p.evaluate(()=>Game.state==='story');i++){
   await p.waitForFunction(()=>Game.state!=='story'||Game.storyTimer>.31);
   if(mobile){const q=await point(480,290);await p.touchscreen.tap(q.x,q.y);}else await p.keyboard.press('Space');
   await p.waitForTimeout(70);
  }};
  const label=mobile?'portrait touch':'desktop';
  const shot=async(name)=>{const path='output/playwright/v120/emberworks-'+name+'.png';await p.screenshot({path});screenshots.push(path);};
  try{
   await p.goto(page.url());await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   const data=await p.evaluate(()=>{const l=Game.getMenuLayout(),v=l.visible,r=l.expeditions.find(x=>x.id==='emberworks');
     return {r,inside:r&&r.x>=v.x&&r.x+r.w<=v.x+v.w&&r.y+r.h<l.challenge.y};
   });
   check(label+' finds the Emberworks travel card',data.inside);
   await click(data.r);await p.waitForFunction(()=>Game.selectedExpedition==='emberworks');
   await click(await p.evaluate(()=>Game.getMenuLayout().start));
   await p.waitForFunction(()=>Game.state==='story'||Game.state==='playing');await story();
   await p.waitForFunction(()=>Game.state==='playing'&&Game.levelData?.theme==='emberworks');
   check(label+' enters the standalone map with generated art loaded',await p.evaluate(()=>{
    const all=['tiles/emberworks_floor','props/emberworks_furnace','props/emberworks_valve','props/emberworks_rubble','bosses/emberworks_guardian'];
    return !Game.campaignMode&&Game.mapData.props.filter(p=>p.type===all[1]).length===4&&all.every(k=>Assets.get(k)?.complete&&Assets.get(k)?.naturalWidth>0);
   }));
   if(mobile)continue;
   await p.evaluate(()=>{Game.levelTime=8;const q=Game.getEmberworksVent().vent;Game.player.x=q.x+Math.cos(q.angle)*80;Game.player.y=q.y+Math.sin(q.angle)*80;Game.camera.x=Game.player.x-480;Game.camera.y=Game.player.y-270;Game.player.invuln=0;Game._forgeHP=Game.player.hp;Game.updateThemeHazards(.1);});
   check('Cone warning is visible and non-damaging',await p.evaluate(()=>Game.getEmberworksVent().warning&&Game.player.hp===Game._forgeHP));
   await shot('warning');
   const hit=await p.evaluate(()=>{Game.levelTime=11;Game.updateThemeHazards(.1);return Game.player.hp<Game._forgeHP;});
   check('Live sector damages the player',hit);await shot('jet');
   const switched=await p.evaluate(()=>{const old=Game.getEmberworksVent().vent;Game.levelTime=29;const f=Game.getEmberworksVent();return f.active&&f.index===1&&f.vent.angle!==old.angle&&!BossCombat.hit(f.vent,Game.player);});
   check('East jet no longer hits the North lane',switched);
   await p.evaluate(()=>{Game.levelTime=29.1;Game.saveProgress();});
   await p.reload();await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   await click(await p.evaluate(()=>Game.getMenuLayout().continue));await p.waitForFunction(()=>Game.state==='playing'&&Game.levelData?.theme==='emberworks');
   check('Real Continue preserves the active vent',await p.evaluate(()=>Game.getEmberworksVent().index===1&&Game.getEmberworksVent().active));
   await p.evaluate(()=>{Game.levelTime=240.1;Game.enemies=[];Game.updatePhase(.1);});await story();
   check('Four-minute phase spawns the dedicated guardian with two real signature patterns',await p.evaluate(()=>{
    const boss=Game.enemies.find(e=>e.type==='emberworksGolem'&&e.isBoss);if(!boss)return false;
    // Bring the already-spawned actor into the frame for a reproducible art fixture.
    boss.x=Game.player.x+106;boss.y=Game.player.y-48;
    return boss.def.sprite==='bosses/emberworks_guardian'&&BossCombat.make(boss,Game.player,'emberBellows')[0].sweep&&BossCombat.make(boss,Game.player,'emberRings').length===2;
   }));
   await shot('guardian');
  }catch(e){return {passed:false,failure:String(e.stack||e),checks,errors,screenshots};}
  finally{await context.close();}
 }
 check('New expedition runs without JavaScript errors',errors.length===0);
 return {passed:true,checks,errors,screenshots};
}
