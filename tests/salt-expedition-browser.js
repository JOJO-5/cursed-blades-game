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
  const shot=async(name)=>{const path='output/playwright/v120/salt-'+name+'.png';await p.screenshot({path});screenshots.push(path);};
  try{
   await p.goto(page.url());await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   const data=await p.evaluate(()=>{const l=Game.getMenuLayout(),v=l.visible,all=l.expeditions;
    return {rect:all.find(x=>x.id==='salt'),inside:all.every(r=>r.x>=v.x&&r.y>=v.y&&r.x+r.w<=v.x+v.w&&r.y+r.h<(l.challenge||l.start).y),
     separate:all.every((r,i)=>all.slice(i+1).every(q=>r.x+r.w<=q.x||q.x+q.w<=r.x||r.y+r.h<=q.y||q.y+q.h<=r.y))};});
   check(label+' has a visible non-overlapping expedition menu',data.inside&&data.separate);
   await click(data.rect);await p.waitForFunction(()=>Game.selectedExpedition==='salt');
   await click(await p.evaluate(()=>Game.getMenuLayout().start));await p.waitForFunction(()=>Game.state==='story'||Game.state==='playing');await story();
   check(label+' reaches salt gameplay through the real menu',await p.evaluate(()=>Game.state==='playing'&&Game.levelData.theme==='salt'&&!Game.campaignMode&&Game.mapData.props.length>=4));
   check(label+' has the dedicated salt tile, objective and map props loaded',await p.evaluate(()=>{
    const source=['tiles/salt_bed_v260','props/salt_survey_sextant_v260',...Game.mapData.props.map(x=>x.type)];
    return Game.mapData.props.every(x=>x.type.startsWith('props/salt_'))&&source.every(key=>{
     const art=Assets.get(key);return art?.complete&&art.width>0&&art.height>0;
    });
   }));
   if(mobile){await shot('mobile-art');continue;}
   await shot('entry-art');
   // Advance the clock directly for the long phases; the menu and continue inputs above are real.
   const edges=await p.evaluate(()=>{
    Game.levelTime=10.1;const z=Game.getSaltFractures().lanes[1];
    Game.player.x=z.x+z.r*.48;Game.player.y=z.y;Game.player.invuln=0;Game._saltHP=Game.player.hp;
    Game.updateThemeHazards(.1);
    return Game.getSaltFractures().warning&&Game.player.hp===Game._saltHP;
   });
   check('Warning renders before it does damage',edges);await shot('warning');
   check('Crossing the live fracture damages a player in real combat',await p.evaluate(()=>{Game.levelTime=13.1;Game.updateThemeHazards(.1);return Game.player.hp<Game._saltHP;}));await shot('eruption');
   await p.evaluate(()=>{Game.levelTime=33.2;Game.saveProgress();});
   await p.reload();await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});await click(await p.evaluate(()=>Game.getMenuLayout().continue));
   await p.waitForFunction(()=>Game.state==='playing'&&Game.levelData?.theme==='salt');
   check('Continue restores the expedition, clock and vertical fracture',await p.evaluate(()=>Game.levelData.theme==='salt'&&Game.getSaltFractures().axis==='vertical'&&Game.getSaltFractures().active));
   await p.evaluate(()=>{Game.levelTime=180.1;Game.enemies=[];Game.updatePhase(.1);});await story();
   check('Three-minute phase spawns the salt guardian with both real signature patterns',await p.evaluate(()=>{
    const boss=Game.enemies.find(e=>e.type==='saltColossus'&&e.isBoss);
    return !!boss&&BossCombat.profiles.saltColossus.every(a=>BossCombat.make(boss,Game.player,a).length===3);
   }));
   await shot('guardian');
  }catch(e){return {passed:false,failure:String(e.stack||e),checks,errors,screenshots};}
  finally{await context.close();}
 }
 check('New expedition runs without script errors',errors.length===0);
 return {passed:true,checks,errors,screenshots};
}
