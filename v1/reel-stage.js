// Live reel presentation. The engine supplies every tile, its identity and its
// movement. Nothing in this file can draw a gameplay outcome or settle a wager.
(() => {
  'use strict';
  const WIDTH = 960, HEIGHT = 560;
  const graphics = new Map();
  const pictures = new Map();
  let active = null, unsupported = false;
  const labels = {
    construct: ['ANOMALY','CARETAKER','ENFORCER','OPERATOR','SEER','EXILE','A','K','Q','J','10','9','HARDLINE','GLITCH CACHE','OVERRIDE'],
    slots: ['HANDSET','FUSE','RELAY COIL','IRON','PAGER','WORKSTATION','EXCHANGE','WILD','SCATTER']
  };

  function picture(room,id) {
    if (room==='construct' && id>5 && id!==12 && id!==13) return null;
    const key=room+id;
    if (!pictures.has(key)) {
      const image=new Image();
      pictures.set(key,image);
      image.onload=()=>{
        // Refresh the texture in place so a late image never restarts the animation.
        const asset=graphics.get(key);
        if (asset) { paint(asset.canvas,room,id,image); asset.texture.baseTexture.update(); }
        if (active?.room===room) active.draw(performance.now());
      };
      image.src=(window.VELVET_ART_ROOT||'art/')+(room==='slots'?'nightshift':'construct')+'/'+id+'.webp';
    }
    const image=pictures.get(key);
    return image.complete&&image.naturalWidth ? image:null;
  }
  function paint(canvas,room,id,image) {
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const copper=room==='slots', label=labels[room][id]||'?';
    ctx.clearRect(0,0,w,h);
    const grd=ctx.createRadialGradient(w*.43,h*.42,0,w*.5,h*.45,w*.75);
    grd.addColorStop(0,copper?'#244334':'#143c2b');grd.addColorStop(1,'#040c0b');
    ctx.fillStyle=grd;ctx.fillRect(0,0,w,h);
    if (image) {
      const crop=Math.min(image.width/w,image.height/h),sw=w*crop,sh=h*crop;
      ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)*.36,sw,sh,2,2,w-4,h-4);
    } else {
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#0c2016';ctx.strokeStyle=copper?'#ffd487':'#a7ffd0';
      ctx.shadowColor=copper?'#e69936':'#32e78d';ctx.shadowBlur=9;ctx.lineWidth=2;
      const glyph=copper?['☎','⏛','Ω','⌁','▧','▤','▦','W','✷'][id]:id===12?'☎':id===13?'▣':id===14?'ϟ':label;
      ctx.font='bold 108px Georgia,serif';ctx.fillText(glyph,w/2,h*.48);ctx.strokeText(glyph,w/2,h*.48);
      ctx.restore();
    }
    const caption=(copper && id>=7 && !image)||(!copper && (id<6||id>=12));
    if(caption){
      ctx.fillStyle='#061010de';ctx.fillRect(2,h-24,w-4,22);
      ctx.fillStyle=copper?'#ffdc92':'#c2e6c8';ctx.font='bold 15px monospace';ctx.textAlign='center';
      ctx.fillText(label,w/2,h-8);
    }
    ctx.strokeStyle=copper?'#ac7b45':'#aa915d';ctx.lineWidth=3;ctx.strokeRect(1,1,w-2,h-2);
    ctx.strokeStyle='#39392a';ctx.lineWidth=1;ctx.strokeRect(5,5,w-10,h-10);
  }
  function tileTexture(room,id) {
    const key=room+id;
    if (!graphics.has(key)) {
      const canvas=document.createElement('canvas');canvas.width=200;canvas.height=160;
      paint(canvas,room,id,picture(room,id));
      graphics.set(key,{canvas,texture:PIXI.Texture.from(canvas)});
    }
    return graphics.get(key).texture;
  }
  const reduced=()=>document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches||
    (typeof casinoOptions!=='undefined' && casinoOptions.motion==='off');

  // A stable parent anchors the canvas even when the accessible reel markup is rebuilt.
  class ReelView {
    constructor(room,grid) {
      this.room=room;this.grid=grid;this.anchor=grid.parentElement;
      this.app=new PIXI.Application({width:WIDTH,height:HEIGHT,antialias:false,backgroundColor:0x07100c,autoStart:false,
        resolution:1,powerPreference:'low-power'});
      this.canvas=this.app.view;this.canvas.className='velvet-reel-canvas';
      this.canvas.setAttribute('aria-hidden','true');
      this.group=new PIXI.Container();this.effects=new PIXI.Graphics();
      this.app.stage.addChild(this.group,this.effects);this.cells=new Map();
      this.anchor.classList.add('velvet-reel-anchor');this.anchor.append(this.canvas);this.grid.classList.add('velvet-engine-grid');
      this.resize=new ResizeObserver(()=>this.place());this.resize.observe(grid);this.resize.observe(this.anchor);this.place();
      if(room==='slots')this.readNight('Ready',performance.now(),0);
      else this.readConstruct();
    }
    place(){
      const grid=this.grid.getBoundingClientRect(),box=this.anchor.getBoundingClientRect();
      Object.assign(this.canvas.style,{left:(grid.left-box.left-this.anchor.clientLeft)+'px',
        top:(grid.top-box.top-this.anchor.clientTop)+'px',width:grid.width+'px',height:grid.height+'px'});
    }
    readNight(stage,start,duration,expandedReel){
      const reels=[...this.grid.querySelectorAll(':scope > .ns-reel')];
      const marked=[],columns=reels.map((reel,x)=>[...reel.querySelectorAll(':scope > .ns-tile')].map((tile,y)=>{
        if(tile.classList.contains('ns-hit'))marked.push(x*6+y);
        return Number([...tile.classList].find(c=>/^art-\d+$/.test(c))?.slice(4) || 0);
      }));
      const points=this.grid.querySelector('.ns-trace polyline')?.getAttribute('points')
        ?.trim().split(/\s+/).map(pair=>pair.split(',').map(Number));
      this.frame({grid:columns,marked,points,stage,expandedReel},duration,start);
    }
    readConstruct(){
      const reels=[...this.grid.querySelectorAll('.construct-reel')],tiles=[],marked=[],converted=[],overrides=[];
      const grid=reels.map((reel,x)=>{
        const cells=[...reel.querySelectorAll('.construct-cell')];tiles[x]=[];
        overrides[x]=Number(reel.querySelector('.construct-override-layer')?.dataset.factor||0);
        return cells.map((el,y)=>{
          tiles[x].push(el.dataset.tile);
          if(el.classList.contains('marked'))marked.push(x*6+y);
          const id=Number(el.dataset.symbol);if(el.classList.contains('converted'))converted.push(id);
          return id;
        });
      });
      this.frame({grid,tiles,marked,converted,overrides,stage:'Ready'},0);
    }
    frame(data,duration,start=performance.now()){
      if(!data.grid.length||!data.grid.every(col=>col.length))return;
      const used=new Set(),marked=new Set(data.marked||[]);
      for(const old of this.exiting||[])old.sprite.destroy();
      this.exiting=[];
      // The previous physical strip leaves the window as its replacement arrives.
      // This keeps the cabinet full even during a long staggered stop.
      if(this.room==='slots'&&data.stage==='Dispatch'&&duration&&!reduced())for(const original of this.cells.values()){
        const copy=new PIXI.Sprite(original.sprite.texture);
        copy.position.set(original.x+1,original.y+1);copy.width=original.w-2;copy.height=original.h-2;
        this.group.addChildAt(copy,0);this.exiting.push({sprite:copy,y:original.y,reel:original.reel});
      }
      this.data=data;this.start=start;this.duration=reduced()?0:duration;
      for(const [x,col] of data.grid.entries()){
        const width=WIDTH/data.grid.length,height=HEIGHT/col.length;
        for(const [y,id] of col.entries()){
          const key=String(data.tiles?.[x]?.[y]??(x+'-'+y));
          used.add(key);
          let cell=this.cells.get(key);const texture=tileTexture(this.room,id);
          if(!cell){cell={sprite:new PIXI.Sprite(texture)};this.cells.set(key,cell);this.group.addChild(cell.sprite);}
          const motion=data.motion?.[x]?.[y],sprite=cell.sprite;
          const target=y*height;
          const from=data.stage==='Dispatch'?target-HEIGHT:motion?motion.from/motion.fromRows*HEIGHT:
            data.stage==='Spin'?target-HEIGHT:cell.y??target;
          Object.assign(cell,{x:x*width,y:target,w:width,h:height,from,reel:x,row:y,id,marked:marked.has(x*6+y)});
          sprite.texture=texture;sprite.width=width-2;sprite.height=height-2;
        }
      }
      for(const [key,cell] of this.cells)if(!used.has(key)){cell.sprite.destroy();this.cells.delete(key);}
      this.updateBadges(data);
      cancelAnimationFrame(this.raf);this.draw(this.start);
    }
    updateBadges(data){
      if(this.badges)this.badges.destroy({children:true});
      this.badges=new PIXI.Container();this.app.stage.addChild(this.badges);
      const w=WIDTH/data.grid.length;
      const add=(text,x,y,size)=>{
        const tag=new PIXI.Text(text,{fontFamily:'monospace',fontSize:size,fontWeight:'bold',align:'center',fill:'#e4ffe8',stroke:'#0a3927',strokeThickness:5});
        tag.anchor.set(.5);tag.position.set(x,y);this.badges.addChild(tag);
      };
      for(let x=0;x<data.grid.length;x++){
        if(data.overrides?.[x]){
          const plate=new PIXI.Graphics();plate.lineStyle(4,0x8debb8).beginFill(0x0d3526,.94).drawRect(x*w+3,3,w-6,HEIGHT-6).endFill();
          this.badges.addChild(plate);add('ϟ',(x+.5)*w,HEIGHT*.37,110);add(data.overrides[x]+'×',(x+.5)*w,HEIGHT*.58,46);
          add('OVERRIDE',(x+.5)*w,HEIGHT*.68,20);
        }else if(data.nudges?.[x]){
          const n=data.nudges[x]; add(n.factor+'×',(x+.78)*w,(n.row+.77)*HEIGHT/data.grid[x].length,22);
        }
        for(const [y,id] of data.grid[x].entries())if(data.converted?.includes(id) && !data.overrides?.[x])
          add('W',(x+.86)*w,(y+.18)*HEIGHT/data.grid[x].length,18);
      }
    }
    draw(now){
      if(!this.data)return;
      const d=this.data,fx=this.effects,ns=this.room==='slots';
      const t=this.duration?Math.min(1,Math.max(0,(now-this.start)/this.duration)):1;
      fx.clear();
      for(const old of this.exiting||[]){
        const delay=old.reel*.065,p=Math.min(1,Math.max(0,(t-delay)/(1-delay)));
        old.sprite.y=old.y+1+HEIGHT*(1-Math.pow(1-p,3));
      }
      for(const cell of this.cells.values()){
        const {sprite,w,h,x,y,from,reel,marked,id}=cell;
        const delay=ns&&d.stage==='Dispatch'?reel*.08:d.stage==='Spin'?reel*.025:0;
        const stop=ns&&d.stage==='Dispatch'?.68+reel*.08:1;
        const p=Math.min(1,Math.max(0,(t-delay)/(stop-delay)));
        const eased=ns?1-Math.pow(1-p,3):p*p*(3-2*p);
        sprite.position.set(x+1,from+(y-from)*eased+1);sprite.alpha=1;
        if(ns && d.stage==='Dispatch' && p<1){
          // A second strip fills the opening above the moving register.
          const top=sprite.y+HEIGHT;
          if(top<HEIGHT){fx.beginFill(0xd29c57,.22).drawRect(x+4,top+2,w-8,3).endFill();}
        }
        if(ns&&d.stage==='Dispatch'&&p>.87&&id===8){
          const intensity=p===1?.72:Math.max(0,1-Math.abs(p-.95)*20);
          fx.lineStyle(3,0xffa837,intensity).drawRect(x+4,y+4,w-8,h-8).lineStyle(0);
        }
        if(marked){
          const purge=d.stage==='Code Purge';
          if(purge)sprite.alpha=1-.94*p;
          const tone=ns?0xf5bd65:0x85fbb2;
          fx.lineStyle(3,tone,purge?1-p:ns?p:.9).drawRect(x+3,y+3,w-6,h-6).lineStyle(0);
          if(purge&&p<1){
            for(let i=0;i<12;i++){
              const dx=(Math.sin(i*7+reel)*.42)*w,dy=(Math.cos(i*3+row)*.43)*h;
              fx.beginFill(tone,(1-p)*.8).drawRect(x+w/2+dx*(.3+p),y+h/2+dy*(.3+p)+p*p*14,3+i%5,2+i%3).endFill();
            }
          }
        }
      }
      if(ns&&d.stage==='Expand'&&d.expandedReel>=0&&t<1){
        const width=WIDTH/d.grid.length,x=d.expandedReel*width;
        fx.beginFill(0xffdd83,(1-t)*.36).drawRect(x,0,width,HEIGHT).endFill();
        fx.lineStyle(5,0xffdd83,1-t).drawRect(x+3,3,width-6,HEIGHT-6).lineStyle(0);
        const sweep=HEIGHT*t;
        fx.beginFill(0xffe8af,(1-t)*.8).drawRect(x+4,sweep,width-8,4).endFill();
        for(let i=0;i<8;i++){
          const px=x+width*(.12+((i*17)%67)/100);
          fx.beginFill(0xffc772,(1-t)*.9).drawRect(px,sweep-30-i*5,3,3+i%4).endFill();
        }
      }
      if(ns&&d.points?.length && t>.8){
        fx.lineStyle(3,0xffd17e,Math.min(1,(t-.8)*5));
        d.points.forEach(([x,y],i)=>i?fx.lineTo(x*WIDTH/100,y*HEIGHT/100):fx.moveTo(x*WIDTH/100,y*HEIGHT/100));
      }
      this.app.renderer.render(this.app.stage);
      cancelAnimationFrame(this.raf);
      if(t<1)this.raf=requestAnimationFrame(n=>this.draw(n));
    }
    destroy(){
      cancelAnimationFrame(this.raf);this.resize.disconnect();
      this.grid.classList.remove('velvet-engine-grid');this.anchor.classList.remove('velvet-reel-anchor');
      this.app.destroy(true,{children:true,texture:false,baseTexture:false});
    }
  }
  window.velvetReelStage=(room,host=document)=>{
    const selector=room==='construct'?'.construct-reels':room==='slots'?'.ns-grid':null;
    const grid=selector&&(host?.querySelector(selector)||document.querySelector(selector));
    if(active&&active.grid!==grid){active.destroy();active=null;}
    if(!grid||unsupported||!window.PIXI)return;
    if(active){active.place();return;}
    try{active=new ReelView(room,grid);}
    catch(error){unsupported=true;grid.classList.remove('velvet-engine-grid');grid.parentElement.querySelector('.velvet-reel-canvas')?.remove();console.warn('Using accessible reel surface:',error.message);}
  };
  window.velvetNightFrame=(grid,stage,start,duration,expandedReel)=>{
    if(active?.room!=='slots'||active.grid!==grid)return false;
    active.readNight(stage,start,duration,expandedReel);return true;
  };
  window.velvetConstructFrame=(frame,duration)=>{
    if(active?.room==='construct' && active.grid.isConnected)active.frame(frame,duration);
  };
})();
