// Shared feet, static contact shading and bounded local objective lights.
(() => {
  const generateMap=Game.generateMap,applyHit=Game.applyPlayerHitEffects,drawChoiceIcon=Game.drawChoiceIcon,drawCroppedAsset=Game.drawCroppedAsset;
  // Visual caches only. Sources, contact footprints and save layout versions stay unchanged.
  const actorFinish=new WeakMap(),buildingFinish=new WeakMap();
  const actorColors={
    warden:{edge:[213,179,116],shade:[59,48,45]},
    ranger:{edge:[125,204,184],shade:[33,58,55]},
    arcanist:{edge:[205,169,223],shade:[62,42,68]}
  };
  function newCanvas(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
  }
  function actorSurface(img,id){
    const palette=actorColors[id];if(!palette||!img?.complete||!img.width||!img.height)return null;
    if(actorFinish.has(img))return actorFinish.get(img);
    const w=img.width,h=img.height,c=newCanvas(w,h),ctx=c.getContext('2d');
    if(!ctx?.getImageData||!ctx.putImageData)return null;
    ctx.drawImage(img,0,0);
    try{
      const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=4*(y*w+x),a=d[i+3];if(!a)continue;
        const r=d[i],g=d[i+1],b=d[i+2],l=r*.25+g*.6+b*.15;
        const skin=r>g+14&&g>b+13&&l>114&&y<h*.44&&x>w*.35&&x<w*.65;
        const has=(xx,yy)=>xx>=0&&xx<w&&yy>=0&&yy<h&&d[4*(yy*w+xx)+3]>96;
        const rim=a>180&&(!has(x-1,y)||!has(x,y-1))&&has(x+1,y)&&has(x,y+1)&&l>42;
        if(skin)continue;
        // Grade dark folds separate from skin and specular highlights; preserve alpha and every pose.
        const cloth=(id==='ranger'&&g>r*.83&&g>b*1.1)||(id==='arcanist'&&b>g*.95&&r>g);
        const tint=cloth?.29:.15*(1-Math.min(1,l/155));
        for(let n=0;n<3;n++){
          let v=d[i+n]*(1-tint)+palette.shade[n]*tint;
          if(cloth)v=v*.72+palette.edge[n]*.28*Math.min(1,l/95);
          if(rim)v=v*.66+palette.edge[n]*.34;
          d[i+n]=v;
        }
      }
      ctx.putImageData(pixels,0,0);
    }catch{return null;}
    actorFinish.set(img,c);return c;
  }
  function buildingSurface(img,style){
    if(!img?.complete||!img.width||!img.height)return img;
    let variants=buildingFinish.get(img);
    if(!variants){variants=new Map();buildingFinish.set(img,variants);}
    if(variants.has(style))return variants.get(style);
    const w=img.width,h=img.height,c=newCanvas(w,h),g=c.getContext('2d');
    g.drawImage(img,0,0);g.globalCompositeOperation='source-atop';
    const grade=g.createLinearGradient(0,0,w,h);
    grade.addColorStop(0,'rgba(154,165,164,.18)');
    grade.addColorStop(.48,'rgba(104,119,119,.06)');
    grade.addColorStop(1,'rgba(15,22,33,.24)');
    g.fillStyle=grade;g.fillRect(0,0,w,h);
    if(style!=='stall'){
      const x=w*.19,y=h*.66,r=w*.27,light=g.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,style==='lit'?'rgba(239,153,72,.42)':'rgba(132,150,144,.10)');
      light.addColorStop(.52,style==='lit'?'rgba(218,128,56,.17)':'rgba(106,122,120,.06)');
      light.addColorStop(1,'rgba(239,153,72,0)');
      g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);
    }
    variants.set(style,c);return c;
  }
  function pixelPine(c,x,foot,h,w,color){
    c.fillStyle=color;c.fillRect(x-1,foot-h+2,3,h-2);
    for(let y=2;y<h*.87;y+=2){
      const half=Math.round(w*(.14+y/h*.86)/2);
      c.fillRect(x-half,foot-h+y,half*2+1,2);
      if(y%8===0)c.fillRect(x-half-2,foot-h+y+1,half*2+4,2);
    }
  }
  function ridgeTower(c,x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.fillStyle='#263337';c.fillRect(-13,-44,25,45);c.fillRect(-11,-49,21,7);
    for(let i=-15;i<=12;i+=3)c.fillRect(i,-52+(Math.abs(i-1)>8?4:0),3,5);
    c.fillStyle='#39484a';c.fillRect(-13,-44,4,38);c.fillRect(-9,-44,18,2);
    c.fillStyle='#1d282b';c.fillRect(7,-41,5,41);c.fillRect(-3,-35,5,10);
    c.fillStyle='#967353';c.fillRect(-2,-34,3,5);
    c.fillStyle='#303e41';for(let j=-19;j<21;j+=7)c.fillRect(j,-2,6,3);
    c.restore();
  }
  Object.assign(Game,{
    drawCroppedAsset(ctx,key,x,y,w,h,options={}){
      const id=options.finish!==false&&/^player\/(warden|ranger|arcanist)_/.exec(key)?.[1];
      const art=id&&actorSurface(Assets.get(key),id);
      if(!art)return drawCroppedAsset.call(this,ctx,key,x,y,w,h,options);
      const maxScale=Number.isFinite(options.maxScale)?options.maxScale:Infinity;
      const scale=Math.min(maxScale,w/art.width,h/art.height),dw=art.width*scale,dh=art.height*scale;
      if(!Number.isFinite(scale)||scale<=0)return false;
      ctx.save();ctx.translate(x,y);if(options.rotation)ctx.rotate(options.rotation);
      ctx.imageSmoothingEnabled=options.imageSmoothingEnabled===true;
      if(typeof options.alpha==='number')ctx.globalAlpha=Math.max(0,Math.min(1,ctx.globalAlpha*options.alpha));
      ctx.drawImage(art,-dw/2,-dh/2,dw,dh);ctx.restore();return true;
    },
    paintVillageDepth(c){
      // The skyline is baked over the pre-existing north wall rows, never into prop/collision arrays.
      const w=this.levelData.mapW*CONFIG.TILE_SIZE,band=(this.getLevelVisualProfile('village').wallBorderThick??2)*CONFIG.TILE_SIZE;
      if(!this.levelData.wallTiles?.length||band<42)return;
      c.save();c.beginPath();c.rect(0,0,w,band);c.clip();
      const rng=makeRNG(this.runSeed^0x4d495354),fade=c.createLinearGradient(0,0,0,band);
      fade.addColorStop(0,'rgba(24,35,43,.99)');fade.addColorStop(.68,'rgba(48,61,64,.84)');fade.addColorStop(1,'rgba(50,63,60,0)');
      c.fillStyle=fade;c.fillRect(0,0,w,band);
      for(let x=0;x<w+30;x+=15+Math.floor(rng()*12))
        pixelPine(c,x,Math.round(band*.46+rng()*7),18+Math.floor(rng()*13),11+Math.floor(rng()*9),'#435557');
      for(let x=12;x<w;x+=190+Math.floor(rng()*135))
        ridgeTower(c,x,Math.round(band*.88),.61+rng()*.13);
      // Broken parapet segments below the tree line keep the old boundary readable.
      for(let x=3;x<w;x+=11+Math.floor(rng()*8)){
        const y=Math.round(band*.83+rng()*3),width=4+Math.floor(rng()*9);
        c.fillStyle='#3d4946';c.fillRect(x,y,width,3);
        c.fillStyle='#52594e';c.fillRect(x,y,width-1,1);
      }
      for(let x=0;x<w+42;x+=31+Math.floor(rng()*34))
        pixelPine(c,x,Math.round(band*.7+rng()*12),26+Math.floor(rng()*16),18+Math.floor(rng()*10),'#2c3a38');
      const mist=c.createLinearGradient(0,0,0,band);
      mist.addColorStop(0,'rgba(131,154,151,0)');mist.addColorStop(.61,'rgba(124,148,145,.16)');mist.addColorStop(.82,'rgba(131,154,151,0)');
      c.fillStyle=mist;c.fillRect(0,0,w,band);
      c.restore();
    },
    bakeVillageArchitecture(c,prop,foot){
      if(!prop.scene||!['props/cottage_v110','props/stall_v110'].includes(prop.type))return;
      const w=prop.drawW*.52,x=prop.x+w*.36,y=foot+3;
      c.save();c.translate(x,y);c.rotate(.21);c.scale(1,.36);
      const g=c.createRadialGradient(0,0,4,0,0,w);
      g.addColorStop(0,'rgba(9,14,17,.62)');g.addColorStop(.55,'rgba(9,14,17,.33)');g.addColorStop(1,'rgba(9,14,17,0)');
      c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.restore();
      if(prop.type==='props/cottage_v110'&&prop.landmark){
        const r=53,lx=prop.x-23,ly=foot+11,glow=c.createRadialGradient(lx,ly,0,lx,ly,r);
        glow.addColorStop(0,'rgba(201,129,62,.29)');glow.addColorStop(.50,'rgba(186,111,55,.13)');glow.addColorStop(1,'rgba(186,111,55,0)');
        c.fillStyle=glow;c.fillRect(lx-r,ly-r,2*r,2*r);
      }
    },

    drawChoiceIcon(ctx,key,x,y,w,h){
      const id=['sword','shield','bow','fireball'].find(id=>(CONFIG.WEAPONS[id].hudIcon||CONFIG.WEAPONS[id].icon)===key);
      if(!id)return drawChoiceIcon.call(this,ctx,key,x,y,w,h);
      ctx.save();ctx.translate(x,y);this.drawRepresentativeWeapon(ctx,id,Math.min(w,h)*.86);ctx.restore();
    },
    applyPlayerHitEffects(enemy,damage,weapon,source,critical,options){
      const result=applyHit.call(this,enemy,damage,weapon,source,critical,options);
      if(['bow','fireball'].includes(weapon?.id)&&this.particlePool&&this.particles.length<480){
        const color=weapon.id==='bow'?'#dee5cc':'#ffd585';
        for(let i=0;i<3;i++){const a=i*TAU/3+(enemy.id||0)*.7;this.particles.push(this.particlePool.obtain(enemy.x,enemy.y,Math.cos(a)*90,Math.sin(a)*90,color,.18,2));}
      }
      return result;
    },
    drawRepresentativeWeapon(ctx,id,size){
      if(!['sword','shield','bow','fireball'].includes(id))return false;
      ctx.save();ctx.scale(size/32,size/32);ctx.lineWidth=2;ctx.strokeStyle='#151c1d';
      if(id==='sword'){
        ctx.fillStyle='#abc0c5';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(4,-11);ctx.lineTo(3,6);ctx.lineTo(-3,6);ctx.lineTo(-4,-11);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle='#edf5e3';ctx.fillRect(-2,-10,2,15);ctx.fillStyle='#9a6735';ctx.fillRect(-7,5,14,3);ctx.strokeRect(-7,5,14,3);
        ctx.fillStyle='#513727';ctx.fillRect(-2,8,4,8);ctx.fillStyle='#c6a368';ctx.fillRect(-3,15,6,3);
      }else if(id==='shield'){
        ctx.fillStyle='#c0b18b';ctx.beginPath();ctx.moveTo(-11,-13);ctx.lineTo(11,-13);ctx.lineTo(10,5);ctx.lineTo(0,17);ctx.lineTo(-10,5);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle='#345048';ctx.beginPath();ctx.moveTo(-7,-9);ctx.lineTo(7,-9);ctx.lineTo(6,4);ctx.lineTo(0,12);ctx.lineTo(-6,4);ctx.closePath();ctx.fill();
        ctx.fillStyle='#dfcf9b';ctx.fillRect(-1,-9,2,20);ctx.fillRect(-7,-1,14,2);ctx.fillStyle='#f4e1b3';ctx.fillRect(-9,-11,2,2);ctx.fillRect(7,-11,2,2);
      }else if(id==='bow'){
        ctx.strokeStyle='#17221d';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(6,-15);ctx.bezierCurveTo(-15,-9,-15,9,6,15);ctx.stroke();
        ctx.strokeStyle='#a47c43';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#d9ddc0';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(6,-15);ctx.lineTo(6,15);ctx.stroke();
        ctx.fillStyle='#503a27';ctx.fillRect(-10,-4,4,8);
      }else{
        ctx.fillStyle='#682b26';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(10,-5);ctx.lineTo(12,8);ctx.lineTo(4,15);ctx.lineTo(-6,15);ctx.lineTo(-12,6);ctx.lineTo(-6,-6);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();
        ctx.fillStyle='#f38635';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,3);ctx.lineTo(5,11);ctx.lineTo(-4,11);ctx.lineTo(-7,4);ctx.closePath();ctx.fill();ctx.fillStyle='#ffedb1';ctx.fillRect(-2,3,4,7);
      }
      ctx.restore();return true;
    },
    getScenePropFoot(prop){return prop.scene?prop.y:(prop.collisionY??prop.y)+(prop.halfH||prop.radius||0);},
    drawSceneProp(ctx,prop){
      const image=Assets.get(prop.type);if(!image)return;
      const foot=this.getScenePropFoot(prop),scale=prop.scene?Math.min(prop.drawW/image.width,prop.drawH/image.height):.8;
      const w=image.width*scale,h=image.height*scale,p=this.player;
      const obscures=p&&((prop.category==='houses')||(prop.category==='trees')||prop.occludes||(prop.scene&&h>90))&&Math.abs(p.x-prop.x)<w*.4&&p.y<foot&&p.y>foot-h;
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=obscures ? .48 : 1;
      const style=this.levelData?.theme==='village'&&prop.scene
        ?prop.type==='props/cottage_v110'?(prop.landmark?'lit':'cold'):prop.type==='props/stall_v110'?'stall':null:null;
      const surface=style?buildingSurface(image,style):image;
      ctx.drawImage(surface,Math.round(prop.x-w/2),Math.round(foot-h),w,h);ctx.restore();
    },
    bakeSceneContact(ctx,x,y,width,seed){
      ctx.save();ctx.translate(x+5,y+2);ctx.scale(1,.38);
      const radius=Math.max(12,Math.min(72,width*.46)),g=ctx.createRadialGradient(0,0,2,0,0,radius);
      g.addColorStop(0,'rgba(8,12,9,.4)');g.addColorStop(.5,'rgba(8,12,9,.18)');g.addColorStop(1,'rgba(8,12,9,0)');
      ctx.fillStyle=g;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore();
      const rng=makeRNG(seed),frost=this.levelData.theme==='frost';ctx.save();
      for(let n=0;n<8;n++){const dx=(rng()-.5)*width,dy=rng()*10;
        ctx.fillStyle=n%3===0?(frost?'#869ca4':'#71664c'):(frost?'#526c78':'#435038');ctx.globalAlpha=.45;
        ctx.fillRect(Math.round(x+dx),Math.round(y+dy),2+rng()*3,2);}
      ctx.restore();
    },
    generateMap(){
      generateMap.call(this);const c=this.groundTileCache.getContext('2d');
      const village=this.levelData.theme==='village';
      if(village)this.paintVillageDepth(c);
      for(const [i,p] of (this.mapData?.props||[]).entries()){
        const foot=this.getScenePropFoot(p);
        this.bakeSceneContact(c,p.x,foot,p.drawW||Math.max(30,(p.halfW||p.radius||20)*2),this.runSeed^i);
        if(village)this.bakeVillageArchitecture(c,p,foot);
      }
      for(const s of this.levelEncounters||[])if(!['cart','rift'].includes(s.id))this.bakeSceneContact(c,s.x,s.y,70,this.runSeed^0x73697465);
    },
    drawSceneObjective(ctx,site){
      const torch=this.levelData.theme==='frost'||site.id==='camp',modern=this.mapLayoutVersion===3,key=modern&&this.levelData.theme==='frost'?'props/wind_brazier_v120':modern&&this.levelData.theme==='marsh'?'props/tide_monument_v120':torch?'props/torch_v110':'props/altar_v110';
      this.drawSceneProp(ctx,{type:key,x:site.x,y:site.y,scene:true,drawW:modern?96:torch?38:72,drawH:modern?106:torch?80:92});
      if(site.status==='waiting')return;
      // A short warm light highlights the upright fixture, never its trigger radius.
      const y=site.y-(modern?(this.levelData.theme==='frost'?38:66):torch?66:55),g=ctx.createRadialGradient(site.x,y,1,site.x,y,32);
      g.addColorStop(0,'rgba(255,190,75,.17)');g.addColorStop(1,'rgba(255,190,75,0)');
      ctx.fillStyle=g;ctx.fillRect(site.x-32,y-32,64,64);
    }
  });
  const drawEnemyProjectile=EnemyProjectile.prototype.draw;
  EnemyProjectile.prototype.draw=function(ctx){
    drawEnemyProjectile.call(this,ctx);
    ctx.save();ctx.strokeStyle='#ff8e72';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(this.x,this.y,this.radius+1,0,TAU);ctx.stroke();ctx.restore();
  };
})();
