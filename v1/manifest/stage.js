// The DOM underlay also serves as the renderer on devices without WebGL.
const ManifestStage=(()=>{
  let app,host,previous=new Map(),gridSpin,priorBoard;
  function dispose(){
    if(app){app.destroy(true,{children:true,texture:false,baseTexture:false});app=null;}
    host=null;previous.clear();gridSpin=null;priorBoard=null;
  }
  function draw(frame,spin,stake){
    const grid=document.querySelector('.mf-grid');
    if(!grid)return;
    if(host!==grid){
      host=grid;
      if(app)grid.append(app.view);
      else try{
        app=new PIXI.Application({width:600,height:500,backgroundAlpha:0,antialias:true,autoStart:false});
        app.view.setAttribute('aria-hidden','true');grid.append(app.view);
      }catch{app=null;}
    }
    grid.querySelectorAll('.mf-cell').forEach(el=>el.remove());
    const opening=gridSpin!==spin&&spin!=='idle';
    if(gridSpin!==spin)previous.clear();
    gridSpin=spin;
    if(app){app.ticker.stop();app.ticker.remove(tick);app.stage.removeChildren().forEach(s=>s.destroy());}
    const motions=[],next=new Map(),low=neonMotionReduced();
    // Roll the previous strip out as the committed opening strip rolls in.
    if(app&&opening&&priorBoard&&!low){
      priorBoard.forEach((tile,i)=>{
        const sprite=PIXI.Sprite.from('art/manifest/'+tile.kind+'.webp');
        sprite.anchor.set(.5);sprite.width=sprite.height=92;
        const start=Math.floor(i/6)*100+50,delay=i%6*26;
        sprite.position.set(i%6*100+50,start);app.stage.addChild(sprite);
        motions.push({sprite,start,end:start+500,delay});
      });
    }
    priorBoard=frame.board;
    const incoming=Array(6).fill(0);
    frame.board.forEach((tile,i)=>{if(!previous.has(tile.id))incoming[i%6]++;});
    frame.board.forEach((tile,i)=>{
      const cell=document.createElement('div'),x=i%6,y=Math.floor(i/6);
      const src='art/manifest/'+tile.kind+'.webp',name=ManifestMath.names[tile.kind];
      cell.className='mf-cell'+(frame.clear?.includes(i)?' mf-match':'');
      const amount=tile.value?(tile.value*stake).toLocaleString('en-US',{maximumFractionDigits:2}):'';
      cell.setAttribute('aria-label',name+(amount?' '+amount:''));
      cell.innerHTML='<img alt="" src="'+src+'">'+(amount?'<b>'+amount+'</b>':'');
      grid.append(cell);
      const end=y*100+50,old=previous.get(tile.id);
      const start=low||spin==='idle'?end:old??(end-100*incoming[x]);
      const delay=x*26;
      if(!app&&!low&&start!==end){
        cell.querySelector('img').animate([{transform:'translateY('+((start-end)/.92)+'%)'},{transform:'translateY(0)'}],{duration:360,delay,fill:'backwards',easing:'cubic-bezier(.32,.02,.2,1)'});
      }
      next.set(tile.id,end);
      if(app){
        const sprite=PIXI.Sprite.from(src);sprite.anchor.set(.5);
        // Width stays fixed even if the texture arrives after the first paint.
        const size=()=>{sprite.width=sprite.height=92;};
        size();if(!sprite.texture.baseTexture.valid)sprite.texture.baseTexture.once('loaded',()=>{if(!sprite.destroyed){size();app?.render();}});
        sprite.position.set(x*100+50,start);app.stage.addChild(sprite);
        motions.push({sprite,start,end,delay,bank:frame.bank>0&&tile.value>0});
      }
    });
    grid.classList.toggle('mf-pixi',!!app);previous=next;
    if(!app)return;
    const start=performance.now();
    function tick(){
      const elapsed=performance.now()-start;
      for(const m of motions){
        const t=low?1:Math.max(0,Math.min(1,(elapsed-m.delay)/360));
        m.sprite.y=m.start+(m.end-m.start)*t*t*(3-2*t);
        if(m.bank&&!low){m.sprite.y+=(500-m.end)*t*t;m.sprite.alpha=1-t;}
      }
      if(low||elapsed>=490)app.ticker.stop();
    }
    if(app._manifestTick)app.ticker.remove(app._manifestTick);
    app._manifestTick=tick;app.ticker.add(tick);tick();app.render();app.ticker.start();
  }
  return {draw,dispose};
})();
