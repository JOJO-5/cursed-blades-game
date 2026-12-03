async page=>{
 const browser=page.context().browser(),checks=[],errors=[],screenshots=[],results=[];
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 for(const [character,fixture] of [['warden',77],['ranger',123],['arcanist',909]]){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  const cdp=await ctx.newCDPSession(p);
  const position=(x,y)=>p.evaluate(([x,y])=>{
   const b=Game.canvas.getBoundingClientRect();
   return Game._rotate90?{x:b.x+(1-y/540)*b.width,y:b.y+x/960*b.height}:{x:b.x+x/960*b.width,y:b.y+y/540*b.height};
  },[x,y]);
  const tapRect=async r=>{const p0=await position(r.x+r.w/2,r.y+r.h/2);await p.touchscreen.tap(p0.x,p0.y);};
  const contact=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  let held=false,anchor;
  const release=async()=>{if(held){await contact('touchEnd',[]);held=false;}};
  const move=async angle=>{
   if(!held){
    anchor=await p.evaluate(()=>[Input.joystick.anchorX,Input.joystick.anchorY]);
    await contact('touchStart',[{...(await position(...anchor)),id:1}]);held=true;
   }
   const point=await position(anchor[0]+Math.cos(angle)*40,anchor[1]+Math.sin(angle)*40);
   await contact('touchMove',[{...point,id:1}]);
  };
  try{
   await p.addInitScript(seed=>{let s=seed;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};},fixture);
   await p.goto(page.url(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   await tapRect(await p.evaluate(id=>Game.getMenuLayout().characters.find(r=>r.id===id),character));
   await p.waitForFunction(id=>Game.selectedCharacter===id,character);
   await tapRect(await p.evaluate(()=>Game.getMenuLayout().start));
   for(let i=0;i<14;i++){
    await p.waitForFunction(()=>Game.state==='playing'||Game.state==='story'&&Game.storyTimer>.31);
    if(await p.evaluate(()=>Game.state==='playing'))break;
    await p.touchscreen.tap(198,455);await p.waitForTimeout(40);
   }
   const start=await p.evaluate(()=>{
    const p=Game.player,q=Game.nearestMechanismControl(),v=Game.getVisibleCanvasRect(),b=Game.getOilDiscoveryCue();
    const s=Game.mapMechanism,ux=Math.cos(s.angle),uy=Math.sin(s.angle);
    const t=clamp((p.x-s.x)*ux+(p.y-s.y)*uy,0,s.length);
    return {character:p.characterId,runSeed:Game.runSeed,range:dist(p.x,p.y,q.x,q.y),safe:dist(p.x,p.y,s.x+ux*t,s.y+uy*t),
     cue:!!b,inside:b&&b.x>=v.x&&b.x+b.w<=v.x+v.w&&b.y>=v.y&&b.y+b.h<=v.y+v.h,
     main:Game.getCurrentObjective()?.site?.id,charges:s.charges,x:p.x,y:p.y};
   });
   results.push({fixture,...start});
   check(character+' begins with a safe, visible, optional cue while keeping the camp objective',start.character===character&&start.safe>=110&&start.range<=360&&start.cue&&start.inside&&start.main==='camp'&&start.charges===2);
   if(character!=='warden')continue;
   const opening='output/playwright/v120/village-opening-touch.png';await p.screenshot({path:opening});screenshots.push(opening);
   // Follow the cue using the shipped joystick. World state is read only for steering around
   // obstacles and assertions; no teleport, invulnerability, fake enemies, or timer edits.
   const deadline=Date.now()+13500;
   const steerSide=1;
   while(Date.now()<deadline){
    const next=await p.evaluate(side=>{
     const p=Game.player,lever=Game.nearestMechanismControl(),cue=Game.getOilDiscoveryCue();
     const d=dist(p.x,p.y,lever.x,lever.y);
     const angle=cue&&!cue.local?cue.angle:Math.atan2(lever.y-p.y,lever.x-p.x);
     const clear=a=>[18,35,54].every(r=>!Game.isCircleBlocked(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,p.radius));
     return {d,angle:[angle,angle+side*.65,angle-side*.65,angle+side*1.25,angle-side*1.25,angle+side*1.75].find(clear)??angle+side*1.9,hp:p.hp,
      ready:Game.getCurrentObjective()?.site?.id==='mechanism-oil'&&Game.getCurrentObjective().action,playing:Game.state==='playing'};
    },steerSide);
    if(next.ready)break;
    if(!next.playing)throw Error('Unexpected interruption during opening movement');
    await move(next.angle);await p.waitForTimeout(150);
   }
   await release();
   check('Warden reaches the point of interaction using real drag input',await p.evaluate(()=>Game.getCurrentObjective()?.site?.id==='mechanism-oil'&&Game.getCurrentObjective().action&&dist(Game.player.x,Game.player.y,960,720)>25));
   const info=await p.evaluate(()=>{
    const s=Game.mapMechanism,p=Game.player,normal=s.angle+Math.PI/2;
    const fits=a=>[25,50,76].every(r=>!Game.isCircleBlocked(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,p.radius));
    return {hp:p.hp,angle:[normal,normal+Math.PI].find(fits)??normal};
   });
   await tapRect(await p.evaluate(()=>Game.getEncounterActionButton()));
   await p.waitForFunction(()=>Game.mapMechanism.phase==='warning');
   check('Touch lights the trench with one charge and switches from optional cue to escape warning',await p.evaluate(()=>!Game.getOilDiscoveryCue()&&Game.mapMechanism.charges===1&&Game.getCurrentObjective()?.detail.includes('两侧闪避')));
   await move(info.angle);
   await p.waitForFunction(()=>Game.mapMechanism.phase==='active');
   await release();
   check('Warden uses the joystick to leave the real fire footprint before ignition',await p.evaluate(hp=>{
    const s=Game.mapMechanism,p=Game.player;
    return !BossCombat.hit({...s,kind:'lane',r:s.length,width:46},p)&&p.hp===hp;
   },info.hp));
   const escape='output/playwright/v120/village-opening-escape.png';await p.screenshot({path:escape});screenshots.push(escape);
  }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots,results};}
  finally{await release().catch(()=>{});await ctx.close();}
 }
 check('No error in three simulated-phone opening scenarios',errors.length===0);
 return {passed:true,checks,errors,screenshots,results};
}
