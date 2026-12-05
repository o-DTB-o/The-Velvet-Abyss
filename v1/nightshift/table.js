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
  function strongest(frame){return frame.wins.reduce((best,win)=>!best||win.value>best.value?win:best,null);}
  function trace(win){
    if(!win)return '';
    const points=NightMath.lines[win.index].slice(0,win.length).map((y,x)=>(10+x*20)+','+((y+.5)*100/3)).join(' ');
    return '<svg class="ns-trace" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+points+'" fill="none" stroke="#ffda7a" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  }
  function hasLead(){return data().leadFloor===S.floor&&!data().leadUsed;}
  function earnLead(receipt){
    if(S.floor===6||data().leadFloor===S.floor||receipt.stake<=0||receipt.manualCash<2||
      !Number.isFinite(receipt.manualCash)||!['hilo','mines'].includes(receipt.game))return;
    if(receipt.game==='hilo'&&typeof HL!=='undefined'&&HL?.s>=8)return;
    const state=data();
    state.leadFloor=S.floor;state.leadUsed=false;
    log('NIGHT SHIFT · Switchboard lead acquired. Trace an alternative on your next call.','w');
  }
  const descriptions={overload:'Four spins · expanding jumpers',collection:'Four drops · bank coin symbols',blackout:'Three picks · hidden credits and a booster'};
  function offer(id,alternative=false){
    return `<button class="ns-offer ns-${id}" onclick="NightShift.route('${id}')" ${alternative?'data-lead-offer':''}><b>${NightMath.featureNames[id]}</b><small>${descriptions[id]}</small></button>`;
  }
  function choiceButtons(){
    return '<div class="ns-call-title"><span aria-hidden="true">☎</span><b>'+(round.trigger==='pager'?'Priority page received':'Switchboard charged')+'</b></div>'+
      `<button onclick="NightShift.route('cash')">Take ${fmt(round.safe)} guaranteed</button>`+offer(round.offers[0])+
      (round.offers[1]?(round.traced?offer(round.offers[1],true):'<button onclick="NightShift.traceLead()">Trace switchboard lead</button>'):'');
  }
  function panel(){
    const d=data(),f=(round?.choosing?round.frames[2]:round?.frames[round.i])||(d.last?.frame?.grid?.every(col=>col.length===3)?d.last.frame:null)||{grid:blank,wins:[],rank:1};
    const amount=stake(),progress=round?Math.min(12,round.start+round.i+1):d.progress;
    return '<div class="game ns-game"><section class="ns-scene"><header><small>VELVET MUNICIPAL TELEPHONE • SERVICE CHANNEL 09</small><h2>Night Shift</h2></header><div class="ns-cabinet"><div class="ns-label"><b>64 LINES</b><b data-ns-stage>'+ (f.bonus?'OVERLOAD':'AFTER-HOURS EXCHANGE')+'</b></div><div class="ns-grid">'+reels(f)+trace(strongest(f))+'</div><div class="ns-readout" aria-live="polite">'+(round?roundLabel(f):d.last?d.last.message:'One shift buys three boards and uses one turn.')+'</div></div></section>'+
      '<div class="ns-meter"><b>Switchboard</b> <progress max="12" value="'+progress+'"></progress> '+progress+'/12 · '+(S.floor===6?'Echo Ban':names[Math.min(6,4+Math.floor(progress/4))])+'</div>'+
      '<div class="ns-orders">'+(jobsLeft()?jobsLeft()+' paid service calls left · +$300 per paid shift':'Service contract closed for this floor')+(hasLead()?' · SWITCHBOARD LEAD READY':'')+'</div><div class="ns-desk"><button onclick="NightShift.help()">Paytable</button>'+stakes.map(n=>'<button aria-pressed="'+(amount===n)+'" '+(round||S.fsp?'disabled':'')+' onclick="NightShift.setStake('+n+')">'+fmt(n)+'</button>').join('')+
      (round?.choosing?choiceButtons():round?'<button onclick="NightShift.finish()">Show result</button>':'<button class="ns-start" '+((S.fsp&&S.floor!==6)||S.turns&&S.bank>=amount?'':'disabled')+' onclick="NightShift.play()">'+(S.fsp&&S.floor!==6?'Use stored shift':'Work shift · '+fmt(amount))+'</button>')+'</div></div>';
  }
  function roundLabel(f){
    const first=strongest(f);
    return (!f.bonus&&f.scatters>=3?(S.floor===6?'Echo Ban · ':'Priority page received · '):'')+(f.bonus?'Overload':'Dispatch '+Math.min(3,round.i+1)+'/3')+' · '+(first?f.wins.length+' winning lines · tracing #'+(first.index+1):'No line paid');
  }
  // The controller owns one timeline. The renderer samples the same elapsed time,
  // and audio cues are emitted from the same timestamps. Skipping cancels that clock.
  function stopClock(){
    if (!round?.clock) return;
    clearTimeout(round.clock);
    round.clock=null;
  }
  function show(){
    if(!round)return;
    const current=round;
    const f=current.frames[current.i];
    const grid=document.querySelector('.ns-grid');
    if(!grid){finish();return;}
    const scene=grid.closest('.ns-scene');
    const low=neonMotionReduced(),quick=casinoOptions.speed==='quick';
    const reelTime=low?0:quick?250:440;
    const expansion=f.bonus&&f.expandedReel>=0;
    const revealAt=expansion?reelTime+80:0;
    const duration=low?90:(revealAt||reelTime)+(expansion?430:f.bonus?380:quick?150:310);
    const start=performance.now();
    const events=[];
    for(let i=0;i<5;i++)events.push([reelTime*(.68+i*.08),()=>beep(140+38*i,.032,'triangle',.035)]);
    function paint(frame,phase,at,ms){
      grid.innerHTML=reels(frame)+trace(strongest(frame));
      scene.querySelector('.ns-readout').textContent=phase==='Expand'
        ? 'Relay '+(f.expandedReel+1)+' expanded · '+f.wins.length+' winning lines'
        : roundLabel(frame);
      const rendered=globalThis.velvetNightFrame?.(grid,phase,at,ms,f.expandedReel);
      if(!rendered&&ms&&phase==='Dispatch')for(const [index,reel] of [...grid.querySelectorAll('.ns-reel')].entries()){
        reel.animate([{transform:'translateY(-16%)',opacity:.65},{transform:'translateY(0)',opacity:1}],
          {duration:ms*.68,delay:ms*.08*index,easing:'ease-out',fill:'backwards'});
      }
    }
    scene.classList.toggle('ns-blackout',f.bonus);
    scene.classList.remove('ns-ringing');
    scene.querySelector('[data-ns-stage]').textContent=f.bonus
      ? 'OVERLOAD · '+(current.i-2)+' / '+NightMath.FREE_SPINS
      : names[f.rank+3].toUpperCase()+' ONLINE';
    const meter=document.querySelector('.ns-meter');
    const step=Math.min(12,current.start+current.i+1);
    meter.innerHTML='<b>Switchboard</b> <progress max="12" value="'+step+'"></progress> '+step+'/12 · '+names[f.rank+3];
    paint(expansion&&!low?{...f,grid:f.initial,wins:[]}:f,'Dispatch',start,reelTime);
    if(expansion&&!low)events.push([revealAt,()=>{
      paint(f,'Expand',start+revealAt,310);
      beep(90,.15,'sawtooth',.04);
    }]);
    events.push([revealAt||reelTime,()=>{
      if(!f.value)return;
      const readout=scene.querySelector('.ns-readout');
      const tally=document.createElement('strong');
      tally.className='ns-dispatch-win';
      tally.textContent=' · '+fmt(f.value)+' board return';
      readout.append(tally);
    }]);
    const cues=low?events.slice(-1):events;
    let index=0;
    function tick(){
      if(round!==current)return;
      const elapsed=performance.now()-start;
      while(index<cues.length&&cues[index][0]<=elapsed)cues[index++][1]();
      if(elapsed>=duration){
        current.clock=null;
        if(++current.i<current.frames.length)show();
        else if(current.trigger&&!current.route)pickRoute();else finish();
        return;
      }
      current.clock=setTimeout(tick,Math.max(1,Math.min(cues[index]?.[0]??duration,duration)-elapsed));
    }
    tick();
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
    round={...NightMath.shift(replayRandom(seed),cost,d.progress,d.volume,S.floor===6,hasLead()),start:d.progress,i:0,clock:null,cost,seed,free,service};
    busy=true;render(true);show();
  }
  function pickRoute(){
    if(!round||round.choosing)return;
    round.choosing=true;
    stopClock();
    const desk=document.querySelector('.ns-desk');
    desk.innerHTML=choiceButtons();
    const meter=document.querySelector('.ns-meter');
    const step=Math.min(12,round.start+3);
    meter.innerHTML='<b>Switchboard</b> <progress max="12" value="'+step+'"></progress> '+step+'/12';
    document.querySelector('[data-ns-stage]').textContent='INCOMING CALL';
    document.querySelector('.ns-readout').textContent='The switchboard is ringing. Take the quote or answer the call.';
    document.querySelector('.ns-scene').classList.add('ns-blackout','ns-ringing');
    beep(460,.18,'triangle',.045);
  }
  function traceLead(){
    if(!round?.choosing||round.traced||!round.offers[1]||!hasLead())return;
    data().leadUsed=true;
    round.traced=true;
    document.querySelector('.ns-desk').innerHTML=choiceButtons();
    document.querySelector('[data-lead-offer]')?.focus();
  }
  function featureSurface(content){
    const scene=document.querySelector('.ns-scene');
    scene.classList.remove('ns-ringing');
    const desk=document.querySelector('.ns-desk');
    desk.innerHTML=round.route==='blackout'?'':'<button onclick="NightShift.finish()">Show result</button>';
    // Keep the reel cabinet mounted behind the interactive feature.
    let surface=scene.querySelector('.ns-feature');
    if(!surface){
      surface=document.createElement('section');
      surface.className='ns-feature';
      scene.append(surface);
      scene.querySelector('.ns-cabinet').hidden=true;
    }
    surface.classList.add('ns-feature-'+round.route);
    surface.innerHTML=content;
    return surface;
  }
  function showCollection(){
    const spin=round.i;
    const frame=round.feature[spin];
    const chips=frame.coins.map((coin,index)=>'<span class="ns-coin '+(coin?'has-coin':'')+
      '" style="--slot:'+index+'">'+(coin?fmt(coin):'—')+'</span>').join('');
    featureSurface('<h3>Collection Run</h3><p>Drop '+(spin+1)+' / '+round.feature.length+'</p><div class="ns-coin-row">'+chips+
      '</div><div class="ns-collector'+(frame.collector?' is-online':'')+'">'+
      (frame.collector?'COLLECTOR ONLINE · '+fmt(frame.value):'COLLECTOR OFFLINE')+'</div><output>Banked '+fmt(round.total)+'</output>');
    const active=round;
    const low=neonMotionReduced();
    round.clock=setTimeout(()=>{
      if(active!==round)return;
      const bank=document.querySelector('.ns-feature output');
      round.total+=frame.value;
      bank.textContent='Banked '+fmt(round.total);
      if(frame.collector&&frame.value&&!low)beep(320,.15,'triangle',.035);
      round.clock=setTimeout(()=>{
        if(active!==round)return;
        if(++round.i<round.feature.length)showCollection();else finish();
      },low?55:220);
    },low?30:640);
  }
  function showBlackout(){
    const sockets=round.feature.map((socket,i)=>{
      const pick=round.picks.indexOf(i);
      const value=round.picks.slice(0,pick).some(index=>round.feature[index]==='boost')?2:1;
      return '<button class="ns-breaker" onclick="NightShift.pick('+i+')" '+(pick>=0||round.picks.length===3?'disabled':'')+
        '><span aria-hidden="true" class="ns-lever"></span><span>Relay '+(i+1)+'</span>'+
        (pick<0?'':('<strong>'+(socket==='boost'?'2× next cash picks':fmt(socket*value))+'</strong>'))+'</button>';
    }).join('');
    return featureSurface('<h3>Blackout Board</h3><p>'+(3-round.picks.length)+' picks left · '+round.multiplier+
      '× live multiplier</p><div class="ns-breakers">'+sockets+'</div><output role="status">Recovered '+fmt(round.total)+
      '</output>'+(round.picks.length===3?'<button onclick="NightShift.finish()">Bank and return</button>':''));
  }
  function pick(index){
    if(round?.route!=='blackout'||round.picks.length>=3||
      !Number.isInteger(index)||!Object.hasOwn(round.feature,index)||round.picks.includes(index))return;
    round.picks.push(index);
    const result=NightMath.blackoutAward(round.feature,round.picks);
    round.total=result.value;round.multiplier=result.multiplier;
    const surface=showBlackout();
    const reveal=surface.querySelectorAll('.ns-breaker')[index];
    if(!neonMotionReduced())reveal.animate([{filter:'brightness(1.9)'},{filter:'brightness(1)'}],{duration:380});
    beep(round.feature[index]==='boost'?460:215,.15,'triangle',.045);
    (surface.querySelector('.ns-breaker:enabled')||surface.querySelector('button[onclick="NightShift.finish()"]'))?.focus();
  }
  function route(id){
    if(!round?.choosing)return;
    if(id!=='cash'&&id!==round.offers[0]&&(!round.traced||id!==round.offers[1]))return;
    round.choosing=false;round.route=id;round.total=0;
    if(id==='cash'){finish();return;}
    round.feature=round.payload[id];
    if(id==='collection'){
      round.i=0;showCollection();
    }else if(id==='blackout'){
      round.picks=[];round.multiplier=1;showBlackout().querySelector('button')?.focus();
    }else{
      round.frames.push(...round.feature);round.i=3;
      document.querySelector('.ns-desk').innerHTML='<button onclick="NightShift.finish()">Show result</button>';
      show();
    }
  }
  function finish(){
    if(!round)return;
    if(round.trigger&&!round.route){pickRoute();return;}
    if(round.route==='blackout'&&round.picks.length!==3)return;
    const extra=round.route==='cash'?round.safe:round.route==='blackout'?round.total:
      (round.feature||[]).reduce((sum,frame)=>sum+frame.value,0);
    stopClock();const r=round;round=null;
    const d=data();d.progress=r.progress;d.volume=r.volume;
    if(!S.fsp)S.fspBet=0;
    const base=Math.round(r.base+extra);
    const credit=base?award({base},'slots','V'):0;
    charge('V');
    const bonus=!!r.route;
    if(r.service)signoff();
    const message=(r.route==='cash'?'Guaranteed settlement included · ':bonus?NightMath.featureNames[r.route]+' included · ':'Shift closed · ')+fmt(credit)+' returned'+(r.service?' · service fee +$300':'');
    d.last={frame:r.frames.at(-1),message};
    VA_current.shift={seed:r.seed,cost:r.cost,bonus,trigger:r.trigger,route:r.route,service:r.service?300:0,featureAward:extra,leadTraced:!!r.traced,picks:r.picks?.map(index=>({relay:index+1,outcome:r.feature[index]})),collection:r.route==='collection'?r.feature:undefined,boards:r.frames.map(f=>({lines:f.wins.map(w=>w.index+1),value:f.value}))};
    log('NIGHT SHIFT · '+message,credit>r.cost?'w':'l');
    busy=false;vaSettle();render(true);
  }
  function help(){
    win95('Night Shift · Service manual','<div class="ns-manual"><b>Three boards. One stake. One turn.</b><p>Each board uses one third of your shift stake. The five reels show three symbols each. All 64 fixed paths pay for 3, 4 or 5 matching tools from reel one. Jumper wilds substitute for tools, including equipment. An entirely wild match pays as equipment. Ringing pagers are scatters, never wilds. Each line pays its longest match: 0.08×, 0.39× or 2.18× the board stake.</p><p>Every four dispatches your pager becomes a workstation, then an exchange. Equipment lines pay 1×, 2×, then 3× their usual value. Other symbols keep their value.</p><p>On floors 1–3, each of the first four paid shifts also earns a $300 service fee. Three scatter pagers anywhere on a dispatch call the dividend early. Otherwise it arrives after 12 dispatches. At shift end, bank 25% of the cycle’s stakes or answer one call. Overload gives four spins. Collection Run drops coins on four boards and banks them when a Collector lands. On Blackout Board, open three relays and look for a booster that doubles later cash picks. Cashing out at 2× or more in Hi-Lo or Cashier Tap gives one lead per floor. Spend it to reveal a second feature choice. An eligible jumper expands one entire reel per spin. Free spins cost zero turns, cannot retrigger, and can pay zero. Only one feature can trigger per shift. Progress follows your run across tables and floors. Echo Ban suppresses the dividend.</p><details><summary>Inspect all 64 routes</summary>'+NightMath.lines.map((p,i)=>'<div>#'+(i+1)+' · '+p.map(y=>y+1).join(' → ')+'</div>').join('')+'</details></div>',['Close'],()=>{},'');
  }
  return {panel,play,finish,route,traceLead,pick,earnLead,hasLead,setStake,stake,help};
})();
NEON_TITLES.slots='Night Shift';
Object.assign(VA_GAMES.find(g=>g[0]==='slots'),{1:'Night Shift',2:'▦',3:'Starter slot · three dispatches per turn'});
CASINO_ROOMS.slots=['Video Slots','Work three dispatches for one low stake. Build the switchboard across shifts to receive a bonus call. Open Paytable for routes and returns.'];
NEW.slots=NightShift.panel;spinSlots=NightShift.play;vaPaytable=NightShift.help;

const settleBeforeNightLead=contractSettlement;
contractSettlement=function(receipt){settleBeforeNightLead(receipt);NightShift.earnLead(receipt);};
