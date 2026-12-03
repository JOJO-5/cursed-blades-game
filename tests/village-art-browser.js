async page=>{
 const errors=[],checks=[],screenshots=[];const listener=e=>errors.push(String(e));page.on('pageerror',listener);
 const check=(name,ok)=>{checks.push({name,passed:!!ok});if(!ok)throw Error(name);};
 try{
  await page.reload();await page.waitForFunction(()=>Game.state==='menu',null,{timeout:65000});
  const result=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=96;c.height=96;const g=c.getContext('2d');
   const raw=g.drawImage.bind(g),draws=[];g.drawImage=(...a)=>{draws.push(a);raw(...a);};
   const paint=(fn)=>{g.clearRect(0,0,96,96);draws.length=0;const returned=fn();return {returned,source:draws[0]?.[0],rect:draws[0]?.slice(1),rgba:g.getImageData(0,0,96,96).data};};
   const sourceMask=img=>{
    const x=document.createElement('canvas');x.width=img.width;x.height=img.height;
    const y=x.getContext('2d');y.drawImage(img,0,0);
    return y.getImageData(0,0,x.width,x.height).data;
   };
   const result={poses:0,alpha:true,changed:true,geometry:true,reused:true,fallback:true,architecture:true,noBiomeSpill:true,ridge:true};
   for(const id of ['warden','ranger','arcanist'])for(const direction of ['south','north','east'])for(const move of [false,true]){
    const p=new Player(48,63);p.characterId=id;p.spriteDirection=direction;p.isMoving=move;p.stepDistance=37;
    const {key}=p.getSpritePose(),fn=finish=>Game.drawCroppedAsset(g,key,48,48,64,64,{alpha:.35,finish});
    const before=paint(()=>fn(false)),after=paint(()=>fn(true));
    result.reused&&=paint(()=>fn(true)).source===after.source;
    result.geometry&&=String(before.rect)===String(after.rect);
    const baseMask=sourceMask(before.source),styledMask=sourceMask(after.source);
    result.alpha&&=baseMask.every((n,i)=>i%4!==3||n===styledMask[i])&&
     before.rgba.every((n,i)=>i%4!==3||Math.abs(n-after.rgba[i])<=1);
    result.changed&&=before.rgba.some((n,i)=>i%4!==3&&Math.abs(n-after.rgba[i])>4);
    result.poses++;
   }
   const fallback=paint(()=>Game.drawCroppedAsset(g,'player/hero',48,48,64,64));
   result.fallback=fallback.returned&&fallback.source===Assets.get('player/hero');
   Game.startNewGame();Game.runSeed=22;Game.loadLevel('village');
   const cottage=Game.mapData.props.find(x=>x.type==='props/cottage_v110'&&x.landmark);
   const styled=paint(()=>Game.drawSceneProp(g,cottage)),cold=paint(()=>Game.drawSceneProp(g,{...cottage,landmark:false}));
   result.architecture=styled.source!==cold.source&&styled.source!==Assets.get(cottage.type)&&String(styled.rect)===String(cold.rect)&&paint(()=>Game.drawSceneProp(g,cottage)).source===styled.source;
   // The art is painted inside wall rows and leaves the walkable surface untouched.
   const band=(Game.getLevelVisualProfile('village').wallBorderThick??2)*CONFIG.TILE_SIZE;
   const ground=document.createElement('canvas');ground.width=Game.levelData.mapW*CONFIG.TILE_SIZE;ground.height=band+6;
   const gc=ground.getContext('2d');gc.fillStyle='#99744c';gc.fillRect(0,0,ground.width,ground.height);
   const blocks=JSON.stringify(Game.collisionProps);
   Game.paintVillageDepth(gc);
   result.ridge=gc.getImageData(40,18,1,1).data[0]!==153&&gc.getImageData(40,band+2,1,1).data[0]===153&&JSON.stringify(Game.collisionProps)===blocks;
   Game.loadLevel('mine');result.noBiomeSpill=paint(()=>Game.drawSceneProp(g,cottage)).source===Assets.get(cottage.type);
   return result;
  });
  check('18 role, direction and movement samples preserve feet, dimensions and alpha',result.poses===18&&result.geometry&&result.alpha);
  check('Every role gains a new color grade without re-rasterizing a cached frame',result.changed&&result.reused&&result.fallback);
  check('Village cottage variants keep source dimensions and do not leak into other biomes',result.architecture&&result.noBiomeSpill);
  check('Northern ridge is render-only and clipped to the existing wall rows',result.ridge);
  check('Village art introduces no browser errors',errors.length===0);
  return {passed:true,checks,errors,screenshots};
 }catch(e){return {passed:false,failure:String(e),checks,errors,screenshots};}finally{page.off('pageerror',listener);}
}
