// 赤炉余烬 is a standalone four-minute expedition. Campaign tiers and save schema are untouched.
(() => {
  const ID='emberworks', BOSS='emberworksGolem', T=CONFIG.TILE_SIZE;
  const BASE='#322b27', GOLD='#f8c18a', HOT='#ff9250', COOL='#86c8b2';
  const VENT_CYCLE=18, WARNING=7, LIVE=10, COOLDOWN=14, RANGE=267, ARC=1.08, VENT_OFFSET=380;
  const VENT='props/emberworks_furnace', VALVE='props/emberworks_valve', RUBBLE='props/emberworks_rubble';
  const FLOOR='tiles/emberworks_floor', GUARDIAN='bosses/emberworks_guardian', BEACON='emberworksValve';
  const pool=['miner','skeleton','golem'], ranged=['crystal'];
  const phases=[
    {time:0,name:'冷炉余温',enemyPool:pool.slice(0,2),rangedPool:[],maxEnemies:10,spawnInterval:2.6,events:[]},
    {time:55,name:'炉压上升',enemyPool:pool,rangedPool:ranged,maxEnemies:17,spawnInterval:2.0,events:[{type:'chest',rare:false,mimic:false}]},
    {time:125,name:'熔渣暴动',enemyPool:[...pool,'corrupted_knight'],rangedPool:ranged,maxEnemies:24,spawnInterval:1.65,events:[{type:'elite'},{type:'chest',rare:true,mimic:false}]},
    {time:240,name:'炉心先驱降临',enemyPool:[],rangedPool:[],maxEnemies:0,spawnInterval:999,events:[{type:'boss'}]},
  ];
  CONFIG.LEVELS[ID]={...CONFIG.LEVELS.frost,name:'赤炉余烬',theme:ID,challenge:true,bgMusic:'mine',bossId:BOSS,
    bossSpawnTime:240,mapW:34,mapH:28,chestCount:3,mimicChance:.1,enemyPool:pool,rangedPool:ranged,elitePool:['golem'],
    sceneBgs:[],groundTiles:[],groundDecorations:[],wallTiles:['tiles/wall_stone_stacked_01'],props:{},phases,
    encounters:[{id:BEACON,name:'冷却阀',availableAt:30,distance:242,triggerRadius:78,count:3,enemyPool:['miner','skeleton'],reward:1,sprite:VALVE}]};
  CONFIG.LEVEL_VISUALS[ID]={...CONFIG.LEVEL_VISUALS.frost,baseColor:BASE,useGroundTiles:false,sceneUnderlayAlpha:0,groundTintColor:'',
    terrainPattern:'',patchCount:0,decorationCount:0,interiorWallSegments:0,wallBorderThick:2,mapFeatures:{},propScatterCounts:{}};
  // Use one dedicated production sprite for all telegraph states; avoid inheriting another boss's animations.
  const {spriteIdle,spriteAttack,...baseBoss}=CONFIG.ENEMIES.bellEngine;
  CONFIG.ENEMIES[BOSS]={...baseBoss,name:'炉心先驱',sprite:GUARDIAN,spriteHeight:128,color:HOT,hp:940,speed:29,damage:27};
  CONFIG.STORY[ID]={
    intro:[{speaker:'旅者',text:'四口炉随着指针轮流喷火。警戒扇面亮起时，从侧边离开；清除冷却阀守军，还能开一处避热区。'}],
    bossIntro:[{speaker:'炉心先驱',text:'风门已启。你能看清火光从哪里来吗？'}],
    victory:[{speaker:'旅者',text:'炉膛安静了。这一次，余烬未能追上我。'}],
  };

  const old={};
  for(const key of ['drawContinuousGround','generateMap','updateThemeHazards','renderEncounterSites','drawSceneObjective','getCurrentObjective'])old[key]=Game[key];
  const vents=(w,h)=>[-Math.PI/2,0,Math.PI/2,Math.PI].map(angle=>({
    x:w/2+Math.cos(angle)*VENT_OFFSET,y:h/2+Math.sin(angle)*VENT_OFFSET,
    angle:angle+Math.PI,kind:'cone',r:RANGE,arc:ARC,
  }));
  const terrain=(c,q)=>{
    c.beginPath();c.moveTo(q.x,q.y);c.arc(q.x,q.y,q.r,q.angle-q.arc/2,q.angle+q.arc/2);c.closePath();
  };
  const shelter=(game)=>game.levelEncounters.find(s=>s.id===BEACON&&s.status==='complete');
  const sheltered=(game,p)=>{const valve=shelter(game);return !!valve&&dist(valve.x,valve.y,p.x,p.y)<112;};
  const arrow=(c,x,y,a,size)=>{
    c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-size/2,-size/2);c.lineTo(size/2,0);c.lineTo(-size/2,size/2);c.stroke();c.restore();
  };
  Object.assign(Game,{
    drawContinuousGround(c,theme,w,h){
      if(theme!==ID)return old.drawContinuousGround.call(this,c,theme,w,h);
      c.save();c.fillStyle=BASE;c.fillRect(0,0,w,h);
      const img=Assets.get(FLOOR);
      if(img?.complete){const pattern=c.createPattern(img,'repeat');if(pattern){c.globalAlpha=.72;c.fillStyle=pattern;c.fillRect(0,0,w,h);c.globalAlpha=1;}}
      // Baked radial supply rails distinguish vent approaches from the neutral centre.
      for(const z of vents(w,h)){
        c.save();c.translate(z.x,z.y);c.rotate(z.angle);c.strokeStyle='rgba(190,153,115,.20)';c.lineWidth=2;
        for(const y of [-25,25]){c.beginPath();c.moveTo(14,y);c.lineTo(z.r,y);c.stroke();}
        c.strokeStyle='rgba(20,17,18,.58)';c.lineWidth=4;
        for(let x=28;x<z.r;x+=18){c.beginPath();c.moveTo(x,-28);c.lineTo(x,28);c.stroke();}
        c.restore();
      }
      c.strokeStyle='#8b6248';c.lineWidth=2;c.globalAlpha=.45;
      for(const r of [61,69]){c.beginPath();c.arc(w/2,h/2,r,0,TAU);c.stroke();}
      c.restore();
    },
    generateMap(){
      const result=old.generateMap.call(this);this.emberworksPulse=0;
      if(this.levelData.theme!==ID)return result;
      const w=this.levelData.mapW*T,h=this.levelData.mapH*T,c=this.groundTileCache.getContext('2d');
      // Vents sit on the outer side of their mouths; the shoot sector itself has no collision.
      const set=vents(w,h).map(z=>({x:z.x-Math.cos(z.angle)*23,y:z.y-Math.sin(z.angle)*23,key:VENT,dw:122,dh:110,r:35}));
      for(const [dx,dy] of [[-290,-232],[299,-240],[-299,243],[299,243],[-477,-148],[475,145]])
        set.push({x:w/2+dx,y:h/2+dy,key:RUBBLE,dw:102,dh:63,r:25});
      for(const [i,{x,y,key,dw,dh,r}] of set.entries()){
        if(this.levelEncounters.some(s=>dist(x,y,s.x,s.y)<116))continue;
        const p={type:key,x,y,scene:true,drawW:dw,drawH:dh,halfW:r,halfH:16,radius:r,collisionX:x,collisionY:y-16,category:'stonework'};
        this.mapData.props.push(p);this.collisionProps.push(p);this.bakeSceneContact(c,x,y,dw,this.runSeed^i^0x2872);
      }
      this.mapData.props.sort((a,b)=>a.y-b.y);return result;
    },
    getEmberworksVent(){
      if(this.levelData?.theme!==ID||this.bossDefeated)return null;
      const cycle=Math.floor(this.levelTime/VENT_CYCLE),t=this.levelTime-cycle*VENT_CYCLE;
      const index=cycle%4,vent=vents(this.levelData.mapW*T,this.levelData.mapH*T)[index];
      return {index,vent,warning:t>=WARNING&&t<LIVE,active:t>=LIVE&&t<COOLDOWN,
        cooldown:t>=COOLDOWN,remaining:Math.max(0,Math.ceil(LIVE-t))};
    },
    updateThemeHazards(dt){
      old.updateThemeHazards.call(this,dt);const f=this.getEmberworksVent(),p=this.player;
      if(!f||!p?.alive||this.state!=='playing')return;
      this.emberworksPulse=Math.max(0,(this.emberworksPulse||0)-dt);
      if(f.active&&this.emberworksPulse===0&&BossCombat.hit(f.vent,p)&&!sheltered(this,p)){
        p.takeDamage(8);this.emberworksPulse=.85;
      }
    },
    drawSceneObjective(c,s){
      if(this.levelData.theme!==ID||s.id!==BEACON)return old.drawSceneObjective.call(this,c,s);
      this.drawSceneProp(c,{type:VALVE,x:s.x,y:s.y,scene:true,drawW:72,drawH:87});
    },
    renderEncounterSites(c){
      old.renderEncounterSites.call(this,c);
      const f=this.getEmberworksVent();if(!f)return;
      c.save();
      const q=f.vent;
      if(f.warning||f.active){
        c.fillStyle=f.active?'rgba(253,111,38,.27)':'rgba(238,164,98,.15)';
        c.strokeStyle=f.active?HOT:GOLD;c.lineWidth=2;c.setLineDash(f.warning?[7,5]:[]);
        terrain(c,q);c.fill();c.stroke();c.setLineDash([]);
        for(let i=1;i<7;i++){
          const d=i*q.r/7,x=q.x+Math.cos(q.angle)*d,y=q.y+Math.sin(q.angle)*d;
          c.lineWidth=f.active?3:2;c.strokeStyle=f.active?'#ffb36a':'#e3b179';
          arrow(c,x,y,q.angle,f.active?14:9);
          if(f.active){
            const wave=(Math.sin(this.levelTime*12+i)*.5+.5)*34,a=q.angle+Math.PI/2;
            c.fillStyle='#ffd391';c.fillRect(x+Math.cos(a)*wave,y+Math.sin(a)*wave,3,3);
          }
        }
      }else if(f.cooldown){
        c.strokeStyle='rgba(134,200,178,.55)';c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,25,0,TAU);c.stroke();
      }
      const valve=shelter(this);
      if(valve){
        c.fillStyle='rgba(110,184,161,.12)';c.strokeStyle=COOL;c.lineWidth=2;
        c.beginPath();c.arc(valve.x,valve.y,112,0,TAU);c.fill();c.stroke();
      }
      c.restore();
    },
    getCurrentObjective(){
      const o=old.getCurrentObjective.call(this),f=this.getEmberworksVent();
      if(!o||!f||o.action||!f.warning&&!f.active)return o;
      const text=f.active?'喷火中 · 避开橙色扇面':`${f.remaining} 秒后喷火 · 向两侧撤离`;
      return {...o,detail:sheltered(this,this.player)?'冷却区 · 炉口喷火不伤身':text};
    },
  });

  Object.assign(BossCombat.profiles,{[BOSS]:['emberBellows','emberRings']});
  Object.assign(BossCombat.names,{emberBellows:'鼓风扫掠',emberRings:'余烬回潮'});
  const make=BossCombat.make;
  BossCombat.make=function(b,p,ability){
    const add=o=>({x:b.x,y:b.y,angle:b.abilityDir,kind:'cone',r:248,arc:1.4,warn:1.35,life:1.6,tick:0,damage:b.damage*.7,color:HOT,ability,...o});
    // Aim overlays the full swept angle; once active only the moving narrow slice does damage.
    if(ability==='emberBellows')return [add({sweep:true})];
    if(ability==='emberRings'){
      const center=BossCombat.safePoint(b.x,b.y,b.abilityDir+Math.PI/2,115);
      return [add({kind:'circle',r:162,safe:center,warn:1.7,life:.9}),add({kind:'ring',r:108,width:29,warn:2.5,life:1.1,expand:true,safe:center})];
    }
    return make.call(this,b,p,ability);
  };
})();
