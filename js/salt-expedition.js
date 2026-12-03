// Independent expedition; the existing campaign route graph is intentionally unchanged.
(() => {
  const ID='salt', BOSS='saltColossus', TILE=CONFIG.TILE_SIZE;
  const CYCLE=20, WARNING_AT=10, ACTIVE_AT=13, END_AT=17;
  const PALE='#dfc79d', HOT='#f9b26b', BASE='#3e352e', DARK='#2a2824';
  const pool=['villager','miner','skeleton'], ranged=['crystal'];
  const phases=[
    {time:0,name:'盐霜浅滩',enemyPool:pool,rangedPool:[],maxEnemies:11,spawnInterval:2.5,events:[]},
    {time:50,name:'结晶涌流',enemyPool:pool,rangedPool:ranged,maxEnemies:17,spawnInterval:1.95,events:[{type:'chest',rare:false,mimic:false}]},
    {time:110,name:'盐谷守军',enemyPool:[...pool,'wild_dog'],rangedPool:ranged,maxEnemies:23,spawnInterval:1.65,events:[{type:'elite'},{type:'chest',rare:true,mimic:false}]},
    {time:180,name:'盐脊巨像降临',enemyPool:[],rangedPool:[],maxEnemies:0,spawnInterval:999,events:[{type:'boss'}]},
  ];
  CONFIG.LEVELS[ID]={...CONFIG.LEVELS.frost,name:'碎晶盐谷',theme:ID,challenge:true,bgMusic:'mine',bossId:BOSS,
    bossSpawnTime:180,mapW:34,mapH:28,chestCount:3,mimicChance:.1,enemyPool:pool,rangedPool:ranged,elitePool:['golem'],
    sceneBgs:[],groundTiles:[],groundDecorations:[],wallTiles:['tiles/wall_stone_stacked_01'],props:{},phases,
    encounters:[{id:'saltBeacon',name:'碎晶勘探碑',availableAt:35,distance:200,triggerRadius:80,count:3,enemyPool:['miner','skeleton'],reward:1,sprite:'props/shrine_stone_lit'}]};
  CONFIG.LEVEL_VISUALS[ID]={...CONFIG.LEVEL_VISUALS.frost,baseColor:BASE,useGroundTiles:false,sceneUnderlayAlpha:0,groundTintColor:'',
    terrainPattern:'',patchCount:0,decorationCount:0,interiorWallSegments:0,wallBorderThick:2,mapFeatures:{},propScatterCounts:{}};
  CONFIG.ENEMIES[BOSS]={...CONFIG.ENEMIES.bellEngine,name:'盐脊巨像',color:'#e2b98d',
    hp:675,speed:26,damage:22,spriteHeight:126};
  CONFIG.STORY[ID]={
    intro:[{speaker:'旅者',text:'盐霜覆住了旧采道。发亮的裂缝三秒后会喷发，踏上裂缝之间的暗色石地。'}],
    bossIntro:[{speaker:'盐脊巨像',text:'晶脉仍在跳动。让开光线，或和盐一起沉睡。'}],
    victory:[{speaker:'旅者',text:'晶脉归于沉寂，远征完成。'}],
  };

  const old={};
  for(const key of ['drawContinuousGround','generateMap','updateThemeHazards','renderEncounterSites','getCurrentObjective'])old[key]=Game[key];
  const lane=(w,h,side,index)=>index%2
    ? {kind:'lane',x:w/2+side*196,y:104,angle:Math.PI/2,width:54,r:h-208}
    : {kind:'lane',x:104,y:h/2+side*142,angle:0,width:54,r:w-208};
  const strokeLane=(c,z)=>{
    c.beginPath();c.moveTo(z.x,z.y);c.lineTo(z.x+Math.cos(z.angle)*z.r,z.y+Math.sin(z.angle)*z.r);c.stroke();
  };
  Object.assign(Game,{
    drawContinuousGround(c,theme,w,h){
      if(theme!==ID)return old.drawContinuousGround.call(this,c,theme,w,h);
      c.save();c.fillStyle=BASE;c.fillRect(0,0,w,h);
      const rng=makeRNG(this.runSeed^0x2613);
      // Broken salt plates: connected relief via world-scale ridges, not tiled noise blocks.
      for(let i=0;i<94;i++){
        const x=90+rng()*(w-180),y=90+rng()*(h-180),rx=26+rng()*85,ry=12+rng()*43;
        c.fillStyle=['#423930','#4b3f33','#51463a','#493d33'][i%4];
        c.strokeStyle=i%3===0?'#80705a':'#584a3b';c.lineWidth=i%3===0?1.5:1;
        c.beginPath();c.moveTo(x-rx,y+ry*.1);c.lineTo(x-rx*.4,y-ry);c.lineTo(x+rx*.42,y-ry*.73);
        c.lineTo(x+rx,y+ry*.06);c.lineTo(x+rx*.55,y+ry*.82);c.lineTo(x-rx*.32,y+ry*.69);c.closePath();c.fill();c.stroke();
      }
      for(let i=0;i<2800;i++){
        const x=Math.round(rng()*w),y=Math.round(rng()*h);
        c.fillStyle=['#a48b6e','#81705b','#544438','#302a28'][i%4];c.globalAlpha=i%7===0?.46:.22;
        c.fillRect(x,y,i%11===0?4:2,i%11===0?2:1);
      }
      const texture=Assets.get('tiles/ground_road_v100');
      if(texture?.complete){
        c.globalAlpha=.34;c.globalCompositeOperation='multiply';
        const pattern=c.createPattern(texture,'repeat');
        if(pattern){c.fillStyle=pattern;c.fillRect(0,0,w,h);}
        c.globalCompositeOperation='source-over';
      }
      c.globalAlpha=1;c.lineCap='butt';
      // Oxidized gold and chalk-white crystal outgrowths are painted into the ground.
      for(let i=0;i<70;i++){
        const x=Math.round(110+rng()*(w-220)),y=Math.round(110+rng()*(h-220));
        if((x-w/2)**2+(y-h/2)**2<145**2)continue;
        if([142,-142].some(d=>Math.abs(y-h/2-d)<39)||[196,-196].some(d=>Math.abs(x-w/2-d)<39))continue;
        const n=2+Math.floor(rng()*4);
        c.fillStyle='rgba(25,22,19,.45)';c.beginPath();c.ellipse(x,y,n*4+3,n*1.4+2,0,0,TAU);c.fill();
        for(let j=0;j<n;j++){
          const dx=(j-n/2)*5+2,dy=Math.floor(rng()*5),height=4+Math.floor(rng()*13),width=3+Math.floor(rng()*5);
          c.fillStyle=['#957954','#ab967b','#829184'][j%3];c.beginPath();
          c.moveTo(x+dx-width,y+dy);c.lineTo(x+dx,y+dy-height);c.lineTo(x+dx+2,y+dy-height-2);
          c.lineTo(x+dx+width,y+dy);c.closePath();c.fill();
          c.fillStyle='#e0c299';c.fillRect(x+dx,y+dy-height,1,height-2);
        }
      }
      for(const j of [0,1])for(const d of [-1,1]){
        const z=lane(w,h,d,j);
        c.strokeStyle=DARK;c.lineWidth=17;strokeLane(c,z);
        c.strokeStyle='#7c6651';c.lineWidth=1;c.setLineDash([5,13]);strokeLane(c,z);c.setLineDash([]);
      }
      c.restore();
    },
    generateMap(){
      const result=old.generateMap.call(this);
      this.saltFractureCooldown=0;
      if(this.levelData.theme!==ID)return result;
      const w=this.levelData.mapW*TILE,h=this.levelData.mapH*TILE,c=this.groundTileCache.getContext('2d');
      const candidates=[[-320,-226,'stone_arch_broken'],[316,-233,'oath_clock_v180'],[-330,212,'stone_wall_doorway'],[310,219,'stone_pillars_01'],[-463,36,'rocks_small_pile'],[454,-26,'stone_wall_doorway']];
      const props=[];
      for(const [i,[dx,dy,key]] of candidates.entries()){
        const x=w/2+dx,y=h/2+dy;const halfW=i<4?30:16,halfH=i<4?14:9;
        if(this.levelEncounters.some(s=>dist(x,y,s.x,s.y)<165))continue;
        const p={type:'props/'+key,x,y,scene:true,drawW:i<4?145:88,drawH:i<4?132:76,halfW,halfH,radius:halfW,collisionX:x,collisionY:y-halfH,category:'stonework'};
        props.push(p);this.bakeSceneContact(c,x,y,p.drawW,this.runSeed^i^0x2643);
      }
      this.mapData.props.push(...props);this.mapData.props.sort((a,b)=>a.y-b.y);
      this.collisionProps.push(...props);
      return result;
    },
    getSaltFractures(){
      if(this.levelData?.theme!==ID||this.bossDefeated)return null;
      const cycle=Math.floor(this.levelTime/CYCLE),t=this.levelTime-cycle*CYCLE,w=this.levelData.mapW*TILE,h=this.levelData.mapH*TILE;
      return {axis:cycle%2?'vertical':'horizontal',warning:t>=WARNING_AT&&t<ACTIVE_AT,active:t>=ACTIVE_AT&&t<END_AT,
        remaining:Math.ceil(ACTIVE_AT-t),lanes:[lane(w,h,-1,cycle),lane(w,h,1,cycle)]};
    },
    updateThemeHazards(dt){
      old.updateThemeHazards.call(this,dt);
      const f=this.getSaltFractures(),p=this.player;
      if(!f||this.state!=='playing'||!p?.alive)return;
      this.saltFractureCooldown=Math.max(0,(this.saltFractureCooldown||0)-dt);
      if(f.active&&this.saltFractureCooldown===0&&f.lanes.some(z=>BossCombat.hit(z,p))){
        p.takeDamage(7);this.saltFractureCooldown=.85;
      }
    },
    renderEncounterSites(c){
      old.renderEncounterSites.call(this,c);
      const f=this.getSaltFractures();if(!f||!f.warning&&!f.active)return;
      c.save();
      for(const z of f.lanes){
        const vertical=f.axis==='vertical',x=z.x-(vertical?z.width/2:0),y=z.y-(vertical?0:z.width/2);
        const w=vertical?z.width:z.r,h=vertical?z.r:z.width;
        c.fillStyle=f.active?'rgba(242,132,68,.25)':'rgba(225,172,113,.13)';c.fillRect(x,y,w,h);
        c.strokeStyle=f.active?HOT:PALE;c.lineWidth=2;c.setLineDash(f.warning?[9,6]:[]);c.strokeRect(x,y,w,h);c.setLineDash([]);
        if(f.active){
          for(let a=20;a<z.r;a+=36){
            const px=vertical?z.x:z.x+a,py=vertical?z.y+a:z.y,j=Math.sin(a*.3+this.levelTime*9)*8;
            c.fillStyle='#ce764c';c.beginPath();c.moveTo(px-8,py+5);c.lineTo(px+j,py-14);c.lineTo(px+6,py+3);c.closePath();c.fill();
            c.fillStyle='#f8d3a0';c.fillRect(px+j*.5,py-6,2,6);
          }
        }
      }
      c.restore();
    },
    getCurrentObjective(){
      const o=old.getCurrentObjective.call(this),f=this.getSaltFractures();
      if(!o||!f||o.action||!f.warning&&!f.active)return o;
      return {...o,detail:f.active?'裂缝喷发 · 站暗色石地':`${f.remaining} 秒后喷发 · 离开亮线`};
    },
  });

  Object.assign(BossCombat.profiles,{[BOSS]:['saltFault','saltFall']});
  Object.assign(BossCombat.names,{saltFault:'盐脊交裂',saltFall:'碎晶坠落'});
  const make=BossCombat.make;
  BossCombat.make=function(b,p,ability){
    const add=o=>({x:b.x,y:b.y,angle:b.abilityDir,kind:'lane',r:240,width:32,warn:1.4,life:.85,tick:0,damage:b.damage*.76,color:HOT,ability,...o});
    if(ability==='saltFault')return [-.58,0,.58].map(d=>add({angle:b.abilityDir+d}));
    if(ability==='saltFall')return [-1,0,1].map(k=>add({kind:'circle',x:p.x+k*82,y:p.y+Math.abs(k)*68,r:37,life:1.35}));
    return make.call(this,b,p,ability);
  };
})();
