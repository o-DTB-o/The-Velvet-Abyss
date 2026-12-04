/* Presentation and ledger adapter. The round is fully calculated before any
   animation. Fast-forward can change playback time, never the result. */
const Construct = (() => {
  const math=ConstructMath;
  const abbreviations=['AN','CT','EN','OP','SE','EX','A','K','Q','J','10','9','☎','▣','ϟ'];
  const featureBuysEnabled=__CONSTRUCT_BUYS__;
  const initial=Array.from({length:6},(_,r)=>Array.from({length:4},(_,i)=>(r+i*4)%14));
  let renderRound=0;
  let playback, betIndex=1, overclock=false, profile='96.05', audio=true;
  const timers={Nudge:180,Spin:410,'Nudge & Expand':530,'Evaluate Ways':530,'Code Purge':300,'Gravity Drop':270,'Breach Meter':180,Settled:150,'Total Breach':700};
  const stageNames={Nudge:'Override nudge',Spin:'Code materializing','Nudge & Expand':'System override','Evaluate Ways':'Winning ways','Code Purge':'Code purge','Gravity Drop':'Recompile','Breach Meter':'Breach meter',Settled:'Signal stable','Total Breach':'System Crash · Total Breach'};
  function store(){return S.construct ||= {last:null};}
  function sound(stage){
    if(!audio||!$('#snd')?.checked)return;
    if(stage==='Spin')beep(72,.135,'triangle',.075);
    if(stage==='Nudge & Expand'){beep(110,.24,'sawtooth',.055);beep(166,.12,'triangle',.04);}
    if(stage==='Code Purge'){beep(740,.05,'square',.027);beep(79,.1,'triangle',.035);}
    if(stage==='Total Breach'){beep(55,.6,'triangle',.09);snd.fan();}
  }
  function symbol(id){
    return '<span class="construct-symbol symbol-'+id+'" title="'+math.symbols[id]+'" role="img" aria-label="'+math.symbols[id]+'">'+
      '<i>'+abbreviations[id]+'</i><small>'+vaEsc(math.symbols[id])+'</small></span>';
  }
  function phase(frame){
    return 'phase-'+(frame.stage||'Ready').toLowerCase().replace(/[^a-z]+/g,'-');
  }
  function tileMarkup(id,key,row,count,marked,converted){
    return '<div class="construct-cell'+(marked?' marked':'')+(converted?' converted':'')+
      '" data-tile="'+key+'" data-symbol="'+id+'" style="top:'+row/count*100+'%;height:'+100/count+'%">'+symbol(id)+'</div>';
  }
  function scene(frame){
    const board=frame||{grid:initial,ways:4096};
    return '<div class="construct-cabinet '+phase(board)+'" style="--construct-rows:'+Math.max(...board.grid.map(c=>c.length))+'">'+
      '<div class="construct-indicators"><b>◉</b><span data-construct-ways>'+board.ways.toLocaleString('en-GB')+' WAYS</span></div>'+
      '<div class="construct-reels" aria-label="Six reels">'+board.grid.map((col,i)=>
        '<div class="construct-reel" style="--rows:'+col.length+'">'+col.map((id,row)=>
          tileMarkup(id,board.tiles?.[i]?.[row]??'initial-'+i+'-'+row,row,col.length,
            board.marked?.includes(i*6+row),board.converted?.includes(id))).join('')+
        '<div class="construct-override-layer" hidden></div></div>').join('')+'</div></div>';
  }
  function reconcile(cabinet,frame,duration){
    const reels=cabinet.querySelectorAll('.construct-reel');
    cabinet.className='construct-cabinet '+phase(frame);
    cabinet.style.setProperty('--construct-phase-time',duration+'ms');
    cabinet.style.setProperty('--construct-rows',Math.max(...frame.grid.map(c=>c.length)));
    cabinet.querySelector('[data-construct-ways]').textContent=frame.ways.toLocaleString('en-GB')+' WAYS';
    const marked=new Set(frame.marked||[]);
    for(const [reel,column] of frame.grid.entries()){
      const track=reels[reel];
      const previousCount=Number(track.style.getPropertyValue('--rows'));
      const oldTiles=Array.from(track.querySelectorAll('.construct-cell'));
      const previous=new Map(oldTiles.map((tile,row)=>[tile.dataset.tile,{tile,row}]));
      const keys=column.map((_,row)=>String(frame.tiles?.[reel]?.[row]??'initial-'+reel+'-'+row));
      const keep=new Set(keys);
      for(const tile of oldTiles)if(!keep.has(tile.dataset.tile))tile.remove();
      const layer=track.lastElementChild;
      const factor=frame.overrides?.[reel]||0;
      if(layer.dataset.factor!==String(factor)){
        layer.dataset.factor=factor;
        layer.hidden=!factor;
        layer.innerHTML=factor?'<span>ϟ</span><b>'+factor+'×</b><small>SYSTEM OVERRIDE</small>':'';
        if(factor)layer.setAttribute('aria-label','Expanded wild reel, '+factor+' times');
        else layer.removeAttribute('aria-label');
      }
      const entering=keys.filter(key=>!previous.has(key)).length;
      track.style.setProperty('--rows',column.length);
      let fresh=0;
      for(const [row,id] of column.entries()){
        const key=keys[row],old=previous.get(key);
        let tile=old?.tile;
        if(!tile){
          layer.insertAdjacentHTML('beforebegin',tileMarkup(id,key,row,column.length,false,false));
          tile=layer.previousElementSibling;
        }else if(tile.dataset.symbol!==String(id)){
          tile.innerHTML=symbol(id);
          tile.dataset.symbol=id;
        }
        if(factor)tile.setAttribute('aria-hidden','true');
        else tile.removeAttribute('aria-hidden');
        tile.classList.toggle('marked',marked.has(reel*6+row));
        tile.classList.toggle('converted',!!frame.converted?.includes(id));
        const nudge=frame.nudges?.[reel];
        const nudgeValue=nudge?.row===row?nudge.factor:0;
        if(nudgeValue){
          let indicator=tile.querySelector('.construct-nudge');
          if(!indicator){
            indicator=document.createElement('span');
            indicator.className='construct-nudge';
            tile.append(indicator);
          }
          indicator.textContent=nudgeValue+'×';
        }else tile.querySelector('.construct-nudge')?.remove();
        const destination=row/column.length*100;
        const change=frame.motion?.[reel]?.[row];
        const fallback=old?old.row/previousCount*100:(fresh++-entering)/column.length*100;
        const origin=change?change.from/change.fromRows*100:fallback;
        const height=100/column.length;
        tile.style.top=destination+'%';
        tile.style.height=height+'%';
        track.insertBefore(tile,layer);
        for(const effect of tile.getAnimations())if(!(effect instanceof CSSAnimation))effect.cancel();
        // Percentage keyframes keep the tile clipped and on-path during resize.
        if(duration&&origin!==destination)tile.animate(
          [{top:origin+'%'},{top:destination+'%'}],
          {duration:duration*.84,delay:frame.stage==='Spin'?reel*duration*.022:0,easing:'cubic-bezier(.2,.7,.36,1)'});
      }
    }
    let cap=cabinet.querySelector('.construct-cap');
    if(frame.stage==='Total Breach'&&!cap){
      cabinet.insertAdjacentHTML('beforeend','<div class="construct-cap"><small>27,000× MAX WIN</small><strong>TOTAL BREACH</strong></div>');
    }else if(frame.stage!=='Total Breach')cap?.remove();
  }
  function status(frame){
    const items=[1,2,3,4,5].map(id=>'<span class="'+(frame?.converted?.includes(id)?'corrupted':'')+'" title="'+math.symbols[id]+'">'+abbreviations[id]+'</span>');
    const meter=[0,1,2,3].map(i=>'<i class="'+(i<(frame?.meter||0)?'charged':'')+'"></i>').join('');
    const wins=(frame?.hits||[]).map(h=>math.symbols[h.id]+' · '+h.length+' reels · '+h.ways+' ways'+(h.factor>1?' · '+h.factor+'× multiplier':''));
    return '<div class="construct-statusbar"><div><small>Breach cascade</small><div class="construct-meter" aria-label="'+(frame?.meter||0)+' of 4">'+meter+'</div></div>'+
      '<div><small>Corrupted characters</small><div class="construct-corruption">'+items.join('')+'</div></div>'+
      '<div><small>Anomaly multiplier</small><b>'+ (frame?.anomaly||1)+'×</b></div>'+
      '<div><small>Breach spins</small><b>'+(frame?.left||0)+'</b></div></div>'+
      '<div class="construct-stagefeed" role="status"><b>'+(stageNames[frame?.stage]||'Ready to jack in')+'</b>'+(wins.length?' · '+vaEsc(wins.join(' / ')):'')+'</div>';
  }
  function controls(){
    const bet=BETS[betIndex];
    return '<div class="construct-controls"><label>Base bet<select aria-label="Construct base bet" onchange="Construct.setBet(this.value)" '+(playback?'disabled':'')+'>'+
      BETS.map((value,i)=>'<option value="'+i+'" '+(i===betIndex?'selected':'')+'>'+fmt(value)+'</option>').join('')+'</select></label>'+
      '<div><small>Round stake</small><b>'+fmt(bet*(overclock?3:1))+'</b></div>'+
      '<div><small>Round win</small><b data-construct-win>'+fmt(playback ? playback.frame.paid*playback.wager/100 : store().last?.returned||0)+'</b></div>'+
      '<div><small>Balance</small><b>'+fmt(S.bank)+'</b></div>'+
      '<button onclick="Construct.toggleAudio()" aria-pressed="'+audio+'">'+(audio?'Audio on':'Audio off')+'</button>'+
      (playback?'<button class="play" onclick="Construct.skip()">Show result</button>':'<button class="play construct-spin" onclick="Construct.play()" '+(S.turns<1||S.bank<bet*(overclock?3:1)?'disabled':'')+'>Spin</button>')+'</div>';
  }
  function panel(){
    const frame=playback?.frame||store().last?.frame;
    return '<section class="game construct-table"><div class="construct-atlas" aria-label="Symbol reference">'+
      math.symbols.map((_,id)=>symbol(id)).join('')+'</div>'+
      '<div class="construct-deck"><aside class="construct-sidebar"><div class="construct-logo"><small>THE</small><b>CONSTRUCT</b><span>VELVET ABYSS</span></div>'+
      '<div class="construct-side-actions">'+(featureBuysEnabled?'<button onclick="Construct.buyMenu()" '+(playback?'disabled':'')+'>Buy Breach</button>':'')+
      '<button onclick="Construct.toggleClock()" aria-pressed="'+overclock+'" '+(playback?'disabled':'')+'>Overclock <b>3×</b></button>'+
      '<button onclick="Construct.paytable()">Paytable</button></div></aside><div data-construct-scene>'+scene(frame)+'</div></div>'+
      '<div data-construct-status>'+status(frame)+'</div>'+controls()+'</section>';
  }
  function showFrame(round,duration=0,withSound=true){
    const cabinet=$('[data-construct-scene] .construct-cabinet');
    if(!cabinet)return;
    reconcile(cabinet,round.frame,duration);
    $('[data-construct-status]').innerHTML=status(round.frame);
    $('[data-construct-win]').textContent=fmt(round.frame.paid*round.wager/100);
    if(withSound)sound(round.frame.stage);
  }
  function finish(round){
    if(round!==playback)return;
    clearTimeout(round.timer);
    const last=round.frames.at(-1);
    round.frame=last;
    showFrame(round,0,false);
    // The quote may apply normal Velvet Abyss run adjustments. The same
    // advertised hard cap applies to the credited return as well as the math.
    const base=Math.round(round.result.paid*round.wager/100);
    const returned=base?award({base,cap:math.CAP*round.wager/100},'construct','V'):0;
    store().last={frame:last,bet:round.wager,win:round.result.paid,returned};
    log('CONSTRUCT · '+round.result.cascades+' cascades · returned '+fmt(returned)+(round.result.capped?' · TOTAL BREACH':''),returned>round.cost?'w':'l');
    playback=null;busy=false;vaSettle();render(true);
  }
  function next(round){
    if(round!==playback)return;
    if(++round.index>=round.frames.length){finish(round);return;}
    round.frame=round.frames[round.index];
    const lowMotion=casinoOptions.motion==='off'||casinoMotionPreference.matches;
    const time=round.frame.amount>=5000 ? Math.max(800,timers[round.frame.stage]||180) : timers[round.frame.stage]||180;
    const factor=lowMotion?.16:casinoOptions.speed==='quick'?.58:1;
    const duration=Math.max(30,time*factor);
    showFrame(round,lowMotion||document.hidden?0:duration);
    round.timer=setTimeout(()=>next(round),duration);
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&playback)showFrame(playback,0,false);
  });
  function play(tier=0){
    if(view!=='floor'||tab!=='construct'||vaActive()||S.over||S.turns<1)return;
    if(tier&&(!featureBuysEnabled||![100,200,500,'mystery'].includes(tier)))return;
    if(tier&&S.floor===6){log('ECHO BAN · Feature buys unavailable on this floor','l');return;}
    const wager=BETS[betIndex];
    const cost=wager*(tier?(tier==='mystery'?200:tier):overclock?3:1);
    if(!pay(cost))return;
    const buy=tier==='mystery'?[10,13,16][rnd(3)]:({100:10,200:13,500:16})[tier]||0;
    log('CONSTRUCT · '+(buy?buy+' purchased Breach Spins':overclock?'Overclock active':'Base spin')+' · '+fmt(cost),'w');
    // Echo Ban cancels natural features here just as it does at Velvet Slots.
    const config=S.floor===6?{...math.config,scatterChance:0,overclockScatter:0}:math.config;
    const lastBoard=store().last?.frame;
    while(lastBoard?.tiles?.[0]?.[0]?.startsWith?.('round-'+(renderRound+1)+'-'))renderRound++;
    const seed=streamSeed("construct");
    const {state:result,frames}=math.createRound({rng:replayRandom(seed),profile,overclock,buy,config,record:true,tilePrefix:'round-'+(++renderRound)});
    if(VA_current)VA_current.replay={version:1,seed,profile,buy,overclock,echo:S.floor===6,wager,cascades:result.cascades};
    busy=true;
    playback={result,frames,index:-1,frame:store().last?.frame||{grid:initial,ways:4096,paid:0},wager,cost};
    render(true);
    next(playback);
  }
  function buyMenu(){
    const bet=BETS[betIndex];
    const options=[[100,'10 spins'],[200,'13 spins'],[500,'16 spins'],['mystery','Mystery · 10, 13 or 16 spins']];
    const choices=options.map(([tier,label])=>{
      const cost=bet*(tier==='mystery'?200:tier);
      return '<button '+(S.bank<cost||S.floor===6?'disabled ':'')+'onclick="this.closest(\'.win95\').remove();Construct.play('+ (tier==='mystery'?"\'mystery\'":tier)+')">'+label+' · '+fmt(cost)+'</button>';
    });
    win95('Buy System Breach','<p>Spend fictional chips and one turn. Mystery starts with an equally likely 10, 13 or 16 spins.</p><div class="construct-buy">'+choices.join('')+'</div>',['Close'],()=>{},'');
  }
  function paytable(){
    const rows=math.pays.map((values,id)=>'<tr><th>'+vaEsc(math.symbols[id])+'</th>'+values.map(n=>'<td>'+(n/100).toFixed(2)+'×</td>').join('')+'</tr>').join('');
    win95('The Construct · Paytable','<div class="construct-help"><p>All ways start on Reel 1. Each way uses at least one natural symbol. Hardlines trigger Breach Spins on the initial drop. Every spin shares a single Cache reveal. System Override wild multipliers add.</p>'+
      '<table><thead><tr><th>Symbol</th><th>3</th><th>4</th><th>5</th><th>6</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p>Overclock costs 3× the base bet. The return cap is 27,000×. RTP figures below name design targets. See the prototype simulation for measured returns.</p>'+
      '<label for="construct-profile">Math preset</label> <select id="construct-profile" onchange="Construct.profile(this.value)" '+(playback?'disabled':'')+'>'+
      Object.keys(math.profiles).map(p=>'<option value="'+p+'" '+(p===profile?'selected':'')+'>'+p+'% target</option>').join('')+'</select></div>',['Close'],()=>{},'');
  }
  return {panel,play,paytable,buyMenu,syncScene(){
    const cabinet=$('[data-construct-scene] .construct-cabinet');
    const board=playback?.frame||store().last?.frame;
    if(cabinet&&board)reconcile(cabinet,board,0);
  },stake(){return BETS[betIndex]*(overclock?3:1);},skip(){if(playback)finish(playback);},toggleClock(){if(!playback){overclock=!overclock;render(true);}},
    setBet(i){if(!playback&&BETS[Number(i)]!==undefined){betIndex=Number(i);render(true);}},profile(p){if(!playback&&Object.hasOwn(math.profiles,p))profile=p;},
    toggleAudio(){audio=!audio;const button=$('.construct-controls button[aria-pressed]');if(button){button.textContent=audio?'Audio on':'Audio off';button.setAttribute('aria-pressed',String(audio));}}};
})();
VA_GAMES.push(['construct','The Construct','ϟ','Six reels · cascading all-ways slot']);
NEON_TITLES.construct='The Construct';
NEON_DIRECTORY.splice(1,0,'construct');
CASINO_ROOMS.construct=['Video Slots','Activate six reels and win across three or more adjacent reels from the left. Open the paytable for payouts, Overclock, Glitch Caches and the System Breach bonus.'];
NEW.construct=Construct.panel;
