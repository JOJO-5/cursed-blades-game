async page=>{
 const browser=page.context().browser(),checks=[],errors=[],screenshots=[];
 const check=(name,ok)=>{checks.push({name,passed:!!ok});if(!ok)throw Error(name);};
 for(const [tag,width,height,touch,rotate] of [['phone',390,844,true,false],['compact',320,640,true,false],['rotated',390,844,true,true],['desktop',1280,720,false,false]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(String(e)));
  const tap=async r=>{
   const q=await p.evaluate(r=>{const b=Game.canvas.getBoundingClientRect(),x=r.x+r.w/2,y=r.y+r.h/2;
    return Game._rotate90?{x:b.x+(1-y/540)*b.width,y:b.y+x/960*b.height}:{x:b.x+x/960*b.width,y:b.y+y/540*b.height};},r);
   if(touch)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);
  };
  try{
   await p.goto(page.url(),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   await p.evaluate(()=>{
    Game.selectedCharacter='warden';Game.startNewGame();Game.runSeed=1508756695;Game.resetMapMechanisms();Game.loadLevel('village');
    Game.state='playing';Game.enemies=[];Game.pickups=[];Game.spawnTimer=999;
   });
   if(rotate){await tap(await p.evaluate(()=>Game.getRotateButtonRect()));await p.waitForFunction(()=>Game._rotate90);}
   check(tag+' slots are inside viewport and separated at 22 weapons',await p.evaluate(()=>{
    const v=Game.getVisibleCanvasRect(),p=Game.getPauseButtonRect(),q=Game.getHeroSkillButton(),s=Game.getBladeStanceButtons(),
     r=Game.getCombatRack(22),obj=Game.getObjectiveLayout(),a=Game.getEncounterActionButton(),boxes=[p,q,...s,r,obj];
    if(Game.canShowRotateButton())boxes.push(Game.getRotateButtonRect());
    const within=t=>t.x>=v.x&&t.y>=v.y&&t.x+t.w<=v.x+v.w+.01&&t.y+t.h<=v.y+v.h+.01;
    const hits=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
    return boxes.every(within)&&boxes.every((a,i)=>boxes.slice(i+1).every(b=>!hits(a,b)))&&within(a)&&r.overflow>0&&r.shown+1===r.slots;
   }));
   if(tag==='phone'||tag==='desktop'){
    const file='output/playwright/v120/hud-'+tag+'.png';await p.screenshot({path:file});screenshots.push(file);
   }
   await tap(await p.evaluate(()=>Game.getPauseButtonRect()));await p.waitForFunction(()=>Game.state==='paused');
   check(tag+' pause and resume still match the displayed controls',await p.evaluate(()=>Game.state==='paused'));
   await p.keyboard.press('Escape');await p.waitForFunction(()=>Game.state==='playing');
   await tap(await p.evaluate(()=>Game.getHeroSkillButton()));await p.waitForFunction(()=>Game.player.activeSkill.used===1);
   await p.evaluate(()=>{Game.bladeStance.charge=40;});
   await tap(await p.evaluate(()=>Game.getBladeStanceButtons()[0]));
   await p.waitForFunction(()=>Game.bladeStance.mode==='outward');
   check(tag+' skill and charged stance still use their real controls',await p.evaluate(()=>Game.player.activeSkill.used===1&&Game.bladeStance.charge<40));
  }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots};}
  finally{await ctx.close();}
 }
 check('No HUD drawing or interaction errors',errors.length===0);
 return {passed:true,checks,errors,screenshots};
}
