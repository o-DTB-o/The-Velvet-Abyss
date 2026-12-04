// Both cabinets resolve their complete outcome before playback. Reveal clocks have
// no access to the generator. Only finish() can credit an active wager.
const Broadcast=(()=>{
  const modes=['On Air','Cut One Wire','Dead Air'];
  const sectors=[
    [1,0,1.8,1,0,1.8,1,0,1.8,1,0,1.8],
    [0,2,0,0,2,0,3.2,0,2,0,0,2],
    [0,0,0,2,0,0,0,0,0,9.2,0,0]
  ];
  const returns=[0,0,2,8,100];
  let highFloor=0,active=null;
  try{highFloor=Number(localStorage.getItem('abyss-broadcast-floor'))||0;}catch{}
  function unlocked(room){
    if(S&&S.floor>highFloor){
      highFloor=S.floor;
      try{localStorage.setItem('abyss-broadcast-floor',String(highFloor));}catch{}
    }
    return highFloor>=(room==='wheel'?2:4);
  }
  function state(){return S.broadcast ||= {mode:0,marks:[],last:{}};}
  function lockText(room){return 'Clear Floor '+(room==='wheel'?2:4)+' to unlock';}
  function canEdit(room){return view==='floor'&&tab===room&&S&&!S.over&&!vaActive()&&unlocked(room);}
  function pickMode(i){if(canEdit('wheel')&&sectors[i]){state().mode=i;render(true);
      if(!neonMotionReduced())document.querySelectorAll(".disc circle").forEach((bulb,j)=>bulb.animate([{opacity:.1},{opacity:1}],{duration:220,delay:j*25}));
      beep(180+i*45,.06,"triangle",.035);}}
  function mark(n){
    if(!canEdit('keno')||!Number.isInteger(n)||n<1||n>32)return;
    const a=state().marks;
    if(a.includes(n))a.splice(a.indexOf(n),1);
    else if(a.length<4)a.push(n);
    render(true);
  }
  function draw(rng){
    const pool=Array.from({length:32},(_,i)=>i+1);
    return Array.from({length:8},()=>pool.splice(Math.floor(rng()*pool.length),1)[0]);
  }
  function sectorQuote(mult){
    const b=bt('wheel');
    const quoted=v11Quote(b*mult,'wheel','O',{stake:b}).v;
    return S.bank-b+quoted+(S.ins?Math.max(0,b-quoted):0)>=v11Target();
  }
  function disc(){
    const values=sectors[state().mode];
    const last=state().last.wheel;
    const pos=active?.room==='wheel'?active.sector:last?.sector;
    const turn=pos==null?0:-pos*30;
    const parts=values.map((m,i)=>{
      const gold=sectorQuote(m),fill=m===0?'#301b32':m>2?'#a13653':m===1?'#33534c':'#765334';
      return '<g transform="rotate('+i*30+' 120 120)"><path d="M120 120 L92.56 17.61 A106 106 0 0 1 147.44 17.61 Z" fill="'+fill+'" stroke="'+(gold?'#a8ffd5':'#c58d60')+'" stroke-width="'+(gold?3:1)+'"/><circle cx="120" cy="22" r="2.3" fill="'+(gold?'#adffda':'#faaf73')+'"/><text x="120" y="52" text-anchor="middle" fill="#fff0c8">'+(m?m+'×':'—')+'</text></g>';
    }).join('');
    return '<div class="broadcast-wheel"><svg viewBox="0 0 240 240" role="img" aria-label="Twelve equal prize sectors"><g class="disc" style="transform:rotate('+turn+'deg)">'+parts+'</g><circle cx="120" cy="120" r="21" fill="#301a25" stroke="#efbf78" stroke-width="4"/><text x="120" y="124" text-anchor="middle" fill="#ffe5ab">VA</text><path d="M110 3 H130 L120 24 Z" fill="#fff5c7" stroke="#3b2326"/></svg></div>';
  }
  function panel(room){
    const wheel=room==='wheel',s=state(),pending=active?.room===room;
    const locked=!unlocked(room);
    const buttons=wheel?modes.map((m,i)=>'<button aria-pressed="'+(s.mode===i)+'" '+(locked||pending?'disabled':'')+' onclick="Broadcast.pickMode('+i+')">'+m+'</button>').join(''):'';
    const cells=Array.from({length:32},(_,i)=>{
      const n=i+1,selected=s.marks.includes(n),seen=!pending&&s.last.keno?.draw.includes(n);
      return '<button data-address="'+n+'" aria-label="Address '+n+'" aria-pressed="'+selected+'" class="'+(seen?'received':'')+'" '+(locked||pending?'disabled':'')+' onclick="Broadcast.mark('+n+')">'+String(n).padStart(2,'0')+'</button>';
    }).join('');
    const last=s.last[room];
    const report=last?(wheel?modes[last.mode]+' · Sector '+(last.sector+1):last.hits+' matches · '+last.draw.join(' '))+' · '+fmt(last.credit)+' returned':'';
    const info=wheel?sectors[s.mode].filter(sectorQuote).length+'/12 reach ransom + reserve · mint outline':'Mark 4 of 32 · receive 8 packets · 2 hits pay 2× · 3 pay 8× · 4 pay 100×';
    return '<div class="game broadcast-game"><section class="broadcast-set '+room+'"><header><small>'+ (wheel?'CHANNEL 13 • PIRATE SYNDICATION':'NETWORK 32 • PACKET INTERCEPT')+'</small><h2>'+NEON_TITLES[room]+'</h2></header>'+
      (wheel?disc():'<div class="packet-board">'+cells+'</div>')+
      '<output aria-live="polite">'+(locked?lockText(room):pending?'Signal acquired…':report||(wheel?'Choose a broadcast':'Select four addresses'))+'</output></section>'+
      '<div class="broadcast-desk">'+buttons+'<p>'+info+'</p>'+vaBet(room)+(pending?'<button onclick="Broadcast.finish()">Show result</button>':'<button class="broadcast-go" '+(locked||!S.turns||S.bank<bt(room)||(!wheel&&s.marks.length!==4)?'disabled':'')+' onclick="Broadcast.play()"> '+(wheel?'Spin wheel':'Intercept packets')+'</button>')+'</div></div>';
  }
  function play(){
    const room=tab;
    if(!['wheel','keno'].includes(room)||!canEdit(room)||!S.turns)return;
    const s=state(),wheel=room==='wheel',marks=s.marks.slice(),stake=bt(room);
    if(!wheel&&marks.length!==4||!pay(stake))return;
    const seed=streamSeed(room),rng=replayRandom(seed);
    const r={room,seed,stake,mode:s.mode,marks,handles:[]};
    if(wheel){r.sector=Math.floor(rng()*12);r.mult=sectors[s.mode][r.sector];}
    else{r.draw=draw(rng);r.hits=r.draw.filter(n=>marks.includes(n)).length;r.mult=returns[r.hits];}
    active=r;busy=true;render(true);
    const ms=neonMotionReduced()?60:casinoOptions.speed==='quick'?680:3100;
    if(wheel){
      if(!neonMotionReduced()){
        for(let tick=0;tick<26;tick++){
          r.handles.push(setTimeout(()=>{if(active===r)beep(330-tick*4,.018,'triangle',.035);},ms*Math.pow(tick/26,1.65)));
        }
      }
      const el=document.querySelector('.disc');
      if(el&&!neonMotionReduced())el.animate([{transform:'rotate('+(-30*(s.last.wheel?.sector||0))+'deg)'},{transform:'rotate('+(1440-r.sector*30)+'deg)'}],{duration:ms,easing:'cubic-bezier(.12,.68,.15,1)'});
    }else r.draw.forEach((n,i)=>r.handles.push(setTimeout(()=>{
      if(active!==r)return;
      const target=document.querySelector('[data-address="'+n+'"]');
      target?.classList.add('received');
      if(target&&!neonMotionReduced()){
        const board=target.parentElement, pulse=document.createElement('i');
        pulse.className='packet-pulse';board.append(pulse);
        const x=target.offsetLeft+target.offsetWidth/2,y=target.offsetTop+target.offsetHeight/2;
        const motion=pulse.animate([{transform:'translate(0,0)',opacity:0},{opacity:1,offset:.15},{transform:'translate('+x+'px,'+y+'px)',opacity:.4}],{duration:Math.min(280,ms/8)});
        motion.onfinish=()=>pulse.remove();
      }
      const hit=marks.includes(n);
      document.querySelector('.broadcast-set output').textContent='Packet '+(i+1)+'/8 · Address '+n+(hit?' · MATCH':'');
      beep(hit?760:240,.04,'sine',.04);
    },ms*i/8)));
    r.handles.push(setTimeout(finish,ms+45));
  }
  function finish(){
    const r=active;if(!r)return;
    active=null;r.handles.forEach(clearTimeout);delete r.handles;
    r.credit=r.mult?award({base:r.stake*r.mult},r.room,'O'):0;
    charge('O');state().last[r.room]=r;
    if(VA_current)VA_current.broadcast={...r};
    log(NEON_TITLES[r.room]+' · '+(r.room==='wheel'?modes[r.mode]+' · sector '+(r.sector+1):r.hits+' matches')+' · '+r.mult+'× · '+fmt(r.credit),'w');
    busy=false;vaSettle();render(true);
  }
  return {panel,play,finish,pickMode,mark,unlocked,lockText};
})();
NEON_TITLES.wheel='Dead Air';NEON_TITLES.keno='Dead Drop Keno';
Object.assign(VA_GAMES.find(g=>g[0]==='wheel'),{1:'Dead Air',3:'Pirate broadcast · 12 equal sectors'});
VA_GAMES.push(['keno','Dead Drop Keno','⌁','Intercept eight packets · mark four addresses']);
NEON_DIRECTORY.push('keno');BX.keno=1;
CASINO_ROOMS.wheel=['Arcade','Each of the twelve sectors is equally likely. Select a wire setting before spinning. All three offer 93⅓% mean base return. Mint outlines show sectors whose quoted credit covers ransom and reserve before separate run rewards.'];
CASINO_ROOMS.keno=['Arcade','Mark four addresses. Eight distinct packets arrive from 32. Two matches return 2×, three return 8×, and four return 100× stake. Mean base return is 92.35% before run modifiers.'];
NEW.wheel=()=>Broadcast.panel('wheel');NEW.keno=()=>Broadcast.panel('keno');
const broadcastPage=neonMotionPage;
neonMotionPage=function(route){
  broadcastPage(route);
  if(!S)return;
  for(const room of ['wheel','keno']){
    const open=Broadcast.unlocked(room),tile=document.querySelector('.va-tile.va-'+room+' small');
    if(tile&&!open)tile.textContent=Broadcast.lockText(room);
  }
};
