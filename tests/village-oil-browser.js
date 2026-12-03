async page=>{
 const url=page.url(),checks=[],errors=[],screenshots=[];
 const check=(name,ok)=>{checks.push({name,passed:!!ok});if(!ok)throw Error(name);};
 for(const mobile of [false,true]){
  const kind=mobile?'touch':'keyboard';
  const ctx=await page.context().browser().newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  try{
   await p.goto(url);
   await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   await p.evaluate(()=>{
    Game.startNewGame();Game.runSeed=22;Game.resetMapMechanisms();Game.loadLevel('village');
    Game.state='playing';Game.levelTime=25;Game.enemies=[];Game.pickups=[];Game.spawnTimer=999;
    const s=Game.mapMechanism,end=Game.mechanismControls()[1];
    Game.player.x=end.x;Game.player.y=end.y;Game.player.invuln=0;
    const e=new Enemy('skeleton',s.x+Math.cos(s.angle)*65,s.y+Math.sin(s.angle)*65);
    e.hp=1000;e.update=()=>{};Game.enemies.push(e);Game.player.weapons.forEach(w=>{w.update=()=>{};});
    Game._oilTest={end,e,hp:Game.player.hp};
   });
   await p.waitForFunction(()=>Game.getCurrentObjective()?.site?.id==='mechanism-oil'&&Game.getCurrentObjective().action);
   check(kind+' sees alternate control outside old interaction radius',await p.evaluate(()=>{
    const s=Game.mapMechanism,o=Game.getCurrentObjective();
    return dist(Game.player.x,Game.player.y,s.x,s.y)>85&&Math.abs(o.site.x-Game._oilTest.end.x)<.001;
   }));
   if(!mobile)await p.keyboard.press('KeyE');
   else {
    const q=await p.evaluate(()=>{
     const r=Game.getEncounterActionButton(),b=Game.canvas.getBoundingClientRect(),x=r.x+r.w/2,y=r.y+r.h/2;
     return Game._rotate90?{x:b.x+(1-y/540)*b.width,y:b.y+x/960*b.height}:{x:b.x+x/960*b.width,y:b.y+y/540*b.height};
    });
    await p.touchscreen.tap(q.x,q.y);
   }
   await p.waitForFunction(()=>Game.mapMechanism.phase==='warning');
   check(kind+' starts countdown and spends one shared use',await p.evaluate(()=>Game.mapMechanism.charges===1&&/秒.*两侧闪避/.test(Game.getCurrentObjective()?.detail)));
   await p.evaluate(()=>{
    const s=Game.mapMechanism,end=Game._oilTest.end;
    Game.player.x=end.x-Math.sin(s.angle)*55;Game.player.y=end.y+Math.cos(s.angle)*55;
   });
   await p.waitForFunction(()=>Game.mapMechanism.phase==='active'&&Game._oilTest.e.hp<1000);
   check(kind+' oil hits enemy while the player outside the lane stays safe',await p.evaluate(()=>Game.player.hp===Game._oilTest.hp));
   const screenshot='output/playwright/v120/village-oil-'+kind+'.png';
   await p.screenshot({path:screenshot});screenshots.push(screenshot);
   await p.waitForFunction(()=>Game.mapMechanism.phase==='idle');
   check(kind+' original and alternate ends use the same remaining charge',await p.evaluate(()=>{
    const s=Game.mapMechanism;
    Game.player.x=s.x;Game.player.y=s.y;
    return Game.getCurrentObjective()?.action&&Game.activateMapMechanism()&&s.charges===0;
   }));
  }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots};}finally{await ctx.close();}
 }
 check('No village oil rendering or input errors',errors.length===0);
 return {passed:true,checks,errors,screenshots};
}
