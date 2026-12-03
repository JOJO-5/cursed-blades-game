// Independent expedition; the existing campaign route graph is intentionally unchanged.
(() => {
  const ID='salt', BOSS='saltColossus', TILE=CONFIG.TILE_SIZE;
  const CYCLE=20, WARNING_AT=10, ACTIVE_AT=13, END_AT=17;
  const PALE='#edc38b', HOT='#ffb46f', BASE='#242f32';
  const sprite=(id)=>'props/salt_'+id+'_v260';
  const TILE_ART='tiles/salt_bed_v260';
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
    encounters:[{id:'saltBeacon',name:'碎晶勘探碑',availableAt:35,distance:200,triggerRadius:80,count:3,enemyPool:['miner','skeleton'],reward:1,sprite:sprite('survey_sextant')}]};
  CONFIG.LEVEL_VISUALS[ID]={...CONFIG.LEVEL_VISUALS.frost,baseColor:BASE,useGroundTiles:false,sceneUnderlayAlpha:0,groundTintColor:'',
    terrainPattern:'',patchCount:0,decorationCount:0,interiorWallSegments:0,wallBorderThick:2,mapFeatures:{},propScatterCounts:{}};
  CONFIG.ENEMIES[BOSS]={...CONFIG.ENEMIES.bellEngine,name:'盐脊巨像',color:'#e2b98d',
    hp:675,speed:26,damage:22,spriteHeight:126};
  CONFIG.STORY[ID]={
    intro:[{speaker:'旅者',text:'盐霜覆住了旧采道。发亮的裂缝三秒后会喷发，撤到暖色裂隙外的冷色石地。'}],
    bossIntro:[{speaker:'盐脊巨像',text:'晶脉仍在跳动。让开光线，或和盐一起沉睡。'}],
    victory:[{speaker:'旅者',text:'晶脉归于沉寂，远征完成。'}],
  };

  const old={};
  for(const key of ['drawContinuousGround','generateMap','updateThemeHazards','renderEncounterSites','drawSceneObjective','getCurrentObjective'])old[key]=Game[key];
  const lane=(w,h,side,index)=>index%2
    ? {kind:'lane',x:w/2+side*196,y:104,angle:Math.PI/2,width:54,r:h-208}
    : {kind:'lane',x:104,y:h/2+side*142,angle:0,width:54,r:w-208};
  // A deterministic jagged seam runs inside each telegraph. Its visibility
  // changes with heat; the full, unchanged 54px rectangle defines damage.
  function traceSeam(c,z,side=0){
    c.beginPath();
    for(let i=0,x=0;x<=z.r;i++,x+=15){
      const dy=side+(i?Math.sin(i*1.73+z.x*.013+z.y*.007)*5+Math.sin(i*.53)*3:0);
      if(i)c.lineTo(x,dy);else c.moveTo(x,dy);
    }
    c.lineTo(z.r,side);
  }
  function inLane(c,z,fn){
    c.save();c.translate(z.x,z.y);c.rotate(z.angle);
    c.beginPath();c.rect(0,-z.width/2,z.r,z.width);c.clip();fn();c.restore();
  }
  function floorSprite(c,key,x,y,maxW,maxH,alpha=1){
    const art=Assets.get(key);if(!art?.complete||!art.width)return;
    const scale=Math.min(maxW/art.width,maxH/art.height),w=art.width*scale,h=art.height*scale;
    c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;
    c.drawImage(art,Math.round(x-w/2),Math.round(y-h),w,h);c.restore();
  }
  function glow(c,x,y,r,color,outer){
    const light=c.createRadialGradient(x,y,1,x,y,r);light.addColorStop(0,color);light.addColorStop(1,outer);
    c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
  }
  Object.assign(Game,{
    drawContinuousGround(c,theme,w,h){
      if(theme!==ID)return old.drawContinuousGround.call(this,c,theme,w,h);
      c.save();c.fillStyle=BASE;c.fillRect(0,0,w,h);
      const rng=makeRNG(this.runSeed^0x2613),texture=Assets.get(TILE_ART),step=314;
      if(texture?.complete&&texture.width){
        c.imageSmoothingEnabled=false;
        // Reflections meet the same edge, rather than hoping the source's opposite edges match.
        for(let j=0,y=0;y<h;y+=step,j++)for(let i=0,x=0;x<w;x+=step,i++){
          c.save();c.translate(x+(i%2?step:0),y+(j%2?step:0));c.scale(i%2?-1:1,j%2?-1:1);
          c.drawImage(texture,0,0,step,step);c.restore();
        }
        c.fillStyle='rgba(84,111,112,.14)';c.fillRect(0,0,w,h);
      }
      // Misty mineral shelves establish cold side chambers and a warmer old extraction route.
      for(const [x,y,r] of [[.16*w,.23*h,210],[.81*w,.27*h,235],[.27*w,.74*h,205],[.83*w,.78*h,190]]){
        glow(c,x,y,r,'rgba(145,183,185,.24)','rgba(115,154,164,0)');
      }
      const centreX=w/2,centreY=h/2;
      const path=()=>{c.beginPath();c.moveTo(116,h*.61);c.bezierCurveTo(w*.30,h*.66,w*.35,h*.43,centreX,centreY);c.bezierCurveTo(w*.65,h*.56,w*.75,h*.45,w-116,h*.32);};
      c.lineCap='round';
      for(const [width,color] of [[124,'rgba(64,47,39,.11)'],[104,'rgba(113,85,61,.12)'],[86,'rgba(179,153,116,.14)']]){
        c.lineWidth=width;c.strokeStyle=color;path();c.stroke();
      }
      // Chalk granules and scattered fragments, only small decorative pixels in traversable ground.
      for(let i=0;i<1500;i++){
        const x=Math.round(rng()*w),y=Math.round(rng()*h);
        c.fillStyle=i%7===0?'rgba(176,193,184,.28)':'rgba(113,139,139,.24)';
        c.fillRect(x,y,i%13===0?3:1,1);
      }
      for(let i=0;i<60;i++){
        const x=Math.round(118+rng()*(w-236)),y=Math.round(112+rng()*(h-224));
        if((x-centreX)**2+(y-centreY)**2<150**2||[142,-142].some(d=>Math.abs(y-centreY-d)<41)||[196,-196].some(d=>Math.abs(x-centreX-d)<41))continue;
        floorSprite(c,sprite('crystal_teeth'),x,y,19+rng()*19,19,.42+rng()*.23);
      }
      c.lineCap='butt';c.lineJoin='round';
      for(const j of [0,1])for(const d of [-1,1]){
        const z=lane(w,h,d,j);
        inLane(c,z,()=>{
          for(const [width,color] of [[21,'rgba(81,116,115,.15)'],[14,'rgba(7,19,21,.31)'],[6,'rgba(9,15,16,.59)'],[1.5,'rgba(142,168,160,.48)']]){
            c.strokeStyle=color;c.lineWidth=width;traceSeam(c,z,width<2?2:0);c.stroke();
          }
        });
      }
      c.restore();
    },
    drawSceneObjective(c,site){
      if(this.levelData.theme!==ID||site.id!=='saltBeacon'||!Assets.get(sprite('survey_sextant'))?.width)
        return old.drawSceneObjective.call(this,c,site);
      // Light, plinth and label share the same point used by the real encounter.
      c.save();
      c.fillStyle='rgba(6,16,18,.62)';c.beginPath();c.ellipse(site.x+11,site.y+2,53,15,0,0,TAU);c.fill();
      glow(c,site.x,site.y-20,75,'rgba(202,152,85,.30)','rgba(202,152,85,0)');
      this.drawSceneProp(c,{type:sprite('survey_sextant'),x:site.x,y:site.y,scene:true,drawW:146,drawH:162});
      glow(c,site.x+2,site.y-92,39,'rgba(174,224,216,.19)','rgba(174,224,216,0)');
      c.restore();
    },
    generateMap(){
      const result=old.generateMap.call(this);
      this.saltFractureCooldown=0;
      if(this.levelData.theme!==ID)return result;
      const w=this.levelData.mapW*TILE,h=this.levelData.mapH*TILE,c=this.groundTileCache.getContext('2d');
      const candidates=[[-320,-226,'haul_gantry'],[316,-233,'crystal_spire'],[-330,212,'lamp_shelf'],[310,219,'salvage'],[-463,36,'crystal_teeth'],[454,-26,'crystal_teeth']];
      const props=[];
      for(const [i,[dx,dy,key]] of candidates.entries()){
        const x=w/2+dx,y=h/2+dy;const halfW=i<4?30:16,halfH=i<4?14:9;
        if(this.levelEncounters.some(s=>dist(x,y,s.x,s.y)<165))continue;
        const p={type:sprite(key),x,y,scene:true,drawW:i<4?155:88,drawH:i<4?146:64,halfW,halfH,radius:halfW,collisionX:x,collisionY:y-halfH,category:'stonework'};
        props.push(p);this.bakeSceneContact(c,x,y,p.drawW,this.runSeed^i^0x2643);
        glow(c,x+18,y+5,67,i===2?'rgba(196,143,84,.27)':'rgba(106,166,171,.19)','rgba(106,166,171,0)');
      }
      const beacon=this.levelEncounters.find(site=>site.id==='saltBeacon');
      if(beacon){
        const {x,y}=beacon;c.save();c.lineWidth=2;
        c.fillStyle='rgba(88,102,101,.12)';c.strokeStyle='rgba(164,179,166,.29)';
        c.beginPath();c.ellipse(x,y,100,45,0,0,TAU);c.fill();c.stroke();
        c.beginPath();c.ellipse(x,y,87,35,0,0,TAU);c.strokeStyle='rgba(219,174,110,.25)';c.stroke();
        for(const side of [-1,1]){
          floorSprite(c,sprite('crystal_teeth'),x+side*67,y+13,44,30,.82);
          const lightX=x+side*58;glow(c,lightX,y+7,24,'rgba(158,199,190,.23)','rgba(158,199,190,0)');
        }c.restore();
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
      const time=this.levelTime;
      c.save();c.lineJoin='round';
      for(const z of f.lanes)inLane(c,z,()=>{
        const h=z.width/2,heat=c.createLinearGradient(0,-h,0,h),pulse=.72+Math.sin(time*8)*.13;
        heat.addColorStop(0,'rgba(246,166,105,.09)');
        heat.addColorStop(.24,'rgba(239,138,75,.10)');
        heat.addColorStop(.5,f.active?'rgba(227,99,54,.41)':'rgba(241,165,94,.26)');
        heat.addColorStop(.76,'rgba(239,138,75,.10)');
        heat.addColorStop(1,'rgba(246,166,105,.09)');
        c.fillStyle=heat;c.fillRect(0,-h,z.r,z.width);
        // Soft width rails sit at the real collision edges. The bright geological
        // vein carries direction without the former solid debug rectangle.
        c.globalAlpha=.65;
        c.strokeStyle=f.active?'#da9566':'#bca17c';c.lineWidth=1.5;
        for(const sign of [-1,1]){
          c.beginPath();c.moveTo(0,sign*(h-1));c.lineTo(z.r,sign*(h-1));c.stroke();
        }
        c.globalAlpha=pulse;
        for(const [w,color] of [[f.active?19:12,'rgba(240,119,66,.40)'],[8,'#6a362a'],[f.active?4:2.5,f.active?HOT:PALE]]){
          c.strokeStyle=color;c.lineWidth=w;traceSeam(c,z);c.stroke();
        }
        c.globalAlpha=.92;
        for(let x=15;x<z.r-11;x+=25){
          const s=Math.floor(x*.83)%7-3,side=(x%3===0)?-1:1,dy=side*(9+x%12);
          c.strokeStyle=f.active?'#d78051':'#b28155';c.lineWidth=1.2;
          c.beginPath();c.moveTo(x,s);c.lineTo(x+7,s+dy*.55);c.lineTo(x+11,s+dy);c.stroke();
          const life=(time*.7+x*.063)%1;
          if(f.active&&life<.78){
            const hop=side*(8+life*15),drift=Math.sin(x+time*5)*4;
            c.fillStyle=life<.35?'#ffdfac':'#d08758';
            c.fillRect(Math.round(x+drift),Math.round(hop),life<.35?3:2,2);
          }
        }
      });
      c.restore();
    },
    getCurrentObjective(){
      const o=old.getCurrentObjective.call(this),f=this.getSaltFractures();
      if(!o||!f||o.action||!f.warning&&!f.active)return o;
      return {...o,detail:f.active?'裂缝喷发 · 离开暖色火带':`${f.remaining} 秒后喷发 · 离开亮线`};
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
