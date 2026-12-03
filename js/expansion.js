// Character starts and independent expeditions share the campaign's combat rules.
(() => {
  CONFIG.CHARACTERS = {
    warden:{name:'守望者',role:'环绕近战',weapon:'sword',color:'#d1ac68',perk:'护甲 +1 · 生命 +20',stats:{armor:1,maxHpBonus:20}},
    ranger:{name:'林地游侠',role:'穿透远射',weapon:'bow',color:'#8fc7ae',perk:'移速 +12% · 穿透 +1',stats:{moveSpeedMult:1.12,pierceBonus:1}},
    arcanist:{name:'余烬术士',role:'火焰法术',weapon:'fireball',color:'#c6a0d0',perk:'弹幕伤害 +15%',stats:{projectileDamageMult:1.15}}
  };
  for(const id of ['sword','hammer','scythe','shield'])CONFIG.WEAPONS[id].icon='weapons/'+id;
  CONFIG.ENEMIES.frostWarden={...CONFIG.ENEMIES.boss,sprite:'bosses/frost_warden_v120',spriteHeight:124,orbitSprite:'effects/ice_orb',name:'寒霜守卫',hp:800,damage:25,speed:30,color:'#8bbfdb',projectileColor:'#8bbfdb'};
  CONFIG.ENEMIES.tideKeeper={...CONFIG.ENEMIES.bossSpider,sprite:'bosses/tide_keeper_v120',spriteHeight:116,orbitSprite:'effects/spirit_orbs_blue',name:'沉渊守卫',hp:900,damage:28,speed:38,color:'#6bbaa4',projectileColor:'#6bbaa4'};
  const phases=(pool,ranged,time)=>[
    {time:0,name:'踏入禁地',enemyPool:pool.slice(0,2),rangedPool:[],maxEnemies:12,spawnInterval:2.7,events:[]},
    {time:60,name:'迷雾围猎',enemyPool:pool,rangedPool:ranged,maxEnemies:18,spawnInterval:2.2,events:[{type:'chest',rare:false,mimic:false}]},
    {time:120,name:'古老守军',enemyPool:pool,rangedPool:ranged,maxEnemies:24,spawnInterval:1.8,events:[{type:'elite'},{type:'chest',rare:true,mimic:false}]},
    {time:180,name:'最后防线',enemyPool:pool,rangedPool:ranged,maxEnemies:28,spawnInterval:1.5,events:[{type:'ambush',count:5,enemyPool:pool}]},
    {time,name:'守卫降临',enemyPool:[],rangedPool:[],maxEnemies:0,spawnInterval:999,events:[{type:'boss'}]}
  ];
  for(const [id,name,boss,pool,ranged,time] of [
    ['frost','寒霜墓园','frostWarden',['skeleton','bat','wild_dog'],['archer'],240],
    ['marsh','沉没遗迹','tideKeeper',['spider','rat','miner'],['crystal','mage'],270]
  ]) {
    CONFIG.LEVELS[id]={...CONFIG.LEVELS.village,name,theme:id,challenge:true,bgMusic:id==='frost'?'mine':'village',bossId:boss,bossSpawnTime:time,
      mapW:32,mapH:28,enemyPool:pool,rangedPool:ranged,elitePool:id==='frost'?['corrupted_knight']:['golem'],chestCount:4,mimicChance:.15,
      phases:phases(pool,ranged,time),encounters:[{id:'beacon',name:id==='frost'?'守夜火炬':'净潮石碑',availableAt:25,distance:220,triggerRadius:100,count:4,enemyPool:pool.slice(0,2),reward:1,sprite:'props/shrine_stone_lit'}],
      props:id==='frost'?{trees:['props/frost_pine_v100'],rocks:['props/frost_rock_v100'],stonework:['props/frost_obelisk_v100'],tombstones:CONFIG.LEVELS.village.props.tombstones}:
        {trees:['props/marsh_tree_v100'],ruins:['props/moss_arch_v100'],bones:['props/reeds_urn_v100'],stonework:CONFIG.LEVELS.mine.props.stonework}};
    CONFIG.LEVEL_VISUALS[id]={...CONFIG.LEVEL_VISUALS.village,terrainPattern:'',baseColor:id==='frost'?'#263d4c':'#1c302c',groundTintColor:'rgba(0,0,0,0)',patchCount:0,decorationCount:8,interiorWallSegments:0,mapFeatures:{},propScatterCounts:{trees:10,rocks:7,stonework:5,tombstones:10,ruins:7,bones:9}};
    CONFIG.STORY[id]={intro:[{speaker:'旅者',text:id==='frost'?'暴风雪每四十秒来袭。守住火炬，在暖光中迎击寒霜守卫。':'潮水每三十二秒涨落。留意水洼预警，夺回净潮石碑。'}],bossIntro:[{speaker:CONFIG.ENEMIES[boss].name,text:'禁地的守卫苏醒了。'}],victory:[{speaker:'旅者',text:'远征完成。下一段旅途由你选择。'}]};
  }
  const expeditionCards=[
    {id:'campaign',label:'分支战役',tone:'#d5b97e',brief:'八张地图 · 四段旅程 · 十二条路线'},
    {id:'frost',tone:'#a9c8d9',brief:'暴风雪来袭 · 靠近火炬避寒'},
    {id:'marsh',tone:'#96bbaa',brief:'追随潮汐 · 净化沉没石碑'},
    {id:'salt',tone:'#dfc49b',brief:'横纵裂隙轮换 · 离开暖色火带'},
    {id:'mistcanal',tone:'#89c7c7',brief:'潮区轮流涨水 · 登上石岛避潮'},
    {id:'emberworks',tone:'#edab76',brief:'观察喷炉方向 · 趁冷却穿行'},
  ];
  function paintExpeditionCard(g,c,r){
    const info=expeditionCards.find(x=>x.id===r.id),sel=r.id===g.selectedExpedition,x=Math.round(r.x),y=Math.round(r.y);
    const tone=info.tone,edge=sel?tone:'#52574b';
    c.save();
    c.fillStyle=sel?'#343227':'#1c2725';c.fillRect(x,y,r.w,r.h);
    c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,r.w-1,r.h-1);
    c.fillStyle=tone;c.fillRect(x+2,y+4,sel?3:1,Math.max(1,r.h-8));
    c.font=`${sel?'bold ':''}${r.w<80?10:12}px system-ui, sans-serif`;
    c.fillStyle=sel?'#f2e6ca':'#c5cec2';c.textAlign='center';c.textBaseline='middle';
    c.fillText(g.fitChoiceBadgeText(c,info.label||CONFIG.LEVELS[r.id].name,r.w-10),x+r.w/2+1,y+r.h/2+.5);
    c.restore();
  }
  const old={};for(const k of ['startNewGame','loadLevel','updateMenu','loadAndContinue','generateMap','updateThemeHazards','renderEncounterSites','renderObjectiveHUD','drawContinuousGround'])old[k]=Game[k];
  Object.assign(Game,{
    selectedCharacter:'warden',selectedExpedition:'campaign',
    getMenuLayout(){
      const v=this.getVisibleCanvasRect(),w=Math.min(600,v.w-24),x=v.x+(v.w-w)/2,gap=8,cardW=(w-2*gap)/3,scale=v.h/540;
      const rect=(y,h=32)=>({x,y:v.y+y*scale,w,h:h*scale});
      const expeditions=expeditionCards.filter(o=>o.id==='campaign'||CONFIG.LEVELS[o.id]?.challenge);
      const twoRows=expeditions.length>3,columns=expeditions.length===4?2:3,travelW=(w-(columns-1)*gap)/columns;
      return {visible:v,scale,characters:Object.keys(CONFIG.CHARACTERS).map((id,i)=>({id,x:x+i*(cardW+gap),y:v.y+106*scale,w:cardW,h:110*scale})),
        expeditions:expeditions.map(({id},i)=>({id,x:x+(twoRows?i%columns:i)*(travelW+gap),y:v.y+(twoRows?250+Math.floor(i/columns)*26:261)*scale,w:travelW,h:(twoRows?23:43)*scale})),
        start:rect(350,42),continue:rect(402,36),settings:rect(this.hasSave()?448:402),reset:rect(489,30)};
    },
    updateMenu(){
      if(this._settingsOverlay)return old.updateMenu.call(this);
      const l=this.getMenuLayout();
      for(const r of l.characters)if(Input.consumeClick(r.x,r.y,r.w,r.h)){this.selectedCharacter=r.id;Audio2.click();return;}
      for(const r of l.expeditions)if(Input.consumeClick(r.x,r.y,r.w,r.h)){this.selectedExpedition=r.id;Audio2.click();return;}
      return old.updateMenu.call(this);
    },
    renderMenu(){
      const c=this.ctx,l=this.getMenuLayout(),v=l.visible,compact=v.w<420,scale=l.scale;
      c.save();c.fillStyle='#101414';c.fillRect(0,0,960,540);
      const bg=Assets.get('backgrounds/scene_village_forest');if(bg?.complete){c.globalAlpha=.16;c.drawImage(bg,0,0,960,540);c.globalAlpha=1;}
      const text=(s,y,size,color='#d8c298')=>{c.textAlign='center';c.fillStyle=color;c.font=`${size}px Courier New`;c.fillText(this.fitChoiceBadgeText(c,s,v.w-24),v.x+v.w/2,v.y+y*scale);};
      text('环刀旅者',53,compact?26:36);text('选择旅者 · 开始你的远征',82,12,'#9fafa5');
      for(const r of l.characters){const d=CONFIG.CHARACTERS[r.id],selected=r.id===this.selectedCharacter;
        c.fillStyle=selected?'#26302a':'#161d1b';c.fillRect(r.x,r.y,r.w,r.h);c.strokeStyle=selected?d.color:'#455047';c.lineWidth=selected?2:1;c.strokeRect(r.x,r.y,r.w,r.h);
        this.drawCroppedAsset(c,`player/${r.id}_south_0_v100`,r.x+r.w/2,r.y+43*scale,42,62*scale);
        c.fillStyle=selected?d.color:'#b3b8ac';c.textAlign='center';c.font=`bold ${compact?11:14}px Courier New`;c.fillText(d.name,r.x+r.w/2,r.y+86*scale);c.font='10px Courier New';c.fillText(d.role,r.x+r.w/2,r.y+103*scale);
      }
      const hero=CONFIG.CHARACTERS[this.selectedCharacter];text(`${hero.perk} · ${CONFIG.WEAPONS[hero.weapon].name}`,240,compact?10:13,hero.color);
      for(const r of l.expeditions)paintExpeditionCard(this,c,r);
      const entry=expeditionCards.find(x=>x.id===this.selectedExpedition)||expeditionCards[0];
      const brief=entry.id==='campaign'&&!CONFIG.CAMPAIGN_TIERS?'选择四段旅程的路线':entry.brief;
      text(brief,l.expeditions.length>3?308:328,compact?9:11,entry.tone);
      this.drawButton(l.start.x,l.start.y,l.start.w,l.start.h,'开始远征','#dfbf72');
      if(this.hasSave()){const r=l.continue;this.drawButton(r.x,r.y,r.w,r.h,'继续存档中的旅途','#8fc7ae');const b=l.reset;this.drawButton(b.x,b.y,b.w,b.h,this.resetConfirmTimer>0?'再次点击确认清除':'重置存档','#aa8060');}
      const s=l.settings;this.drawButton(s.x,s.y,s.w,s.h,'设置','#b0a8c4');text(this.usesTouchControls()?'摇杆移动 · 右侧闪避':'WASD 移动 · 空格闪避 · ESC 暂停',531,9,'#87988d');c.restore();
    },
    startNewGame(...args){
      if(this.state==='gameover'&&this.player){this.selectedCharacter=this.player.characterId;this.selectedExpedition=this.campaignMode?'campaign':this.levelData.challenge?this.levelData.theme:'campaign';}
      this._startingExpedition=true;try{return old.startNewGame.apply(this,args);}finally{this._startingExpedition=false;}
    },
    loadLevel(id){
      if(this._startingExpedition){const character=CONFIG.CHARACTERS[this.selectedCharacter]||CONFIG.CHARACTERS.warden;
        this.player.characterId=CONFIG.CHARACTERS[this.selectedCharacter]?this.selectedCharacter:'warden';this.player.stats={...this.player.stats,...character.stats};
        this.player.weapons=[];this.player.addWeapon(character.weapon);id=CONFIG.LEVELS[this.selectedExpedition]?.challenge?this.selectedExpedition:'village';
      }
      this.chestMagnetDropped=false;this.trialTickTimer=0;return old.loadLevel.call(this,id);
    },
    loadAndContinue(){old.loadAndContinue.call(this);if(this.levelData.challenge&&!this.campaignMode){this.runHistory=[];this.runHistoryComplete=true;this.runStartKills=0;this.runStartChests=0;}},
    drawContinuousGround(ctx,theme,w,h){
      const suffix=theme==='village'?'_v110':theme==='frost'&&this.mapLayoutVersion===3?'_v120':'_v100';
      const image=Assets.get('tiles/ground_'+theme+suffix);
      if(!image?.complete)return old.drawContinuousGround.call(this,ctx,theme,w,h);
      ctx.save();ctx.globalAlpha=1;const tile=document.createElement('canvas');tile.width=tile.height=512;const t=tile.getContext('2d');t.imageSmoothingEnabled=false;
      for(let y=0;y<2;y++)for(let x=0;x<2;x++){t.save();t.translate(x?512:0,y?512:0);t.scale(x?-1:1,y?-1:1);t.drawImage(image,0,0,256,256);t.restore();}
      ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=.2;ctx.fillStyle=this.getLevelVisualProfile(theme).baseColor||'#25221b';ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
      if(theme==='village'){t.fillStyle='rgba(116,90,57,.32)';t.fillRect(0,0,512,512);this.villageRoadPattern=ctx.createPattern(tile,'repeat');}ctx.restore();
    },
    generateMap(){old.generateMap.call(this);this.trialZones=[];
      const c=this.groundTileCache.getContext('2d'),rng=makeRNG((this.runSeed^0x76313030)>>>0),w=this.levelData.mapW*48,h=this.levelData.mapH*48;
      // Tiny surface details are baked once, do not alter any collision footprint.
      for(let i=0;i<80;i++){const x=rng()*w,y=rng()*h;if(this.isCircleBlocked(x,y,24))continue;
        c.fillStyle=this.levelData.theme==='frost'?'#628297':this.levelData.theme==='hell'?'#47322b':'#45503b';c.globalAlpha=.22;
        for(let n=0;n<3;n++){c.fillRect(x+n*4,y+n%2*3,2,5);}}
      c.globalAlpha=1;
      if(this.levelData.challenge){for(let i=0;i<6;i++){const angle=i*TAU/6+.2,radius=320+rng()*140,z={x:w/2+Math.cos(angle)*radius,y:h/2+Math.sin(angle)*radius,r:82};
        z.points=Array.from({length:10},(_,n)=>{const a=n*TAU/10,r=z.r*(.7+rng()*.3);return{x:Math.round(z.x+Math.cos(a)*r),y:Math.round(z.y+Math.sin(a)*r*.85)};});this.trialZones.push(z);}
        if(this.levelData.theme==='marsh'){const water=Assets.get('tiles/water_marsh_v100'),pattern=water?.complete&&c.createPattern?c.createPattern(water,'repeat'):null;
          for(const z of this.trialZones){c.save();c.lineJoin='round';
            // Soft, irregular banks share the hazard polygon; no extra collision.
            for(const [width,alpha] of [[22,.08],[14,.16],[7,.3]]){this.traceTrialZone(c,z);c.globalAlpha=alpha;c.strokeStyle='#596047';c.lineWidth=width;c.stroke();}
            c.globalAlpha=1;this.traceTrialZone(c,z);c.fillStyle=pattern||'#183734';c.fill();
            for(const p of z.points){c.fillStyle='#65714d';c.globalAlpha=.5;c.fillRect(p.x-2,p.y-6,2,7);c.fillRect(p.x+2,p.y-3,2,5);}c.restore();}}}
    },
    traceTrialZone(ctx,z){ctx.beginPath();z.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();},
    isPointInTrialZone(x,y,z){let inside=false;const ps=z.points;for(let i=0,j=ps.length-1;i<ps.length;j=i++){
      const a=ps[i],b=ps[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;},
    getTrialWeather(){const frost=this.levelData?.theme==='frost',marsh=this.levelData?.theme==='marsh',period=frost?40:32,t=this.levelTime%period;
      return {active:(frost||marsh)&&t>=period-8,warning:(frost||marsh)&&t>=period-12&&t<period-8,next:Math.ceil(period-12-t),frost,marsh};},
    isTrialSheltered(){const p=this.player;return this.levelEncounters.some(s=>s.id==='beacon'&&s.status==='complete'&&dist(p.x,p.y,s.x,s.y)<180);},
    updateThemeHazards(dt){old.updateThemeHazards.call(this,dt);if(!this.levelData.challenge)return;const weather=this.getTrialWeather(),safe=this.isTrialSheltered();
      this.trialTickTimer=Math.max(0,(this.trialTickTimer||0)-dt);
      if(weather.frost&&weather.active&&!safe)this.environmentSpeedMult=.72;
      if(weather.marsh&&weather.active&&!safe&&this.trialZones.some(z=>this.isPointInTrialZone(this.player.x,this.player.y,z))){
        this.environmentSpeedMult=.65;if(this.trialTickTimer<=0){this.player.takeDamage(6);this.trialTickTimer=.6;}}
    },
    renderEncounterSites(ctx){old.renderEncounterSites.call(this,ctx);if(!this.levelData.challenge)return;const weather=this.getTrialWeather();ctx.save();
      for(const s of this.levelEncounters.filter(s=>s.id==='beacon'&&s.status==='complete')){ctx.strokeStyle='#d6c07f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,180,0,TAU);ctx.stroke();}
      if(weather.marsh&&(weather.warning||weather.active))for(const z of this.trialZones){ctx.strokeStyle=weather.active?'#e28b62':'#efbc71';ctx.lineWidth=3;ctx.setLineDash(weather.active?[]:[6,6]);this.traceTrialZone(ctx,z);ctx.stroke();}
      if(weather.frost&&weather.active){ctx.fillStyle='#c4e3eb';for(let i=0;i<30;i++){const x=this.camera.x+(i*79+this.levelTime*95)%960,y=this.camera.y+(i*131+this.levelTime*40)%540;ctx.fillRect(x,y,3,2);}}
      ctx.restore();
    },
    renderObjectiveHUD(){old.renderObjectiveHUD.call(this);if(!['frost','marsh'].includes(this.levelData.theme))return;const v=this.getVisibleCanvasRect(),c=this.ctx,w=this.getTrialWeather();c.save();c.textAlign='right';c.font='11px Courier New';c.fillStyle=w.active?'#efbc78':'#a1c8c8';
      c.fillText(this.isTrialSheltered()?(w.frost?'火炬暖光 · 环境庇护':'石碑暖光 · 环境庇护'):w.active?(w.frost?'暴风雪 · 寻找暖光':'涨潮 · 离开水洼'):w.warning?'环境预警 · 4 秒内来袭':`环境来袭 · ${Math.max(0,w.next)} 秒`,v.x+v.w-12,v.y+130);c.restore();}
  });
})();

// Flight silhouettes stay aligned with velocity; effects do not change hitboxes.
Projectile.prototype.getVisualFamily=function(){
  const id=this.weaponId||'';
  if(/bow|ballista|spear/.test(id))return 'arrow';
  if(/knife/.test(id))return 'knife';
  if(/fire|burning/.test(id))return 'flame';
  if(/poison/.test(id))return 'toxin';
  if(this.homing||/soul/.test(id))return 'spirit';
  return 'arcane';
};
const drawProjectileSprite=Projectile.prototype.draw;
Projectile.prototype.draw=function(ctx){
  const family=this.getVisualFamily(),size=this.size;
  ctx.save();ctx.translate(this.x,this.y);ctx.rotate(this.angle);ctx.globalAlpha=.35;ctx.fillStyle=this.color;
  ctx.beginPath();ctx.moveTo(-Math.min(36,size*1.1),0);ctx.lineTo(-size*.2,-size*.13);ctx.lineTo(size*.1,0);ctx.lineTo(-size*.2,size*.13);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
  if(family==='flame'){
    // Layered flame silhouette follows velocity, with a short tapering tail.
    const s=Math.max(5,size*.36);ctx.fillStyle='#6c2d27';ctx.beginPath();ctx.moveTo(s+2,0);ctx.lineTo(s*.4,-s);ctx.lineTo(-s*.6,-s*.65);ctx.lineTo(-s*2.5,-s*.35);ctx.lineTo(-s*1.3,0);ctx.lineTo(-s*2,s*.45);ctx.lineTo(-s*.4,s*.8);ctx.lineTo(s*.4,s);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f48632';ctx.beginPath();ctx.moveTo(s,0);ctx.lineTo(s*.3,-s*.7);ctx.lineTo(-s*.7,-s*.4);ctx.lineTo(-s*1.6,0);ctx.lineTo(-s*.4,s*.6);ctx.lineTo(s*.4,s*.6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffdfa0';ctx.fillRect(-s*.35,-s*.25,s*.75,s*.5);ctx.fillStyle='#fff2bf';ctx.fillRect(s*.15,-1,2,2);ctx.restore();return;
  }
  if(family==='arrow'||family==='knife'){
    const len=size*.7;
    ctx.strokeStyle='#17211f';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-len/2-3,0);ctx.lineTo(len/2+3,0);ctx.stroke();
    ctx.strokeStyle=family==='knife'?'#d6dfe0':'#c4a76e';ctx.lineWidth=family==='knife'?3:2;ctx.beginPath();ctx.moveTo(-len/2,0);ctx.lineTo(len/2,0);ctx.stroke();
    ctx.fillStyle='#e6e5d2';ctx.beginPath();ctx.moveTo(len/2+4,0);ctx.lineTo(len/2-5,-4);ctx.lineTo(len/2-5,4);ctx.closePath();ctx.fill();
    ctx.strokeStyle=family==='knife'?'#8c634a':'#9ac3ae';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-len/2,0);ctx.lineTo(-len/2-5,-3);ctx.moveTo(-len/2,0);ctx.lineTo(-len/2-5,3);ctx.stroke();ctx.restore();return;
  }
  ctx.restore();drawProjectileSprite.call(this,ctx);
  if(family==='spirit'||family==='arcane'){ctx.save();ctx.strokeStyle=this.color+'90';ctx.lineWidth=1;ctx.beginPath();ctx.arc(this.x,this.y,size*.36,0,TAU);ctx.stroke();ctx.restore();}
};
