// Standalone Mist Canal unlocks no campaign routes. Geometry is shared by rendered tide and damage.
(() => {
 const ID='mistcanal', BOSS='mistCanalWarden', BEACON='mistCanalBeacon', TILE=CONFIG.TILE_SIZE;
 const sprite=id=>'props/mist_canal_'+id, tile='tiles/mist_canal_quay', TEAL='#80cbc9', AMBER='#efc57c';
 const pools=[[-206,-125,.2],[210,-113,2.8],[24,213,-1.44]];
 const enemyPool=['skeleton','bat','spider'],rangedPool=['crystal'];
 const wave=(time,name,pool,maxEnemies,spawnInterval,events=[],ranged=[])=>({time,name,enemyPool:pool,rangedPool:ranged,maxEnemies,spawnInterval,events});
 CONFIG.LEVELS[ID]={...CONFIG.LEVELS.marsh,theme:ID,name:'雾港浮渠',challenge:true,bgMusic:'mine',bossId:BOSS,bossSpawnTime:195,
  mapW:34,mapH:28,chestCount:3,mimicChance:.1,enemyPool,rangedPool,elitePool:['golem'],sceneBgs:[],groundTiles:[],groundDecorations:[],
  wallTiles:['tiles/wall_stone_stacked_01'],props:{},
  encounters:[{id:BEACON,name:'旧雾灯',availableAt:37,distance:174,triggerRadius:74,count:3,enemyPool:['skeleton','spider'],reward:1,sprite:sprite('beacon')}],
  phases:[wave(0,'沉灯浅岸',enemyPool,11,2.6),wave(55,'涨潮浮尸',enemyPool,18,1.9,[{type:'chest',rare:false,mimic:false}],rangedPool),
  wave(120,'雾哨围猎',[...enemyPool,'wild_dog'],23,1.65,[{type:'elite'},{type:'chest',rare:true,mimic:false}],rangedPool),
  wave(195,'雾港执灯者降临',[],0,999,[{type:'boss'}])]};
 CONFIG.LEVEL_VISUALS[ID]={...CONFIG.LEVEL_VISUALS.marsh,baseColor:'#253945',useGroundTiles:false,sceneUnderlayAlpha:0,groundTintColor:'',
  terrainPattern:'',patchCount:0,decorationCount:0,interiorWallSegments:0,wallBorderThick:2,mapFeatures:{},propScatterCounts:{}};
 CONFIG.ENEMIES[BOSS]={...CONFIG.ENEMIES.tideKeeper,name:'雾港执灯者',color:'#9cddd9',hp:730,speed:28,damage:24,spriteHeight:122};
 CONFIG.STORY[ID]={
  intro:[{speaker:'旅者',text:'旧闸每次只淹一片水洼。见到琥珀水纹，就撤出潮圈，或踏上圈内标亮的高石台。'}],
  bossIntro:[{speaker:'雾港执灯者',text:'灯火照你进雾，也照出潮汐的界线。'}],
  victory:[{speaker:'旅者',text:'信灯已亮，浅水不再吞没回程。'}]};
 const old={};
 for(const k of ['drawContinuousGround','generateMap','updateThemeHazards','renderEncounterSites','drawSceneObjective','getCurrentObjective'])old[k]=Game[k];
 function zones(level){
  const cx=level.mapW*TILE/2,cy=level.mapH*TILE/2;
  return pools.map(([dx,dy,a],index)=>({x:cx+dx,y:cy+dy,r:139+index*5,a,index,
   shelter:{x:cx+dx+Math.cos(a)*48,y:cy+dy+Math.sin(a)*48,r:56}}));
 }
 function disk(c,x,y,r){c.beginPath();c.arc(x,y,r,0,TAU);}
 function halo(c,x,y,r,inColor,outColor){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,inColor);g.addColorStop(1,outColor);
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 function groundSprite(c,key,x,y,w,h,alpha=1){
  const art=Assets.get(key);if(!art?.complete||!art.width)return;
  const s=Math.min(w/art.width,h/art.height),dw=art.width*s,dh=art.height*s;
  c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;
  c.drawImage(art,Math.round(x-dw/2),Math.round(y-dh/2),dw,dh);c.restore();
 }
 function tideOutline(c,z){disk(c,z.x,z.y,z.r);c.moveTo(z.shelter.x+z.shelter.r,z.shelter.y);c.arc(z.shelter.x,z.shelter.y,z.shelter.r,0,TAU);}
 function isWet(z,p){return dist(z.x,z.y,p.x,p.y)<z.r && dist(z.shelter.x,z.shelter.y,p.x,p.y)>z.shelter.r;}
 Object.assign(Game,{
  getMistCanalTide(){
   if(this.levelData?.theme!==ID||this.bossDefeated||this.levelTime>=195)return null;
   const beat=Math.floor(this.levelTime/19),t=this.levelTime-beat*19;
   const z=zones(this.levelData)[beat%3];return {...z,warning:t>=6&&t<9,active:t>=9&&t<15,remaining:t<9?Math.ceil(9-t):Math.ceil(15-t)};
  },
  drawContinuousGround(c,theme,w,h){
   if(theme!==ID)return old.drawContinuousGround.call(this,c,theme,w,h);
   c.save();c.fillStyle='#253945';c.fillRect(0,0,w,h);
   const tex=Assets.get(tile), step=292;
   if(tex?.complete&&tex.width){
    c.imageSmoothingEnabled=false;
    for(let j=0,y=0;y<h;y+=step,j++)for(let i=0,x=0;x<w;x+=step,i++){
     c.save();c.translate(x+(i%2?step:0),y+(j%2?step:0));c.scale(i%2?-1:1,j%2?-1:1);c.drawImage(tex,0,0,step,step);c.restore();
    }
   }
   const rng=makeRNG(this.runSeed^0x6ca1),cx=w/2,cy=h/2;
   // Main quay is a highlighted bowed path contrasting against the lower tidal basins.
   c.lineCap='round';
   for(const [width,tone] of [[118,'rgba(8,20,33,.29)'],[106,'rgba(78,119,125,.17)'],[91,'rgba(122,144,138,.13)']]){
    c.strokeStyle=tone;c.lineWidth=width;c.beginPath();c.moveTo(115,h*.56);
    c.bezierCurveTo(w*.26,h*.49,w*.36,h*.39,cx,cy);c.bezierCurveTo(w*.64,h*.61,w*.77,h*.48,w-108,h*.4);c.stroke();
   }
   const all=zones(this.levelData);
   for(const z of all){
    // Intricate stone and seaweed inside a precise but understated flood contour.
    c.save();disk(c,z.x,z.y,z.r);c.clip();halo(c,z.x,z.y,z.r,'rgba(16,33,56,.55)','rgba(64,106,116,.03)');
    for(let i=0;i<38;i++){
     const x=z.x+(rng()-.5)*z.r*2,y=z.y+(rng()-.5)*z.r*2;
     c.fillStyle=i%3===0?'rgba(150,179,173,.14)':'rgba(91,147,149,.18)';c.fillRect(x,y,7+rng()*20,1);
    }
    c.restore();
    for(let i=0;i<24;i++){
     const a=i*TAU/24+(rng()-.5)*.23,b=z.r+3+rng()*8;
     const x=z.x+Math.cos(a)*b,y=z.y+Math.sin(a)*b;
     if(i%3===0)groundSprite(c,sprite('reeds'),x,y,38,26,.73+rng()*.23);
     else{c.fillStyle='rgba(123,161,160,.26)';c.fillRect(x,y,3+rng()*6,1);}
    }
    const s=z.shelter;
    halo(c,s.x,s.y+13,s.r+5,'rgba(10,23,28,.66)','rgba(10,23,28,0)');
    const scaleVariation=[1,.90,1.05][z.index];
    groundSprite(c,sprite('refuge'),s.x,s.y,103*scaleVariation,77*scaleVariation,.98);
    for(let k=0;k<4;k++){
     const t=z.a+k*TAU/4+(rng()-.5)*.6,r=29+rng()*20;
     groundSprite(c,sprite('reeds'),s.x+Math.cos(t)*r,s.y+Math.sin(t)*r,14+rng()*7,15,.53);
    }
   }
   for(let i=0;i<36;i++){
    const x=112+rng()*(w-224),y=107+rng()*(h-214);
    if(dist(x,y,cx,cy)<135||all.some(z=>dist(x,y,z.x,z.y)<z.r+25))continue;
    groundSprite(c,sprite('reeds'),x,y,20+rng()*24,25,.31+rng()*.42);
   }
   c.restore();
  },
  generateMap(){
   const r=old.generateMap.call(this);if(this.levelData.theme!==ID)return r;
   this.mistCanalCooldown=0;
   const w=this.levelData.mapW*TILE,h=this.levelData.mapH*TILE,c=this.groundTileCache.getContext('2d'),all=zones(this.levelData);
   const candidates=[[-375,-244,'arch'],[333,-239,'crane'],[-335,223,'cargo'],[362,166,'arch'],[-390,-1,'cargo'],[357,28,'cargo']];
   for(const [dx,dy,name] of candidates){
    const x=w/2+dx,y=h/2+dy;
    if(all.some(z=>dist(x,y,z.x,z.y)<z.r+45)||this.levelEncounters.some(e=>dist(x,y,e.x,e.y)<122))continue;
    const p={x,y,type:sprite(name),scene:true,drawW:name==='cargo'?88:147,drawH:name==='cargo'?75:134,halfW:23,halfH:13,radius:23,collisionX:x,collisionY:y-13,category:'stonework'};
    this.mapData.props.push(p);this.collisionProps.push(p);this.bakeSceneContact(c,x,y,p.drawW,this.runSeed^dx^dy);
   }
   this.mapData.props.sort((a,b)=>a.y-b.y);return r;
  },
  drawSceneObjective(c,site){
   if(this.levelData.theme!==ID||site.id!==BEACON||!Assets.get(sprite('beacon'))?.width)return old.drawSceneObjective.call(this,c,site);
   c.save();halo(c,site.x,site.y,69,'rgba(206,152,69,.32)','rgba(206,152,69,0)');
   this.drawSceneProp(c,{x:site.x,y:site.y,type:sprite('beacon'),scene:true,drawW:118,drawH:140});
   halo(c,site.x,site.y-90,31,'rgba(255,185,91,.29)','rgba(250,185,83,0)');c.restore();
  },
  updateThemeHazards(dt){
   old.updateThemeHazards.call(this,dt);
   const z=this.getMistCanalTide(),p=this.player;if(!z||this.state!=='playing'||!p?.alive)return;
   this.mistCanalCooldown=Math.max(0,(this.mistCanalCooldown||0)-dt);
   if(!z.active||!isWet(z,p))return;
   this.environmentSpeedMult*=.77;
   if(this.mistCanalCooldown===0){p.takeDamage(7);this.mistCanalCooldown=.9;}
  },
  renderEncounterSites(c){
   old.renderEncounterSites.call(this,c);const z=this.getMistCanalTide();
   if(!z||(!z.warning&&!z.active))return;
   const s=z.shelter,t=this.levelTime;
   c.save();tideOutline(c,z);c.clip('evenodd');
   halo(c,z.x,z.y,z.r,z.active?'rgba(52,168,184,.40)':'rgba(245,186,93,.18)',z.active?'rgba(91,178,179,.22)':'rgba(235,171,83,.23)');
   const rng=makeRNG(this.runSeed ^ (z.index+1)*57537);
   for(let i=0;i<31;i++){
    const y=z.y+(rng()-.5)*z.r*2,x=z.x+(rng()-.5)*z.r*2,len=6+rng()*32;
    const d=Math.sin(t*2+y*.063)*8;c.strokeStyle=z.active?'rgba(158,231,222,.49)':'rgba(255,200,115,.39)';c.lineWidth=i%4===0?2:1;
    c.beginPath();c.moveTo(x+d,y);c.quadraticCurveTo(x+d+len*.59,y-3,x+d+len,y+1);c.stroke();
   }
   c.restore();c.save();
   // A fine truthful contour plus uneven foam segments instead of a hard neon disc.
   disk(c,z.x,z.y,z.r);c.strokeStyle=z.warning?AMBER:TEAL;c.lineWidth=1;c.globalAlpha=.47;c.stroke();
   const edge=makeRNG(this.runSeed^54373^z.index);let a=-.13;
   while(a<TAU-.2){
    const end=Math.min(a+.08+edge()*.33,TAU-.13);
    c.globalAlpha=.40+edge()*.41;c.lineWidth=1+edge()*1.2;c.beginPath();
    c.arc(z.x,z.y,z.r-1,a,end);c.stroke();
    a=end+.025+edge()*.18;
   }
   c.globalAlpha=.86;disk(c,s.x,s.y,s.r);c.strokeStyle='#c3e2ac';c.lineWidth=1.7;c.stroke();
   c.textAlign='center';c.font='bold 13px sans-serif';c.fillStyle='#e8edc7';c.fillText('高地',s.x,s.y+s.r+16);c.restore();
  },
  getCurrentObjective(){
   const o=old.getCurrentObjective.call(this),z=this.getMistCanalTide();if(!o||!z||o.action||(!z.warning&&!z.active))return o;
   if(dist(z.x,z.y,this.player.x,this.player.y)>z.r+96)return o;
   return {...o,detail:z.active?'涨潮中 · 踏高地或离开潮圈':`${z.remaining} 秒后涨潮 · 亮边内仅高地安全`};
  }
 });
 Object.assign(BossCombat.profiles,{[BOSS]:['mistCanalSurge','mistCanalEbb']});
 Object.assign(BossCombat.names,{mistCanalSurge:'双翼拍潮',mistCanalEbb:'回流旋涡'});
 const make=BossCombat.make;
 BossCombat.make=function(b,p,ability){
  const base={x:b.x,y:b.y,angle:b.abilityDir,r:230,width:31,arc:.72,warn:1.2,life:.75,tick:0,damage:b.damage*.77,color:TEAL,ability};
  if(ability==='mistCanalSurge')return [-.52,.52].map(a=>({...base,kind:'cone',angle:base.angle+a}));
  if(ability==='mistCanalEbb')return [0,1].map(i=>({...base,kind:'ring',angle:base.angle+(i?Math.PI/2:0),r:54+i*54,expand:true,life:1.5,width:20,warn:1.15+i*.4}));
  return make.call(this,b,p,ability);
 };
})();
