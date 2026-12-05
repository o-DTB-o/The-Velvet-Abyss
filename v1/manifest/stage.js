// The DOM underlay also serves as the renderer on devices without WebGL.
const ManifestStage=(()=>{
  let app,host,previous=new Map(),gridSpin;
  function dispose(){
    if(app){app.destroy(true,{children:true,texture:false,baseTexture:false});app=null;}
    host=null;previous.clear();gridSpin=null;
  }
  function draw(frame,spin,stake){
    const grid=document.querySelector('.mf-grid');
    if(!grid)return;
    if(host!==grid){
      dispose();host=grid;
      try{
        app=new PIXI.Application({width:600,height:500,backgroundAlpha:0,antialias:true,autoStart:false});
        app.view.setAttribute('aria-hidden','true');grid.append(app.view);
      }catch{app=null;}
    }
    grid.querySelectorAll('.mf-cell').forEach(el=>el.remove());
    if(gridSpin!==spin)previous.clear();
    gridSpin=spin;
    if(app){app.ticker.stop();app.ticker.remove(tick);app.stage.removeChildren().forEach(s=>s.destroy());}
    const motions=[],next=new Map(),low=neonMotionReduced();
    frame.board.forEach((tile,i)=>{
      const cell=document.createElement('div'),x=i%6,y=Math.floor(i/6);
      const src='art/manifest/'+tile.kind+'.webp',name=ManifestMath.names[tile.kind];
      cell.className='mf-cell'+(frame.clear?.includes(i)?' mf-match':'');
      const amount=tile.value?(tile.value*stake).toLocaleString('en-US',{maximumFractionDigits:2}):'';
      cell.setAttribute('aria-label',name+(amount?' '+amount:''));
      cell.innerHTML='<img alt="" src="'+src+'">'+(amount?'<b>'+amount+'</b>':'');
      grid.append(cell);
      if(app){
        const sprite=PIXI.Sprite.from(src);sprite.anchor.set(.5);
        // Width stays fixed even if the texture arrives after the first paint.
        const size=()=>{sprite.width=sprite.height=92;};
        size();if(!sprite.texture.baseTexture.valid)sprite.texture.baseTexture.once('loaded',()=>{if(!sprite.destroyed){size();app?.render();}});
        const end=y*100+50,old=previous.get(tile.id);
        const start=low?end:old??(end-110);
        sprite.position.set(x*100+50,start);app.stage.addChild(sprite);
        motions.push({sprite,start,end,bank:frame.bank>0&&tile.value>0});next.set(tile.id,end);
      }
    });
    grid.classList.toggle('mf-pixi',!!app);previous=next;
    if(!app)return;
    const start=performance.now();
    function tick(){
      const t=low?1:Math.min(1,(performance.now()-start)/(frame.bank?360:205));
      for(const m of motions){
        m.sprite.y=m.start+(m.end-m.start)*(1-(1-t)**3);
        if(m.bank&&!low){m.sprite.y+=(500-m.end)*t*t;m.sprite.alpha=1-t;}
      }
      if(t===1)app.ticker.stop();
    }
    if(app._manifestTick)app.ticker.remove(app._manifestTick);
    app._manifestTick=tick;app.ticker.add(tick);tick();app.render();app.ticker.start();
  }
  return {draw,dispose};
})();
