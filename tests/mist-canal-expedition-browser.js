async page=>{
 const browser=page.context().browser(), checks=[], errors=[], screenshots=[];
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile}),p=await context.newPage();
  p.on('pageerror',e=>errors.push(String(e)));
  const label=mobile?'portrait':'desktop';
  const click=async r=>{
   const q=await p.evaluate(r=>{const b=Game.canvas.getBoundingClientRect();return{x:b.x+(r.x+r.w/2)/960*b.width,y:b.y+(r.y+r.h/2)/540*b.height};},r);
   if(mobile)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);
  };
  const story=async()=>{
   for(let i=0;i<12&&await p.evaluate(()=>Game.state==='story');i++){
    await p.waitForFunction(()=>Game.state!=='story'||Game.storyTimer>.31);
    if(mobile)await click({x:475,y:270,w:10,h:20});else await p.keyboard.press('Space');
    await p.waitForTimeout(70);
   }
  };
  const shot=async token=>{const path='output/playwright/v120/mist-canal-'+token+'.png';await p.screenshot({path});screenshots.push(path);};
  try{
   await p.goto(page.url(),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   const rect=await p.evaluate(()=>Game.getMenuLayout().expeditions.find(r=>r.id==='mistcanal'));
   await click(rect);await p.waitForFunction(()=>Game.selectedExpedition==='mistcanal');
   await click(await p.evaluate(()=>Game.getMenuLayout().start));await p.waitForFunction(()=>['playing','story'].includes(Game.state));await story();
   check(label+' menu enters Mist Canal',await p.evaluate(()=>Game.state==='playing'&&Game.levelData.theme==='mistcanal'&&!Game.campaignMode));
   check(label+' all custom terrain and atlas pieces are loaded',await p.evaluate(()=>['tiles/mist_canal_quay',...['beacon','arch','crane','cargo','refuge','reeds'].map(x=>'props/mist_canal_'+x)].every(id=>Assets.get(id)?.complete&&Assets.get(id).width)));
   await p.evaluate(()=>{Game.levelTime=9.2;const z=Game.getMistCanalTide(),p=Game.player;p.x=z.shelter.x;p.y=z.shelter.y;p.invuln=0;Game.mhp=p.hp;Game.updateThemeHazards(1);});
   check(label+' refuge inside active tide is dry',await p.evaluate(()=>Game.getMistCanalTide().active&&Game.player.hp===Game.mhp&&Game.environmentSpeedMult===1));
   if(mobile){await shot('portrait');continue;}
   await shot('high-tide');
   await p.evaluate(()=>{const z=Game.getMistCanalTide(),p=Game.player;p.x=z.x;p.y=z.y+100;p.invuln=0;Game.updateThemeHazards(.1);});
   check('Actual exposed water damages and slows',await p.evaluate(()=>Game.player.hp<Game.mhp&&Game.environmentSpeedMult<1));
   await p.evaluate(()=>{Game.levelTime=29;Game.saveProgress();});
   await p.reload();await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});await click(await p.evaluate(()=>Game.getMenuLayout().continue));
   await p.waitForFunction(()=>Game.state==='playing'&&Game.levelData.theme==='mistcanal');
   check('Continue restores the correct rotating tide',await p.evaluate(()=>Game.getMistCanalTide().index===1&&Game.getMistCanalTide().active));
   await p.evaluate(()=>{Game.levelTime=195.2;Game.enemies=[];Game.updatePhase(.1);});await story();
   check('Boss phase activates real unique ability patterns',await p.evaluate(()=>{const b=Game.enemies.find(e=>e.type==='mistCanalWarden');return !!b&&BossCombat.profiles.mistCanalWarden.every(a=>BossCombat.make(b,Game.player,a).length===2);}));
  }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots};}finally{await context.close();}
 }
 check('Zero browser script errors',errors.length===0);return {passed:true,checks,errors,screenshots};
}
