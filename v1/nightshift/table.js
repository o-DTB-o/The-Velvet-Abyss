// Night Shift occupies the original slots route so saves, relics, and the ledger
// continue to recognise it as the opening-floor slot.
const NightShift=(()=>{
  const stakes=[30,60,120,240],names=['Handset','Fuse','Relay coil','Soldering iron','Pager','Workstation','Exchange','Jumper wild','Pager scatter'];
  const blank=Array.from({length:5},(_,r)=>Array.from({length:3},(_,y)=>(r+y)%5));
  let round=null;
  function data(){return S.nightShift ||= {stake:30,progress:0,volume:0,last:null};}
  function stake(){return S.fsp&&S.floor!==6?S.fspBet||250:data().stake;}
  // A floor-funded service contract is separate from reel winnings and relic boosts.
  function jobsLeft(){
    const d=data();
    return S.floor<3?4-(d.jobFloor===S.floor?d.jobs||0:0):0;
  }
  function signoff(){
    const d=data();
    if(d.jobFloor!==S.floor){d.jobFloor=S.floor;d.jobs=0;}
    d.jobs++;S.bank+=300;
  }
  function setStake(n){if(!vaActive()&&stakes.includes(n)&&!S.fsp){data().stake=n;render(true);}}
  function face(id,rank){return id===4?rank+3:id>=NightMath.WILD?id+2:id;}
  function reels(frame){
    return frame.grid.map((col,x)=>'<div class="ns-reel" style="--reel:'+x+'">'+col.map((id,y)=>{
      const hit=frame.wins.some(w=>x<w.length&&NightMath.lines[w.index][x]===y);
      const art=face(id,frame.rank);
      return '<div class="ns-tile art-'+art+(hit?' ns-hit':'')+'" role="img" aria-label="'+names[art]+'"></div>';
    }).join('')+'</div>').join('');
  }
  function trace(win){
    if(!win)return '';
    const points=NightMath.lines[win.index].slice(0,win.length).map((y,x)=>(10+x*20)+','+((y+.5)*100/3)).join(' ');
    return '<svg class="ns-trace" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+points+'" fill="none" stroke="#ffda7a" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  }
  function choiceButtons(){
    return '<strong>'+ (round.trigger==='pager'?'Priority page received':'Switchboard charged')+'</strong><button onclick="NightShift.route(false)">Take '+fmt(round.safe)+' guaranteed</button><button onclick="NightShift.route(true)">Run blackout board · variable payout</button>';
  }
  function panel(){
    const d=data(),f=(round?.choosing?round.frames[2]:round?.frames[round.i])||(d.last?.frame?.grid?.every(col=>col.length===3)?d.last.frame:null)||{grid:blank,wins:[],rank:1};
    const amount=stake(),progress=round?Math.min(12,round.start+round.i+1):d.progress;
    return '<div class="game ns-game"><section class="ns-scene"><header><small>VELVET MUNICIPAL TELEPHONE • SERVICE CHANNEL 09</small><h2>Night Shift</h2></header><div class="ns-cabinet"><div class="ns-label"><b>64 LINES</b><b data-ns-stage>'+ (f.bonus?'BLACKOUT DIVIDEND':'AFTER-HOURS EXCHANGE')+'</b></div><div class="ns-grid">'+reels(f)+trace(f.wins[0])+'</div><div class="ns-readout" aria-live="polite">'+(round?roundLabel(f):d.last?d.last.message:'One shift buys three boards and uses one turn.')+'</div></div></section>'+
      '<div class="ns-meter"><b>Switchboard</b> <progress max="12" value="'+progress+'"></progress> '+progress+'/12 · '+(S.floor===6?'Echo Ban':names[Math.min(6,4+Math.floor(progress/4))])+'</div>'+
      '<div class="ns-orders">'+(jobsLeft()?jobsLeft()+' paid service calls left · +$300 per paid shift':'Service contract closed for this floor')+'</div><div class="ns-desk"><button onclick="NightShift.help()">Paytable</button>'+stakes.map(n=>'<button aria-pressed="'+(amount===n)+'" '+(round||S.fsp?'disabled':'')+' onclick="NightShift.setStake('+n+')">'+fmt(n)+'</button>').join('')+
      (round?.choosing?choiceButtons():round?'<button onclick="NightShift.finish()">Show result</button>':'<button class="ns-start" '+((S.fsp&&S.floor!==6)||S.turns&&S.bank>=amount?'':'disabled')+' onclick="NightShift.play()">'+(S.fsp&&S.floor!==6?'Use stored shift':'Work shift · '+fmt(amount))+'</button>')+'</div></div>';
  }
  function roundLabel(f){
    const first=f.wins[0];
    return (!f.bonus&&f.scatters>=3?(S.floor===6?'Echo Ban · ':'Priority page received · '):'')+(f.bonus?'Blackout dividend':'Dispatch '+Math.min(3,round.i+1)+'/3')+' · '+(first?f.wins.length+' winning lines · tracing #'+(first.index+1):'No line paid');
  }
  function show(){
    if(!round)return;
    const f=round.frames[round.i];
    if(f.bonus&&!round.route){pickRoute();return;}
    const grid=document.querySelector('.ns-grid');
    if(!grid){finish();return;}
    grid.innerHTML=reels(f)+trace(f.wins[0]);
    const low=neonMotionReduced(),quick=casinoOptions.speed==='quick',tick=quick?38:96;
    const duration=low?75:quick?320:720;
    const scene=grid.closest('.ns-scene');
    scene.classList.toggle('ns-blackout',f.bonus);
    scene.querySelector('[data-ns-stage]').textContent=f.bonus?'BLACKOUT DIVIDEND':names[f.rank+3].toUpperCase()+' ONLINE';
    scene.querySelector('.ns-readout').textContent=roundLabel(f);
    const meter=document.querySelector('.ns-meter');
    const step=Math.min(12,round.start+round.i+1);
    meter.innerHTML='<b>Switchboard</b> <progress max="12" value="'+step+'"></progress> '+step+'/12 · '+names[f.rank+3];
    grid.querySelectorAll('.ns-reel').forEach((el,i)=>{
      if(!low){
        const strip=document.createElement('div');strip.className='ns-feed';
        for(let j=0;j<8;j++){
          const tile=document.createElement('div');tile.className='ns-tile art-'+((i*3+j+round.i)%7);strip.append(tile);
        }
        el.append(strip);
        const feed=strip.animate([{transform:'translateY(-50%)'},{transform:'translateY(0)'}],{duration:duration*.55+i*tick,easing:'cubic-bezier(.15,.2,.2,1)'});
        feed.onfinish=()=>strip.remove();
      }
      if(!low)el.animate([{transform:'translateY(-20%)',filter:'blur(4px)',opacity:.15},{transform:'translateY(2%)',offset:.82},{transform:'translateY(0)',opacity:1}],{duration:duration*.5,delay:i*tick,fill:'backwards',easing:'ease-out'});
      round.timers.push(setTimeout(()=>beep(140+38*i,.032,'triangle',.035),low?0:i*tick));
    });
    const line=grid.querySelector('.ns-trace');
    if(f.bonus){
      beep(82,.18,'sawtooth',.025);
      round.timers.push(setTimeout(()=>beep(164,.18,'triangle',.05),170));
    }
    if(line&&!low)line.animate([{opacity:0},{opacity:1}],{delay:duration*.8,duration:200,fill:'backwards'});
    round.timers.push(setTimeout(()=>{if(++round.i<round.frames.length)show();else finish();},duration+(low?70:quick?330:950)));
  }
  function play(){
    if(view!=='floor'||tab!=='slots'||S.over||vaActive()||S.v11CallPending||V11_callOpen)return;
    if(S.floor===6){S.fsp=0;S.fspBet=0;}
    const cost=stake(),free=S.fsp>0;
    if(free){
      VA_current={...roundStamp(),id:++VA_round,game:'slots',stake:0,before:S.bank,credit:0,adjust:0};
      S.fsp--;
    }else if(!pay(cost))return;
    const d=data(),service=!free&&jobsLeft()>0,seed=streamSeed('nightshift');
    round={...NightMath.shift(replayRandom(seed),cost,d.progress,d.volume,S.floor===6),start:d.progress,i:0,timers:[],cost,seed,free,service};
    busy=true;render(true);show();
  }
  function pickRoute(){
    if(!round||round.choosing)return;
    round.choosing=true;
    round.timers.forEach(clearTimeout);
    const desk=document.querySelector('.ns-desk');
    desk.innerHTML=choiceButtons();
    document.querySelector('.ns-readout').textContent='The power is yours. Bank the settlement or energise one final board.';
    document.querySelector('.ns-scene').classList.add('ns-blackout');
  }
  function route(risk){
    if(!round?.choosing)return;
    round.choosing=false;round.route=risk?'board':'cash';
    if(!risk){
      round.base=Math.round(round.frames.slice(0,-1).reduce((sum,f)=>sum+f.value,0)+round.safe);
      round.frames.pop();finish();return;
    }
    round.i=round.frames.length-1;
    document.querySelector('.ns-desk').innerHTML='<button onclick="NightShift.finish()">Show result</button>';
    show();
  }
  function finish(){
    if(!round)return;
    if(round.frames.at(-1).bonus&&!round.route){pickRoute();return;}
    const r=round;round=null;r.timers.forEach(clearTimeout);
    const d=data();d.progress=r.progress;d.volume=r.volume;
    if(!S.fsp)S.fspBet=0;
    const credit=r.base?award({base:r.base},'slots','V'):0;
    charge('V');
    const bonus=!!r.route;
    if(r.service)signoff();
    const message=(r.route==='cash'?'Guaranteed settlement included · ':bonus?'Blackout dividend included · ':'Shift closed · ')+fmt(credit)+' returned'+(r.service?' · service fee +$300':'');
    d.last={frame:r.frames.at(-1),message};
    VA_current.shift={seed:r.seed,cost:r.cost,bonus,trigger:r.trigger,route:r.route,service:r.service?300:0,boards:r.frames.map(f=>({lines:f.wins.map(w=>w.index+1),value:f.value}))};
    log('NIGHT SHIFT · '+message,credit>r.cost?'w':'l');
    busy=false;vaSettle();render(true);
  }
  function help(){
    win95('Night Shift · Service manual','<div class="ns-manual"><b>Three boards. One stake. One turn.</b><p>Each board uses one third of your shift stake. The five reels show three symbols each. All 64 fixed paths pay for 3, 4 or 5 matching tools from reel one. Jumper wilds substitute for tools, including equipment. An entirely wild match pays as equipment. Ringing pagers are scatters, never wilds. Each line pays its longest match: 0.08×, 0.39× or 2.18× the board stake.</p><p>Every four dispatches your pager becomes a workstation, then an exchange. Equipment lines pay 1×, 2×, then 3× their usual value. Other symbols keep their value.</p><p>On floors 1–3, each of the first four paid shifts also earns a $300 service fee. Three scatter pagers anywhere on a dispatch call the dividend early. Otherwise it arrives after 12 dispatches. At shift end, bank 25% of the cycle’s stakes or risk an exchange-tier board played at 5.5/12 of those stakes. Only one dividend can trigger per shift. Bonus boards do not retrigger. The board can pay zero. Progress follows your run across tables and floors. Echo Ban suppresses the dividend.</p><details><summary>Inspect all 64 routes</summary>'+NightMath.lines.map((p,i)=>'<div>#'+(i+1)+' · '+p.map(y=>y+1).join(' → ')+'</div>').join('')+'</details></div>',['Close'],()=>{},'');
  }
  return {panel,play,finish,route,setStake,stake,help};
})();
NEON_TITLES.slots='Night Shift';
Object.assign(VA_GAMES.find(g=>g[0]==='slots'),{1:'Night Shift',2:'▦',3:'Starter slot · three dispatches per turn'});
CASINO_ROOMS.slots=['Video Slots','Work three dispatches for one low stake. Build the switchboard across shifts to activate Blackout Dividend. Open Paytable for routes and returns.'];
NEW.slots=NightShift.panel;spinSlots=NightShift.play;vaPaytable=NightShift.help;
