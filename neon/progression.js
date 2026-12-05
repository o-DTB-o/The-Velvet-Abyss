// Run-owned fields travel with the existing save, including saves from older builds.
function runSystems(){
  return S.systems ||= {seed:crypto.getRandomValues(new Uint32Array(1))[0],streams:{},charges:0};
}
function streamSeed(channel){
  const state=runSystems();
  let value=state.streams[channel] ?? (state.seed ^ (channel==='shop'?0x7a9516:channel==='construct'?0x32cc490:channel==='manifest'?0x74b011:channel==='nightshift'?0x1b02ad:channel==='wheel'?0x57af10:channel==='keno'?0x48db71:0x91ae34));
  value=(value+0x6d2b79f5)>>>0;
  state.streams[channel]=value;
  return value;
}
function replayRandom(seed){
  return ()=>{
    seed=(seed+0x6d2b79f5)>>>0;
    let t=Math.imul(seed^(seed>>>15),seed|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
let shopDrawing=false;
function tableRandom(){
  if(typeof S==='undefined'||!S)return Math.random();
  return replayRandom(streamSeed(shopDrawing?'shop':'table'))();
}
const originalMarket=genShop;
genShop=function(){shopDrawing=true;try{originalMarket();}finally{shopDrawing=false;}};
// Extend the original countermeasure system so each floor has exactly one job.
V14_CONTRACTS.find(job=>job.id==='trace').name='Table Hopper';
V14_CONTRACTS.push({id:'exit',name:'Clean Exit',desc:'Voluntarily cash out at 2× or higher in Hi-Lo.'});
function floorJob(){return v14Contract();}
function chooseJob(){
  if(!S||vaActive())return;
  const job=floorJob(),options=V14_CONTRACTS;
  if(job.id){
    const def=options.find(x=>x.id===job.id);
    win95(def.name,def.desc+' · '+(job.done?'Complete':'In progress'),['Close'],()=>{},'');return;
  }
  win95('Floor contracts','Choose one optional job. Earn 200 chips and the Burner Cartridge on first completion, then one charge per completed job.',options.map(x=>x.name+' · '+x.desc),i=>v14Choose(options[i].id),'');
}
function contractSettlement(q){
  if(q.game==='roul')q.pocket=RW.last;
  if(q.manualCash&&runSystems().burner)runSystems().charges++;
}
function rewardJob(){
  const sys=runSystems();
  if(sys.burner)sys.charges++;else sys.burner=true;
  log('Burner Cartridge · '+sys.charges+' market charges','w');
}
function markCash(mult){if(VA_current)VA_current.manualCash=mult;}
function rerollOffer(index){
  const s=runSystems(),old=S.shop.slice();
  if(view!=='shop'||!s.charges||!old[index])return;
  genShop();old[index]=S.shop[index];S.shop=old;s.charges--;render();
}
function chooseRoute(){
  if(view!=='floor'||!S||vaActive()||!v11Ready()||S.vaCircuit||S.v11CallPending||V11_callOpen)return;
  if(S.floor>=7)return originalAdvance();
  const floor=S.floor;
  win95('Choose a firewall','The Icebox grants one extra turn and skips the market. The Back Room costs one turn and discounts opening offers by 25%.',['The Icebox','The Back Room'],i=>{
    if(view!=='floor'||S.floor!==floor)return;
    originalAdvance();if(S.floor!==floor+1||view!=='shop')return;
    S.turns=S.turnsStart=i?11:13;
    if(i){for(const item of S.shop)if(item)item.p=Math.round(item.p*.75);render();}
    else v10Continue();
  },'');
}
const originalAdvance=advance;advance=chooseRoute;
const originalShopScreen=v10Shop;
v10Shop=function(){
  const html=originalShopScreen(),sys=runSystems();
  return html+(sys.charges?'<div class="burner-shop">Burner Cartridge · '+sys.charges+' charges '+S.shop.map((it,i)=>it?'<button onclick="rerollOffer('+i+')">Reroll offer '+(i+1)+'</button>':'').join('')+'</div>':'');
};
function operationsStrip(){
  const job=floorJob(),sys=runSystems();
  const def=V14_CONTRACTS.find(x=>x.id===job.id);
  const label=job.done?'Contract complete':def?def.name+(job.id==='trace'?' · '+job.wins.length+'/2':job.id==='exit'?' · Hi-Lo 2×':''):'Choose floor contract';
  return '<div class="operations"><button onclick="chooseJob()">'+label+'</button>' +(sys.burner?'<span>Burner Cartridge · '+sys.charges+' charges</span>':'')+'</div>';
}
const originalNav=vaNavBar;
vaNavBar=function(){return originalNav().replace('Casino controls\">','Casino controls\">'+operationsStrip());};
const originalReceipt=casinoReceipt;
casinoReceipt=function(room){
  const q=VA_history.find(r=>r.game===room);
  return originalReceipt(room).slice(0,-6)+(q?'<details class="round-slip"><summary>Round #'+q.id+' receipt · '+fmt(q.net)+'</summary>Stake '+fmt(q.stake)+' · Award '+fmt(q.returned)+' · Adjustments '+fmt(q.adjustments)+' · Closing balance '+fmt(q.before+q.net)+(q.inputs?.length?' · '+q.inputs.map(vaEsc).join(' → '):'')+(q.game==='roul'&&q.pocket!=null?' · Pocket '+q.pocket:'')+(q.shift?' · '+q.shift.boards.map((b,i)=>(i===3?'Dividend':'Dispatch '+(i+1))+': '+b.lines.length+' lines').join(' / '):'')+(q.broadcast?' · '+(room==='wheel'?'Sector '+(q.broadcast.sector+1):q.broadcast.hits+' hits · packets '+q.broadcast.draw.join(' '))+' · '+q.broadcast.mult+'×':'')+(q.replay?' · '+q.replay.cascades+ ' cascades <button onclick="reviewConstruct('+q.id+')">Review cascades</button>' :'')+'</details>':'')+'</div>';
};
function audioScale(mode){return mode==='off'?0:mode==='quiet'?.32:1;}
let roomDrone;
function updateAmbience(){
  const enabled=S&&view==='floor'&&!document.hidden&&$('#snd')?.checked&&casinoOptions.ambience!=='off';
  if(!enabled){if(roomDrone){roomDrone.osc.stop();roomDrone=null;}return;}
  try{
    AC ||= new AudioContext();
    if(!roomDrone){const osc=AC.createOscillator(),gain=AC.createGain();gain.gain.value=0;osc.connect(gain).connect(AC.destination);osc.start();roomDrone={osc,gain};}
    roomDrone.osc.frequency.setTargetAtTime(43+Math.max(0,NEON_DIRECTORY.indexOf(tab))*2,AC.currentTime,.4);
    roomDrone.gain.gain.setTargetAtTime(.018*audioScale(casinoOptions.ambience),AC.currentTime,.2);
  }catch{}
}
document.addEventListener('visibilitychange',updateAmbience);
document.addEventListener('change',updateAmbience);
const existingPageMotion=neonMotionPage;
neonMotionPage=function(route){
  existingPageMotion(route);updateAmbience();
  if(view!=='floor')return;
  const job=floorJob();
  if(tab==='deck'&&job.id==='exit'&&!job.done)document.querySelector('.va-hilo')?.classList.add('job-target');
  const receipt=document.querySelector('.casino-receipt');
  if(receipt&&casinoOptions.logSize==='expanded'&&innerWidth<660)receipt.querySelector('details')?.setAttribute('open','');
};
// Reviewing a past result uses a private generator and never enters the wager ledger.
function reviewConstruct(id){
  const q=VA_history.find(r=>r.id===id),r=q?.replay;
  if(r?.version!==1)return;
  const config=r.echo?{...ConstructMath.config,scatterChance:0,overclockScatter:0}:ConstructMath.config;
  const replay=ConstructMath.createRound({...r,rng:replayRandom(r.seed),record:true,config});
  const rows=replay.frames.filter(f=>f.stage==='Evaluate Ways'&&f.amount>0)
    .map((f,i)=>'<div>Purge '+(i+1)+' · '+f.ways.toLocaleString()+' ways · '+fmt(f.amount*r.wager/100)+'</div>');
  win95('Construct round #'+id,'<div class="neon-log-popup">Rules v1 · Seed '+r.seed+'<hr>'+(rows.join('')||'No winning ways')+'<hr>Table return '+fmt(replay.state.paid*r.wager/100)+' · Ledger credit '+fmt(q.returned)+'</div>',['Close'],()=>{},'');
}
// Capture the control label before its click handler can resolve a round.
// A new wager copies its initial input when the ledger entry is opened.
let lastControl='';
document.addEventListener('click',event=>{
  const button=event.target.closest?.('.va-game-body button');
  lastControl=button?(button.getAttribute('aria-label')||button.textContent).trim().slice(0,64):'';
  if(VA_current&&lastControl)(VA_current.inputs ||= []).push(lastControl);
},true);
function roundStamp(){
  const s=runSystems();
  return {rules:'casino-floor-1',floor:S.floor,runSeed:s.seed,
    streams:{...s.streams},inputs:lastControl?[lastControl]:[]};
}
