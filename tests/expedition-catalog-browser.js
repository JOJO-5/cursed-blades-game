async page=>{
 const ids=['campaign','frost','marsh','salt','mistcanal','emberworks'];
 const checks=[],errors=[],screenshots=[],browser=page.context().browser();
 const check=(name,passed)=>{checks.push({name,passed:!!passed});if(!passed)throw Error(name);};
 for(const [name,width,height,touch,rotated] of [['portrait',390,844,true,false],['compact',320,640,true,false],['rotated',390,844,true,true],['desktop',1280,720,false,false]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  const tap=async r=>{
   const point=await p.evaluate(({x,y,w,h})=>{
    const b=Game.canvas.getBoundingClientRect(),cx=x+w/2,cy=y+h/2;
    return Game._rotate90?{x:b.x+(1-cy/540)*b.width,y:b.y+cx/960*b.height}:{x:b.x+cx/960*b.width,y:b.y+cy/540*b.height};
   },r);
   if(touch)await p.touchscreen.tap(point.x,point.y);else await p.mouse.click(point.x,point.y);
  };
  try{
   await p.goto(page.url(),{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
   if(rotated){await tap(await p.evaluate(()=>Game.getRotateButtonRect()));await p.waitForFunction(()=>Game._rotate90);}
   const l=await p.evaluate(()=>Game.getMenuLayout());
   check(name+' lists all six options in stable order',l.expeditions.map(r=>r.id).join()===ids.join());
   const overlap=(a,b)=>a.x<b.x+b.w-.01&&a.x+a.w>b.x+.01&&a.y<b.y+b.h-.01&&a.y+a.h>b.y+.01;
   const v=l.visible,fit=r=>r.x>=v.x-.01&&r.x+r.w<=v.x+v.w+.01&&r.y>=v.y&&r.y+r.h<=v.y+v.h+.01;
   check(name+' cards fit and do not cover start, roles, difficulty or journal',l.expeditions.every((a,i)=>fit(a)&&
    [...l.expeditions.slice(i+1),...l.characters,l.start,l.challenge,l.journal].every(b=>!overlap(a,b))));
   for(const id of ['mistcanal','emberworks','salt']){
    await tap(l.expeditions.find(r=>r.id===id));
    await p.waitForFunction(id=>Game.selectedExpedition===id,id);
   }
   check(name+' real input can still pick the three new-era expeditions',await p.evaluate(()=>Game.selectedExpedition==='salt'));
   if(name==='desktop'||name==='portrait'){
    await tap(l.expeditions.find(r=>r.id==='mistcanal'));
    await p.waitForFunction(()=>Game.selectedExpedition==='mistcanal');
    const file='output/playwright/v120/expedition-catalog-'+name+'.png';await p.screenshot({path:file});screenshots.push(file);
   }
  }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots};}
  finally{await ctx.close();}
 }
 check('No errors switching expedition cards on mobile and desktop',errors.length===0);
 return {passed:true,checks,errors,screenshots};
}
