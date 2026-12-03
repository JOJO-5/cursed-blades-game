// Combat surface only. Game state, input handlers and encounter rules stay in their owners.
(() => {
  const C={ink:'#111819',face:'#222a28',line:'#665b42',dim:'#a9ad9c',paper:'#f1e4c6',gold:'#d3b77b',
    moss:'#aaba93',red:'#b95955',blue:'#9cc6c8',warn:'#efae86'};
  const font=(c,n=10,bold=false)=>{c.font=`${bold?'bold ':''}${n}px system-ui, sans-serif`;};
  function plate(c,r,edge=C.line,a=.94){
    const {x,y,w,h}=r;c.save();c.globalAlpha*=a;c.beginPath();
    c.moveTo(x+4,y);c.lineTo(x+w-4,y);c.lineTo(x+w,y+4);c.lineTo(x+w,y+h-4);
    c.lineTo(x+w-4,y+h);c.lineTo(x+4,y+h);c.lineTo(x,y+h-4);c.lineTo(x,y+4);c.closePath();
    c.fillStyle=C.ink;c.fill();c.strokeStyle=edge;c.lineWidth=1;c.stroke();
    c.fillStyle=C.face;c.fillRect(x+4,y+2,Math.max(0,w-8),2);c.restore();
  }
  function text(c,s,x,y,{size=10,bold=false,color=C.paper,align='left',max=Infinity}={}){
    font(c,size,bold);c.textAlign=align;c.fillStyle=color;
    c.fillText(Number.isFinite(max)?Game.fitChoiceBadgeText(c,String(s),max):String(s),x,y);
  }
  function gauge(c,x,y,w,h,p,fill){
    if(w<=0)return;
    const v=clamp(p||0,0,1);c.fillStyle='#31352d';c.fillRect(x,y,w,h);
    if(!v)return;
    c.fillStyle=fill;c.fillRect(x,y,w*v,h);c.fillStyle='rgba(255,232,183,.22)';c.fillRect(x,y,w*v,1);
  }
  const line=(c,...points)=>{c.beginPath();for(let n=0;n<points.length;n+=2)c[n?'lineTo':'moveTo'](points[n],points[n+1]);c.stroke();};
  const shifted=(r,x,y)=>({...r,x,y});
  const oldRotateRect=Game.getRotateButtonRect;
  Game.getObjectiveLayout=function(){
    const v=this.getVisibleCanvasRect(),p=this.isPortrait();
    return {x:v.x+12,y:v.y+(p?(this.bossSpawned?150:117):88),w:Math.min(p?v.w-24:276,v.w-24),h:68};
  };
  // Installed here so other modules still append region, journal, exploration and oil cues.
  Game.renderObjectiveHUD=function(){
    const o=this.getCurrentObjective();if(!o)return;
    const c=this.ctx,r=this.getObjectiveLayout();c.save();
    plate(c,r,o.action?C.gold:C.line,.89);
    c.fillStyle=o.action?C.gold:'#827653';c.fillRect(r.x+1,r.y+9,2,r.h-18);
    text(c,o.title,r.x+10,r.y+17,{size:12,bold:true,max:r.w-22});
    text(c,o.detail,r.x+10,r.y+34,{color:'#d8d2b9',max:r.w-22});
    if(o.action){
      const b=this.getEncounterActionButton(),a={...b,y:b.y+3,h:b.h-5};
      plate(c,a,C.gold);c.fillStyle='#514531';c.fillRect(a.x+4,a.y+4,a.w-8,a.h-8);
      text(c,this.getEncounterActionLabel?.(o.site)||'交互 · E',a.x+a.w/2,a.y+15,{max:a.w-16,size:11,bold:true,align:'center'});
    }else if(o.next){
      c.fillStyle='#3a4237';c.fillRect(r.x+10,r.y+42,r.w-20,1);
      text(c,'接下来 · '+o.next,r.x+10,r.y+58,{size:9,color:C.dim,max:r.w-22});
    }
    const s=o.site;
    if(s&&['waiting','ready','active'].includes(s.status)){
      const v=this.getVisibleCanvasRect(),sx=s.x-this.camera.x,sy=s.y-this.camera.y;
      const x=clamp(sx,v.x+24,v.x+v.w-24),y=clamp(sy,r.y+r.h+29,v.y+v.h-100);
      if(sx!==x||sy!==y){
        c.translate(x,y);c.rotate(angleTo(this.player.x,this.player.y,s.x,s.y));
        c.fillStyle=C.gold;c.strokeStyle=C.ink;c.lineWidth=2;c.beginPath();
        c.moveTo(9,0);c.lineTo(-5,-5);c.lineTo(-3,0);c.lineTo(-5,5);c.closePath();c.stroke();c.fill();
      }
    }
    c.restore();
  };

  function rack(g,n){
    const v=g.getVisibleCanvasRect(),p=g.isPortrait(),size=p?24:n>15?26:30,gap=size+5;
    const max=Math.max(1,Math.min(p?7:17,Math.floor((v.w-(p?22:316))/gap)));
    const shown=n>max?max-1:n,slots=shown+(shown<n?1:0),w=slots*gap+11;
    return {x:v.x+(v.w-w)/2,y:v.y+v.h-(p?156:50),w,h:size+8,size,gap,shown,slots,overflow:n-shown};
  }
  Game.getCombatRack=function(n){return rack(this,n);};
  function paintRack(g,c,p){
    const r=rack(g,p.weapons.length);if(!r.slots)return;
    plate(c,r,C.line,.83);
    for(let i=0;i<r.slots;i++){
      const x=r.x+7+i*r.gap,y=r.y+4,w=r.size,item=p.weapons[i];
      c.fillStyle=i===0?'#453c2d':'#252c27';c.fillRect(x,y,w,w);
      c.strokeStyle=i===0?C.gold:'#555448';c.strokeRect(x+.5,y+.5,w-1,w-1);
      if(i===r.shown&&r.overflow){
        text(c,'+'+r.overflow,x+w/2,y+w/2+4,{align:'center',bold:true,max:w-3});continue;
      }
      g.drawChoiceIcon(c,item.def.hudIcon||item.def.icon,x+w/2,y+w/2,w-7,w-7);
      const lv=String(item.level);c.fillStyle=C.ink;c.fillRect(x+w-12,y+w-9,11,8);
      text(c,lv,x+w-3,y+w-2,{size:7,align:'right',bold:true,color:C.gold});
    }
  }
  function header(g,c,p,v,portrait){
    const px=v.x+12,py=v.y+12,hw=portrait?Math.max(70,Math.floor(v.w*.39)):187;
    plate(c,{x:px,y:py,w:hw,h:48},C.line,.95);
    text(c,'生命',px+7,py+14,{size:9,bold:true,color:C.warn});
    text(c,`${Math.ceil(p.hp)} / ${Math.ceil(p.getMaxHp())}`,px+hw-7,py+14,{size:10,bold:true,align:'right',max:hw-35});
    gauge(c,px+7,py+19,hw-14,7,p.hp/p.getMaxHp(),C.red);
    text(c,`等级 ${p.level}`,px+7,py+38,{size:9,bold:true,color:C.moss});
    text(c,`${Math.floor(p.xp)} / ${p.xpToNext}`,px+hw-7,py+38,{size:8,align:'right',max:hw-35,color:C.dim});
    gauge(c,px+7,py+42,hw-14,2,p.xp/p.xpToNext,C.moss);
    const cx=portrait?px+hw+10:v.x+v.w/2-31;
    const clock={x:cx,y:py,w:portrait?52:62,h:33};
    plate(c,clock,C.line,.87);
    const seconds=Math.floor(g.levelTime)%60,minutes=Math.floor(g.levelTime/60);
    text(c,`${minutes}:${String(seconds).padStart(2,'0')}`,cx+clock.w/2,py+21,{align:'center',bold:true,size:15,color:C.gold});
    const right=portrait?v.x+v.w-12:g.getPauseButtonRect().x-10;
    const statW=portrait?104:138,statY=portrait?py+53:py;
    const badges={x:right-statW,y:statY,w:statW,h:24};
    plate(c,badges,C.line,.84);
    text(c,`击杀 ${p.kills}  ·  ${g.runCoins||0} 币`,right-7,statY+16,{align:'right',size:10,max:statW-14});
    const boss=g.enemies.find(e=>e.isBoss&&e.alive);
    if(boss){
      const w=Math.min(360,v.w-46),x=v.x+(v.w-w)/2,y=v.y+(portrait?105:50);
      plate(c,{x,y,w,h:34},'#85534b');
      text(c,boss.def.name+(boss.phase>=2?' · 二阶段':''),x+w/2,y+14,{size:11,bold:true,align:'center',max:w-20,color:C.warn});
      gauge(c,x+8,y+21,w-16,7,boss.hp/boss.maxHp,C.red);
      const split=x+8+(w-16)*(boss.def.enrageHpPct??.5);
      c.fillStyle='#e8ac83';c.fillRect(split,y+20,1,9);
    }else{
      const eta=g.levelData?.bossSpawnTime-g.levelTime;
      if(eta>=0&&eta<10&&!g.bossSpawned){
        const x=portrait?v.x+110:v.x+v.w/2-45,y=v.y+(portrait?94:53);
        plate(c,{x,y,w:90,h:19},'#925749');text(c,'首领将至 '+eta.toFixed(1)+'s',x+45,y+13,{color:C.warn,align:'center',bold:true,size:9});
      }
    }
  }
  function modeText(g){
    const m=g.runTrial,profile=g.runProfile;
    const items=[];
    if(m){items.push(m.name);if(m.limit)items.push('剩 '+Math.max(0,Math.ceil(m.limit-g.levelTime))+' 秒');
      if(m.id==='guard')items.push('格挡 '+m.blocks+'/5');
      if(m.id==='fire')items.push(m.delivered?'誓火已送达':'需搬运誓火');
      if(m.id==='bossrush')items.push((m.stageIndex+1)+'/'+(m.stages?.length||8));}
    else if(g.runContracts?.length)items.push('契约 '+g.runContracts.map(id=>TrialContracts[id]?.name||id).join(' / '));
    else if(profile&&profile!=='normal')items.push(RunProfiles[profile]?.name||profile);
    if(g.oathRun?.burden)items.push('腐化 '+g.oathRun.burden+' 层');
    if(g.hasOathRelic?.('spirit'))items.push('灵能 '+g.oathRun.spiritCharges+'/3');
    if(g.hasOathRelic?.('greed'))items.push(g.runCoins>=30?'追猎 '+Math.ceil(g.oathRun.hunterTimer)+'s':'贪行阈值 30 币');
    return items.join(' · ');
  }
  function notice(g,c,v,portrait){
    const r=g.getObjectiveLayout(),m=g.messages.at(-1),mode=modeText(g);
    if(mode){
      const w=Math.min(v.w-24,330),x=v.x+(v.w-w)/2,y=portrait?v.y+89:v.y+139;
      plate(c,{x,y,w,h:17},C.line,.86);text(c,mode,x+w/2,y+12,{align:'center',max:w-14,color:C.gold,size:9});
    }
    if(!m)return;
    const y=r.y+r.h+25,w=Math.min(v.w-32,275),x=portrait?v.x+(v.w-w)/2:v.x+12;
    c.save();c.globalAlpha=clamp(m.life/m.maxLife,0,1);
    plate(c,{x,y,w,h:20},C.line,.86);text(c,m.text,x+w/2,y+14,{align:'center',color:m.color||C.paper,max:w-14,size:10});c.restore();
  }
  function controlsLayout(g){
    const v=g.getVisibleCanvasRect(),p=g.isPortrait(),right=v.x+v.w-12,y=v.y+v.h;
    return {skill:{x:right-64,y:y-(p?247:153),w:64,h:42},
      stances:[{mode:'outward',key:'KeyR',label:'展刃',x:right-64,y:y-(p?197:103),w:64,h:37},
        {mode:'inward',key:'KeyF',label:'收刃',x:right-134,y:y-(p?197:103),w:64,h:37}]};
  }
  function button(c,r,title,sub,{accent=C.gold,ratio=null,muted=false}={}){
    plate(c,r,muted?C.line:accent,muted?.78:.94);
    if(ratio!==null)gauge(c,r.x+6,r.y+r.h-6,r.w-12,2,ratio,accent);
    text(c,title,r.x+r.w/2,r.y+15,{align:'center',bold:true,max:r.w-8,color:muted?C.dim:C.paper});
    text(c,sub,r.x+r.w/2,r.y+29,{align:'center',size:9,max:r.w-10,color:muted?C.dim:accent});
  }
  function touch(g,c,p){
    if(!g.usesTouchControls())return;
    const j=Input.joystick,d=Input.dashButton;
    const ring=(x,y,r,fill,stroke)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.6;c.stroke();};
    ring(j.anchorX,j.anchorY,j.radius*.90,'rgba(20,26,25,.52)',j.active?'#ad9870':'#75694e');
    c.strokeStyle='#887b5c';c.lineWidth=1;
    for(let i=0;i<4;i++){const a=i*TAU/4;line(c,j.anchorX+Math.cos(a)*j.radius*.74,j.anchorY+Math.sin(a)*j.radius*.74,j.anchorX+Math.cos(a)*j.radius*.83,j.anchorY+Math.sin(a)*j.radius*.83);}
    ring(j.anchorX+(j.active?j.dx*j.radius:0),j.anchorY+(j.active?j.dy*j.radius:0),j.radius*.29,j.active?'#ae996c':'#4d4836',C.gold);
    const ready=p.dashCooldown<=0;
    ring(d.anchorX,d.anchorY,d.radius*.93,ready?'rgba(21,38,38,.88)':'rgba(24,30,30,.76)',ready?C.blue:'#617271');
    c.strokeStyle=ready?C.blue:C.dim;c.lineWidth=1.6;
    line(c,d.anchorX-12,d.anchorY-9,d.anchorX-8,d.anchorY-13,d.anchorX-4,d.anchorY-9);
    line(c,d.anchorX-3,d.anchorY-9,d.anchorX+1,d.anchorY-13,d.anchorX+5,d.anchorY-9);
    line(c,d.anchorX+6,d.anchorY-9,d.anchorX+10,d.anchorY-13,d.anchorX+14,d.anchorY-9);
    text(c,ready?'闪避':p.dashCooldown.toFixed(1)+'s',d.anchorX,d.anchorY+10,{align:'center',bold:true,size:12,color:ready?C.blue:C.dim});
  }
  Game.installCombatHUD=function(){
    // Registered at startup after feature scripts: use one layout for rendering and touch hit-testing.
    this.getHeroSkillButton=function(){return controlsLayout(this).skill;};
    this.getBladeStanceButtons=function(){return this.player?.weapons.some(w=>w.def.type==='orbit')?controlsLayout(this).stances:[];};
    this.getRotateButtonRect=function(){
      if(this.state!=='playing')return oldRotateRect.call(this);
      const v=this.getVisibleCanvasRect(),p=this.isPortrait();return shifted({w:30,h:25},p?v.x+12:v.x+v.w-42,p?v.y+64:v.y+57);
    };
    this.renderRotateButton=function(){
      if(!this.canShowRotateButton())return;
      const c=this.ctx,r=this.getRotateButtonRect();c.save();plate(c,r,C.line,.88);
      c.strokeStyle=C.gold;c.lineWidth=1.45;c.strokeRect(r.x+9,r.y+7,8,13);
      line(c,r.x+19,r.y+10,r.x+23,r.y+10,r.x+23,r.y+16,r.x+19,r.y+16);c.restore();
    };
    this.renderHUD=function(){
      const p=this.player;if(!p)return;
      const c=this.ctx,v=this.getVisibleCanvasRect(),portrait=this.isPortrait(),isTouch=this.usesTouchControls();
      c.save();header(this,c,p,v,portrait);this.renderObjectiveHUD();notice(this,c,v,portrait);paintRack(this,c,p);
      if(this.state==='playing'){
        const pause=this.getPauseButtonRect();plate(c,pause,C.line,.88);
        c.fillStyle=C.gold;c.fillRect(pause.x+9,pause.y+8,3,12);c.fillRect(pause.x+16,pause.y+8,3,12);
        const r=this.getHeroSkillButton(),a=p.activeSkill||{},skill=HeroSkills.get(p),off=a.cooldown>0;
        const skillStatus=a.active>0?'施放中':off?Math.ceil(a.cooldown)+'s':isTouch?'已就绪':'Q · 就绪';
        button(c,r,skill.name,skillStatus,{accent:skill.color,muted:off&&!a.active,ratio:off?1-a.cooldown/skill.cooldown:1});
        const s=this.bladeStance;
        if(s)for(const b of this.getBladeStanceButtons()){
          const enabled=s.charge>=30&&s.remaining<=0,active=s.remaining>0&&s.mode===b.mode;
          const status=active?(b.mode==='inward'?'护盾 '+Math.ceil(s.guard):'强攻 '+s.remaining.toFixed(1)+'s'):s.remaining>0?'刃式占用':Math.floor(s.charge)+'/30';
          button(c,b,b.label+(isTouch?'':' · '+b.key.slice(-1)),status,{accent:b.mode==='inward'?C.blue:C.gold,muted:!active&&!enabled,ratio:active?s.remaining/(b.mode==='inward'?4:3):s.remaining>0?0:s.charge/30});
        }
        touch(this,c,p);
        if(!isTouch){
          const x=v.x+v.w-74,y=v.y+v.h-51;
          plate(c,{x,y,w:62,h:31},C.line,.8);
          text(c,'空格 · 闪避',x+31,y+13,{align:'center',color:p.dashCooldown>0?C.dim:C.blue,size:9});
          const cd=CONFIG.PLAYER.dashCooldown*p.stats.dashCooldownMult*(this.getBossOathMultiplier?.('dash')||1);
          gauge(c,x+7,y+21,48,3,1-p.dashCooldown/cd,C.blue);
        }
      }
      c.restore();
    };
  };
})();
