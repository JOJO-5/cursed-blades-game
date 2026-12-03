// Limited map actions. The same generated track drives warning, hits and drawing.
(() => {
 const old={};for(const k of ['startNewGame','loadLevel','loadAndContinue','saveProgress','updatePlaying','updateLevelEncounters','getCurrentObjective','getEncounterActionLabel','renderObjectiveHUD','renderEncounterSites','resolvePropCollision'])old[k]=Game[k];
 const OIL_WIDTH=46, CART_WIDTH=52, REACH=85, OIL_HINT_RANGE=360, OIL_SPAWN_CLEARANCE=110;
 const number=(n,max,fallback=0)=>Number.isFinite(n)?clamp(n,0,max):fallback;
 Object.assign(Game,{
  mapMechanisms:{},mapMechanism:null,
  resetMapMechanisms(){this.mapMechanisms={};this.mapMechanism=null;},
  startNewGame(...a){this.resetMapMechanisms();return old.startNewGame.apply(this,a);},
  mechanismConflictsWithSites(s){const sites=[...this.randomEvents,...this.exploration.sites,...this.levelEncounters].flatMap(t=>t.destination?[t,t.destination]:[t]);for(let d=0;d<=s.length+16;d+=16){const x=s.x+Math.cos(s.angle)*Math.min(d,s.length),y=s.y+Math.sin(s.angle)*Math.min(d,s.length);if(sites.some(t=>{const tx=t.id==='cart'?clamp(x,t.startX,t.endX):t.x;return dist(x,y,tx,t.y)<230;}))return true;}return false;},
  isMechanismPathSafe(s){const radius=s.type==='cart'?44:28,w=this.levelData.mapW*48,h=this.levelData.mapH*48;for(let d=0;d<=s.length;d+=16){const x=s.x+Math.cos(s.angle)*d,y=s.y+Math.sin(s.angle)*d;if(x<70||y<70||x>w-70||y>h-70||this.isCircleBlocked(x,y,radius))return false;}const end={x:s.x+Math.cos(s.angle)*s.length,y:s.y+Math.sin(s.angle)*s.length};return end.x>=70&&end.y>=70&&end.x<=w-70&&end.y<=h-70&&!this.isCircleBlocked(end.x,end.y,radius);},
  initMapMechanism(){const theme=this.levelData.theme,type=theme==='village'?'oil':theme==='mine'?'cart':null;this.mapMechanism=null;if(!type)return;if(this.mapMechanisms[theme]){if(this.isMechanismPathSafe(this.mapMechanisms[theme])){this.mapMechanism=this.mapMechanisms[theme];return;}delete this.mapMechanisms[theme];}
   const points=this.getExplorationReachable(),rng=makeRNG(this.runSeed^0x2401),a=rng()*TAU,target={x:this.player.x+Math.cos(a)*300,y:this.player.y+Math.sin(a)*300};points.sort((p,q)=>dist(p.x,p.y,target.x,target.y)-dist(q.x,q.y,target.x,target.y));
   const start=this.player;
   const candidate=(p,i,length)=>({id:'mechanism-'+type,type,x:p.x,y:p.y,angle:i*TAU/8,length,charges:2,phase:'idle',timer:0,tick:0,distance:0,direction:1,hits:[],contactCooldown:0});
   const publish=s=>{this.mapMechanism=s;this.mapMechanisms[theme]=s;};
   if(type==='oil'){
    // Give the opening a reachable optional tactic. Shorter safe trenches can beat a long, distant one.
    const nearby=points.filter(p=>dist(p.x,p.y,start.x,start.y)<=OIL_HINT_RANGE+240);
    for(const length of [240,180,120])for(const p of nearby)for(let i=0;i<8;i++){
     const s=candidate(p,i,length),end={x:p.x+Math.cos(s.angle)*length,y:p.y+Math.sin(s.angle)*length};
     const nearest=Math.min(dist(p.x,p.y,start.x,start.y),dist(end.x,end.y,start.x,start.y));
     const ux=Math.cos(s.angle),uy=Math.sin(s.angle),along=clamp((start.x-s.x)*ux+(start.y-s.y)*uy,0,length);
     if(nearest>OIL_HINT_RANGE||dist(start.x,start.y,s.x+ux*along,s.y+uy*along)<OIL_SPAWN_CLEARANCE)continue;
     if(this.isMechanismPathSafe(s)&&!this.mechanismConflictsWithSites(s)){publish(s);return;}
    }
   }
   // Keep a safe legacy fallback for crowded seeds and leave mine-cart placement unchanged.
   for(const length of [240,180,120])for(const p of points){
    if(dist(p.x,p.y,start.x,start.y)<110)continue;
    for(let i=0;i<8;i++){
     const s=candidate(p,i,length);
     if(!this.isMechanismPathSafe(s)||this.mechanismConflictsWithSites(s))continue;
     publish(s);return;
    }
   }
  },
  loadLevel(...a){const r=old.loadLevel.apply(this,a);this.initMapMechanism();return r;},
  mechanismPosition(){const s=this.mapMechanism;return s?{x:s.x+Math.cos(s.angle)*s.distance,y:s.y+Math.sin(s.angle)*s.distance}:null;},
  mechanismControls(s=this.mapMechanism){
   if(!s)return [];
   // The cart only starts from its current position. Oil can be lit from either end.
   return s.type==='cart'?[this.mechanismPosition()]:[{x:s.x,y:s.y},{x:s.x+Math.cos(s.angle)*s.length,y:s.y+Math.sin(s.angle)*s.length}];
  },
  nearestMechanismControl(){
   const points=this.mechanismControls();
   if(!this.player||!points.length)return null;
   const p=this.player,d=q=>dist(p.x,p.y,q.x,q.y);
   return points.reduce((a,b)=>d(b)<d(a)?b:a);
  },
  activateMapMechanism(){
   const s=this.mapMechanism,p=this.player,pos=this.nearestMechanismControl();
   if(this.state!=='playing'||!p?.alive||!s||s.phase!=='idle'||s.charges<=0||dist(p.x,p.y,pos.x,pos.y)>REACH)return false;
   s.charges--;s.phase='warning';s.timer=1;s.tick=0;s.hits=[];
   // Oil already has an on-lane countdown and objective hint. A toast obscures the path on portrait screens.
   if(s.type==='cart')this.addMessage('矿车一秒后启动 · 离开轨道','#e5bd8e');
   this.saveProgress();return true;
  },
  damageMapMechanism(e,amount,x,y,knockback=0){const previous=e._oathSecondary;e._oathSecondary=true;try{e.takeDamage(amount,false,knockback,x,y);}finally{e._oathSecondary=previous;}},
  resolveMechanismCollision(entity){const s=this.mapMechanism;if(!s||s.type!=='cart'||!entity?.alive)return;const pos=this.mechanismPosition(),radius=26+(entity.radius||14),d=dist(entity.x,entity.y,pos.x,pos.y);if(d>=radius)return;const a=d>.01?angleTo(pos.x,pos.y,entity.x,entity.y):s.angle+Math.PI/2;entity.x=pos.x+Math.cos(a)*(radius+.1);entity.y=pos.y+Math.sin(a)*(radius+.1);if(entity===this.player&&s.phase==='active'&&s.contactCooldown<=0){this.player.takeDamage(6);s.contactCooldown=.8;}},
  resolvePropCollision(entity){old.resolvePropCollision.call(this,entity);this.resolveMechanismCollision(entity);},
  updateMapMechanism(dt){const s=this.mapMechanism;if(this.state!=='playing'||!this.player?.alive||!s)return;s.contactCooldown=Math.max(0,s.contactCooldown-dt);if(s.phase==='idle')return;
   if(s.phase==='warning'){s.timer-=dt;if(s.timer>0)return;dt=Math.max(0,-s.timer);s.phase='active';s.timer=s.type==='oil'?4:s.length/125;}
   s.timer=Math.max(0,s.timer-dt);
   if(s.type==='oil'){s.tick-=dt;if(s.tick<=0&&s.timer>0){s.tick=.4;const shape={...s,kind:'lane',r:s.length,width:OIL_WIDTH};for(const e of this.enemies)if(e.alive&&BossCombat.hit(shape,e))this.damageMapMechanism(e,10,s.x,s.y);if(BossCombat.hit(shape,this.player))this.player.takeDamage(6);}}
   else{const previous=this.mechanismPosition(),before=s.distance;s.distance=clamp(s.distance+s.direction*125*dt,0,s.length);const shape={kind:'lane',x:previous.x,y:previous.y,angle:s.angle+(s.direction<0?Math.PI:0),r:Math.abs(s.distance-before),width:CART_WIDTH};for(const e of this.enemies)if(e.alive&&!s.hits.includes(e.id)&&BossCombat.hit(shape,e)){this.damageMapMechanism(e,35,previous.x,previous.y,120);s.hits.push(e.id);}this.resolveMechanismCollision(this.player);}
   if(s.timer<=0){s.phase='idle';s.timer=0;if(s.type==='cart'){s.distance=s.direction>0?s.length:0;s.direction*=-1;}}
  },
  updatePlaying(dt){return this.withTrialRandom(()=>{old.updatePlaying.call(this,dt);this.updateMapMechanism(dt);});},
  updateLevelEncounters(dt){
   const s=this.mapMechanism,p=this.player;
   const pos=this.state==='playing'&&p?.alive&&s?.phase==='idle'&&s.charges>0?this.nearestMechanismControl():null;
   const objective=pos&&dist(p.x,p.y,pos.x,pos.y)<=REACH?this.getCurrentObjective():null;
   if(objective?.action&&objective.site?.id===s.id){
    const r=this.getEncounterActionButton();
    if(Input.wasPressed('KeyE')||Input.consumeClick(r.x,r.y,r.w,r.h)){
     delete Input._justPressed.KeyE;this.activateMapMechanism();
    }
   }
   return old.updateLevelEncounters.call(this,dt);
  },
  getCurrentObjective(){
   const existing=old.getCurrentObjective.call(this),s=this.mapMechanism;
   if(existing?.action||!s||!this.player||s.phase==='idle'&&s.charges<=0)return existing;
   const pos=this.nearestMechanismControl(),p=this.player,oil=s.type==='oil';
   const distance=dist(p.x,p.y,pos.x,pos.y);
   // Keep the warning visible while the player moves sideways out of the burning strip.
   if(distance>100&&!(oil&&s.phase!=='idle'&&BossCombat.hit({...s,kind:'lane',r:s.length,width:OIL_WIDTH+88},p)))return existing;
   const seconds=Math.max(.1,Math.ceil(s.timer*10)/10).toFixed(1);
   const detail=s.phase==='warning'?`${seconds} 秒 · ${oil?'向沟两侧闪避':'立刻离开轨道'}`:
    s.phase==='active'?(oil?'燃烧中 · 火焰也会伤害旅者':'矿车碰撞 · 离开轨道'):
    oil?`剩 ${s.charges}/2 次 · 引怪入沟，两端可点火`:`剩 ${s.charges}/2 次 · 一秒预警 · 旅者也会受伤`;
   return {site:{...s,...pos},title:oil?'村庄油沟':'矿洞撞击矿车',detail,
    action:s.phase==='idle'&&s.charges>0&&distance<=REACH,next:oil?'绕开火带，可用两端迂回':'可选地图机关 · 不消耗旅途币'};
  },
  getEncounterActionLabel(s){return s?.id?.startsWith('mechanism-')?(s.type==='oil'?(this.usesTouchControls()?'点燃油沟':'点燃油沟 · E'):'启动矿车 · E / 点按'):old.getEncounterActionLabel.call(this,s);},
  getOilDiscoveryCue(){
   const s=this.mapMechanism,p=this.player;
   if(this.state!=='playing'||!p?.alive||this.bossSpawned||s?.type!=='oil'||s.phase!=='idle'||!s.charges)return null;
   const objective=this.getCurrentObjective();
   if(objective?.action||objective?.site?.id===s.id)return null;
   const lever=this.nearestMechanismControl();
   if(dist(p.x,p.y,lever.x,lever.y)>OIL_HINT_RANGE)return null;
   const v=this.getVisibleCanvasRect(),r=this.getObjectiveLayout(),w=72,h=22,mid=v.x+v.w/2;
   const sx=lever.x-this.camera.x,sy=lever.y-this.camera.y,top=r.y+r.h+56,bottom=v.y+v.h-114;
   // One passive tag. When the lever lies under UI or outside the cropped phone canvas,
   // put it on the appropriate side of the open strip, clear of action/skill/dash buttons.
   const local=sx>=v.x+w/2+8&&sx<=v.x+v.w-w/2-8&&sy>=top+32&&sy<=bottom;
   const dx=lever.x-p.x,dy=lever.y-p.y;
   const x=local?sx-w/2:dx<0?v.x+9:v.x+v.w-w-9;
   const y=local?sy-31:top;
   if(y+h>bottom||x<v.x||x+w>v.x+v.w)return null;
   return {x,y,w,h,local,angle:local?Math.PI/2:Math.atan2(dy,dx||((sx<mid)?-.01:.01)),label:'可选 · 油沟'};
  },
  renderObjectiveHUD(){
   old.renderObjectiveHUD.call(this);
   const b=this.getOilDiscoveryCue();if(!b)return;
   const c=this.ctx;c.save();
   c.fillStyle='rgba(16,20,18,.92)';c.fillRect(b.x,b.y,b.w,b.h);
   c.strokeStyle='#928760';c.lineWidth=1;c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);
   c.fillStyle='#edc788';c.font='bold 10px sans-serif';c.textAlign='left';
   c.fillText(b.label,b.x+6,b.y+14);
   c.translate(b.x+62,b.y+11);c.rotate(b.angle);c.beginPath();
   c.moveTo(4,0);c.lineTo(-3,-3);c.lineTo(-3,3);c.closePath();c.fill();c.restore();
  },
  saveProgress(){old.saveProgress.call(this);if(!this.player?.alive)return;try{const d=JSON.parse(localStorage.getItem(this.saveKey)||'null');if(d){d.mapMechanisms=this.mapMechanisms;const hits=new Set(this.mapMechanism?.hits||[]);d.mechanismTargets=this.enemies.filter(e=>e.alive&&hits.has(e.id)).slice(0,40).map(e=>({id:e.id,type:e.type,x:e.x,y:e.y,hp:e.hp,isBoss:!!e.isBoss}));localStorage.setItem(this.saveKey,JSON.stringify(d));}}catch{}},
  loadAndContinue(){let d;try{d=JSON.parse(localStorage.getItem(this.saveKey)||'null');}catch{}this.resetMapMechanisms();old.loadAndContinue.call(this);for(const theme of ['village','mine']){const s=d?.mapMechanisms?.[theme];if(!s||s.type!==(theme==='village'?'oil':'cart')||!Number.isFinite(s.x+s.y+s.angle+s.length))continue;this.mapMechanisms[theme]={id:'mechanism-'+s.type,type:s.type,x:number(s.x,10000),y:number(s.y,10000),angle:s.angle,length:number(s.length,240,120),charges:Math.floor(number(s.charges,2)),phase:['idle','warning','active'].includes(s.phase)?s.phase:'idle',timer:number(s.timer,4),tick:number(s.tick,.4),distance:number(s.distance,s.length),direction:s.direction===-1?-1:1,hits:Array.isArray(s.hits)?s.hits.filter(Number.isFinite).slice(0,100):[],contactCooldown:number(s.contactCooldown,.8)};}
   const saved=this.mapMechanisms[this.levelData.theme];if(saved&&this.isMechanismPathSafe(saved))this.mapMechanism=saved;else if(this.mapMechanism)this.mapMechanisms[this.levelData.theme]=this.mapMechanism;
   const ids=new Map(),matched=new Set();for(const t of (Array.isArray(d?.mechanismTargets)?d.mechanismTargets:[]).slice(0,40)){if(!CONFIG.ENEMIES[t?.type]||!Number.isFinite(t.id+t.x+t.y+t.hp)||t.hp<=0)continue;let e=this.enemies.find(e=>e.alive&&!matched.has(e)&&e.type===t.type&&dist(e.x,e.y,t.x,t.y)<2);if(!e&&!t.isBoss&&!this.isCircleBlocked(t.x,t.y,CONFIG.ENEMIES[t.type].radius)){e=new Enemy(t.type,t.x,t.y);this.applyRunProfile(e);e.hp=Math.min(e.maxHp,t.hp);this.enemies.push(e);}if(e){matched.add(e);ids.set(t.id,e.id);}}if(this.mapMechanism)this.mapMechanism.hits=this.mapMechanism.hits.map(id=>ids.get(id)).filter(Number.isFinite);
  },
  renderEncounterSites(c){
   old.renderEncounterSites.call(this,c);
   const s=this.mapMechanism;if(!s)return;
   const oil=s.type==='oil',half=(oil?OIL_WIDTH:CART_WIDTH)/2,pos=this.mechanismPosition();
   // Cull by the whole lane, not by the first lever: the other end can be in view.
   const midX=s.x+Math.cos(s.angle)*s.length/2,midY=s.y+Math.sin(s.angle)*s.length/2;
   if(!this.isOnScreen(midX,midY,s.length/2+70))return;
   const live=s.phase==='active',warning=s.phase==='warning',spent=s.charges===0&&!live&&!warning;
   c.save();c.translate(s.x,s.y);c.rotate(s.angle);
   if(oil){
    // Broken stone lips, cool oil and warm fire share the same ground footprint.
    c.fillStyle='rgba(9,11,16,.65)';c.fillRect(-4,-half-3,s.length+8,half*2+8);
    c.fillStyle=live?'#7a321d':warning?'#382721':'#22292e';c.fillRect(0,-half,s.length,half*2);
    c.strokeStyle=spent?'#4a4445':'#74604c';c.lineWidth=2;c.strokeRect(0,-half,s.length,half*2);
    const flicker=Math.min(1,Math.max(0,s.timer));
    for(let x=8;x<s.length-5;x+=13){
     const y=((x*7)%23)-11;
     c.fillStyle=spent?'#343638':'#51575b';c.fillRect(x,-half+1,7,3);c.fillRect(x-3,half-4,9,3);
     if(!live){c.fillStyle=warning?'#a47047':spent?'#30363b':'#3d5058';c.fillRect(x,y,5+(x%5),2);continue;}
     const h=7+Math.floor(6*(1+Math.sin(x*1.71+s.timer*13)));
     c.fillStyle='#bd532c';c.fillRect(x-5,y-4,13,9);
     c.fillStyle='#ee8842';c.fillRect(x-2,y-h,6,h+5);
     c.fillStyle='#ffcf79';c.fillRect(x,y-Math.floor(h*.55),3,Math.floor(h*.55)+2);
     c.fillStyle='#ffd899';if(flicker>0)c.fillRect(x+4,y-h-3-((x+Math.floor(s.timer*8))%5),2,2);
    }
   }else{
    c.strokeStyle='#524036';c.lineWidth=5;c.beginPath();for(let x=0;x<=s.length;x+=24){c.moveTo(x,-24);c.lineTo(x,24);}c.stroke();
    c.strokeStyle='#a1947d';c.lineWidth=2;c.beginPath();for(const y of [-20,20]){c.moveTo(0,y);c.lineTo(s.length,y);}c.stroke();
   }
   if(warning||(oil&&live)){
    c.fillStyle=warning?'rgba(222,155,74,.20)':'rgba(244,112,55,.13)';
    c.fillRect(0,-half,s.length,half*2);
    c.strokeStyle=warning?'#f8ca7f':'#f18e56';c.lineWidth=2;
    if(warning)c.setLineDash([6,5]);
    c.strokeRect(0,-half,s.length,half*2);c.setLineDash([]);
    if(warning){
     // Two outward escape directions on oil; the track points along cart travel.
     c.beginPath();for(let x=30;x<s.length-10;x+=37){
      if(oil){for(const dir of [-1,1]){c.moveTo(x-4,dir*(half-7));c.lineTo(x,dir*(half-2));c.lineTo(x+4,dir*(half-7));}}
      else{const d=s.direction;c.moveTo(x-4*d,-6);c.lineTo(x+3*d,0);c.lineTo(x-4*d,6);}
     }c.stroke();
    }
   }
   c.restore();
   if(!oil){
    this.drawCroppedAsset(c,'props/minecart_v080',pos.x,pos.y-8,54,44,{imageSmoothingEnabled:false});
    c.save();c.font='bold 11px sans-serif';c.textAlign='center';c.fillStyle='#d8bf90';
    c.fillText(`撞击矿车 · 剩 ${s.charges} 次`,pos.x,pos.y-42);c.restore();return;
   }
   for(const lever of this.mechanismControls(s)){
    if(!this.isOnScreen(lever.x,lever.y,50))continue;
    const near=this.player&&dist(lever.x,lever.y,this.player.x,this.player.y)<=REACH;
    const color=warning?'#ffd088':live?'#f4965e':spent?'#77737a':near?'#fdcd81':'#b8996e';
    c.save();c.translate(lever.x,lever.y);
    c.fillStyle='rgba(13,12,17,.88)';c.fillRect(-10,-9,20,16);
    c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-8,-7,16,12);
    c.fillStyle=color;c.fillRect(-2,-5,4,8);
    if(!spent&&(near||warning)){
     const label=warning?`${Math.max(.1,Math.ceil(s.timer*10)/10).toFixed(1)}s`:live?'燃烧中':`油沟 · ${s.charges}/2`;
     c.font='bold 12px sans-serif';c.textAlign='center';const w=c.measureText(label).width+12;
     c.fillStyle='rgba(13,12,17,.88)';c.fillRect(-w/2,-30,w,16);
     c.fillStyle=color;c.fillText(label,0,-18);
    }
    c.restore();
   }
  }
 });
})();
