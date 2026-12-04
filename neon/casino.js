// The casino page owns the navigation, game mount and log. Round rendering
// refreshes their contents through the legacy engine, without remounting the page.
function neonMountFloor(markup) {
  const host = $('#view');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const nextNav = template.content.querySelector('.va-nav');
  const nextLayout = template.content.querySelector('.va-layout');
  const layout = host.querySelector(':scope > .va-layout[data-casino-page]');
  if (!layout) {
    nextLayout.dataset.casinoPage = '';
    host.replaceChildren(template.content);
    return;
  }

  const nav = host.querySelector(':scope > .va-nav');
  if (nav.innerHTML !== nextNav.innerHTML) {
    const scroll = nav.scrollLeft;
    nav.replaceChildren(...nextNav.childNodes);
    nav.scrollLeft = scroll;
  }
  const stage = layout.querySelector('.va-stage');
  const nextStage = nextLayout.querySelector('.va-stage');
  const sameRoom = stage.dataset.g === nextStage.dataset.g;
  const focused = document.activeElement;
  const restoreControl = sameRoom && stage.contains(focused) ? focused.getAttribute('onclick') : null;
  if (!sameRoom) stage.scrollTop = 0;
  if(sameRoom && stage.dataset.g==='construct'){
    const liveScene=stage.querySelector('[data-construct-scene]');
    const nextScene=nextStage.querySelector('[data-construct-scene]');
    if(liveScene && nextScene)nextScene.replaceWith(liveScene);
  }
  stage.dataset.g = nextStage.dataset.g;
  stage.replaceChildren(...nextStage.childNodes);

  const wire = layout.querySelector('.va-wire');
  const nextWire = nextLayout.querySelector('.va-wire');
  const log = wire.querySelector('#log');
  log.replaceChildren(); // The engine repopulates this node from the session.
  nextWire.querySelector('#log').replaceWith(log);
  wire.replaceChildren(...nextWire.childNodes);
  if(restoreControl)queueMicrotask(()=>{
    if(document.activeElement!==document.body || stage.dataset.g!==nextStage.dataset.g)return;
    const button=Array.from(stage.querySelectorAll('button:not(:disabled)'))
      .find(control=>control.getAttribute('onclick')===restoreControl);
    button?.focus({preventScroll:true});
  });
}

const CASINO_ROOMS = {
  slots: ['Video Slots', 'All 25 paylines are active. Three or more matching symbols from the left can pay. Scatters open the Armory, the bonus wheel and free spins. Open Paytable for symbol returns and line diagrams.'],
  bj: ['Card Tables', 'Play against the dealer. Blackjack pays 3:2. Hit or stand on your turn. Double, split and insurance appear when available. The dealer hits soft 17.'],
  roul: ['Card Tables', 'Select a chip, then place it on the layout. You can undo, clear or repeat your bets. Outside bets cover groups of pockets. The table shows base returns and any Lightning numbers.'],
  crash: ['Arcade', 'Set your stake and optional auto cash-out before starting. The multiplier rises until the connection fails. Cash out during the round to secure the return.'],
  mines: ['Arcade', 'Choose your risk and start a grid. Safe picks increase the multiplier. Cash out to collect it, or reveal another tile. A mine forfeits the stake and applies the displayed security fine.'],
  hilo: ['Card Tables', 'Predict whether the next card is higher or lower. Ties redraw. Each correct call raises the return. Cash out or keep the streak going.'],
  plinko: ['Arcade', 'Set rows and risk, then drop a chip. Each pocket shows its multiplier before you play. The result settles when the chip lands.'],
  wheel: ['Arcade', 'Spin the wheel under the fixed pointer. A wedge can return chips, award spins, or affect your run. Check the outcome legend before you play.'],
  sicbo: ['Card Tables', 'Pick Small, Big or Any Triple and roll three dice. Small and Big exclude triples. Small and Big pay 1:1. Any Triple pays 30:1.'],
  baccarat: ['Card Tables', 'Bet on Player, Banker or Tie. Closest to nine wins. Player pays 1:1, Banker 0.95:1 and Tie 8:1. A tie returns Player or Banker stakes. Third cards follow the baccarat tableau.']
};
const CASINO_PICK_LABELS = {
  sicbo: ['4–10 · 1:1', '11–17 · 1:1', 'Three alike · 30:1'],
  baccarat: ['Pays 1:1', 'Pays 0.95:1', 'Pays 8:1']
};
const CASINO_SETTINGS_KEY = 'velvet-abyss-neon-presentation';
const casinoDefaults = { theme:'violet', cabinet:'phosphor', cards:'lattice', motion:'system', text:'normal', crt:'low', speed:'normal', ambience:'off', cues:'standard', musicLevel:'standard', logSize:'compact', pin:'contract' };
let casinoOptions = {...casinoDefaults};
try {
  const saved = JSON.parse(localStorage.getItem(CASINO_SETTINGS_KEY));
  for (const key of Object.keys(casinoDefaults)) if (typeof saved?.[key] === 'string') casinoOptions[key] = saved[key];
} catch {}
const casinoMotionPreference = matchMedia('(prefers-reduced-motion: reduce)');

function casinoApplySettings() {
  const app = $('#app');
  for (const [key,value] of Object.entries(casinoOptions)) app.dataset[key] = value;
}
function casinoSettings() {
  const choices = {
    pin:['Pinned readout',['contract','relic']], logSize:['Mobile log',['compact','expanded']], ambience:['Room ambience',['off','quiet','standard']], cues:['Game cues',['quiet','standard','off']], musicLevel:['Music volume',['quiet','standard','off']], theme: ['Browser trim', ['violet','teal','amber']],
    cabinet: ['Slot cabinet', ['phosphor','amber','ice']],
    cards: ['Card backs', ['lattice','circuit','chevron']],
    motion: ['Transitions', ['system','off']],
    text: ['Text size', ['normal','large']],
    crt: ['CRT intensity', ['off','low','high']],
    speed: ['Paid reel speed', ['normal','quick']]
  };
  const dropdown = ([key,[label,options]]) => '<label>'+label+'<select onchange="casinoSet(\''+key+'\',this.value)">'+
    options.map(value=>'<option '+(casinoOptions[key]===value?'selected ':'')+'value="'+value+'">'+value+'</option>').join('')+'</select></label>';
  const audio = [['snd','Table sound'],['chip','Chiptune']].map(([id,label])=>{
    const toggle = document.getElementById(id);
    return toggle ? '<label>'+label+'<input type="checkbox" '+(toggle.checked?'checked ':'')+
      'onchange="document.getElementById(\''+id+'\').click()"></label>' : '';
  }).join('');
  win95('Casino preferences','<div class="casino-preferences">'+Object.entries(choices).map(dropdown).join('')+audio+'</div>',['Close'],()=>{},'');
}
function casinoSet(key,value) {
  if (!Object.hasOwn(casinoDefaults,key)) return;
  casinoOptions[key] = value;
  casinoApplySettings();
  try { localStorage.setItem(CASINO_SETTINGS_KEY,JSON.stringify(casinoOptions)); } catch {}
}
opts = casinoSettings;
casinoApplySettings();

function casinoHelp(room) {
  win95(NEON_TITLES[room],' <p>'+vaEsc(CASINO_ROOMS[room][1])+'</p>',['Close'],()=>{},'');
}
function casinoTheater(button) {
  const active = $('#app').classList.toggle('casino-theater');
  button.setAttribute('aria-pressed', String(active));
  button.textContent = active ? 'Show Abyss Log' : 'Expand table';
}

// Records are derived from actual engine settlements. The table receipts
// deliberately distinguish return from the net change to a run's bankroll.
function casinoReceipt(room) {
  const current = VA_current?.game === room ? VA_current : null;
  const recent = VA_history.find(receipt=>receipt.game===room);
  const state = current || vaActive() ? 'In progress' : recent ? 'Round settled' : 'Ready';
  const net = recent ? (recent.net > 0 ? '+' : recent.net < 0 ? '−' : '')+fmt(Math.abs(recent.net)) : '—';
  return '<div class="casino-receipt"><span class="casino-state">'+state+'</span>'+
    '<span>Balance <b>'+fmt(S.bank)+'</b></span>'+
    '<span>Stake <b>'+fmt(current?.stake ?? (room==='construct'?Construct.stake():room==='roul'?rTot():room==='slots'?NightShift.stake():bt(room)))+'</b></span>'+
    '<span>Last return <b>'+(recent?fmt(recent.returned):'—')+'</b></span>'+
    '<span>Last net <b class="'+(recent?.net<0?'casino-down':'casino-up')+'">'+net+'</b></span></div>';
}
function casinoAddContent(game,room) {
  if(room==='plinko'){
    const bins=pmult(PB2.n,PB2.rk);
    const ribbon=document.createElement('div');
    ribbon.className='casino-pockets';
    const pitch=Math.min(40,640/bins.length);
    ribbon.style.width=(100*bins.length*pitch/760)+'%';
    ribbon.setAttribute('aria-label','Pocket multipliers, left to right');
    const landings = bins.map((_,index)=>PB2.bf[index]||0);
    const lastPocket = landings.indexOf(Math.max(...landings));
    for(const [index,multiplier] of bins.entries()){
      const pocket=document.createElement('span');
      pocket.className=multiplier>=2?'premium':multiplier<1?'low':'even';
      pocket.textContent=mfmt(multiplier);
      pocket.title='Pocket '+(index+1)+' · '+fmt(multiplier*bt(room))+' base return';
      if(index===lastPocket && landings[index] && performance.now()-landings[index]<2700){
        pocket.classList.add('landed');
        pocket.title+=' · Last landing';
      }
      ribbon.append(pocket);
    }
    game.querySelector('.v10-playfield')?.append(ribbon);
  }
  if(room==='roul'){
    const grid=game.querySelector('.rt');
    const wheel=game.querySelector('#rw')?.parentElement;
    if(grid && wheel){
      const surface=document.createElement('div');
      surface.className='casino-roulette';
      wheel.before(surface);
      surface.append(wheel,grid);
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label','Roulette betting layout');
      wheel.setAttribute('aria-label','Wheel and recent pockets');
      if(game.lastElementChild!==surface) game.lastElementChild.classList.add('casino-roulette-chips');
      for(const cell of grid.querySelectorAll('.rc')){
        const control=cell.getAttribute('onclick');
        if(!control)continue;
        const button=document.createElement('button');
        button.className=cell.className;
        button.style.gridArea=cell.style.gridArea;
        button.innerHTML=cell.innerHTML;
        button.setAttribute('onclick',control);
        button.disabled=!!RW.s;
        cell.replaceWith(button);
      }
    }
  }
  if(CASINO_PICK_LABELS[room]){
    const trail = S.satin?.trail?.[room] || [];
    const results = {Player:'P', Banker:'B', Tie:'T', Small:'S', Big:'B', 'Any triple':'3'};
    const road = document.createElement('section');
    road.className='casino-road';
    road.setAttribute('aria-label','Recent outcomes, oldest first');
    road.innerHTML='<strong>'+(room==='baccarat'?'Shoe history':'Recent rolls')+'</strong>'+
      (trail.length ? trail.map(result=>'<span data-result="'+vaEsc(result)+'" title="'+vaEsc(result)+'" aria-label="'+vaEsc(result)+'">'+results[result]+'</span>').join('') : '<small>No results yet</small>');
    game.querySelector('.satin-felt').after(road);
    game.querySelectorAll('.satin-choices button').forEach((button,i)=>{
      const note=document.createElement('small');
      note.textContent=CASINO_PICK_LABELS[room][i];
      button.append(note);
    });
  }
  if(room==='bj'||room==='hilo'||room==='baccarat')game.classList.add('casino-card-table');
  if(room==='sicbo')game.classList.add('casino-dice-table');
}

let casinoRoute;
const CASINO_CATEGORIES = ['All games','Video Slots','Card Tables','Arcade'];
let casinoCategory = 'All games';
function casinoFilter(button, index) {
  casinoCategory = CASINO_CATEGORIES[index];
  const lobby = button.closest('.va-lobby');
  const filters = lobby.querySelectorAll('.casino-categories button');
  filters.forEach((filter,i)=>filter.setAttribute('aria-pressed',String(index===i)));
  for(const tile of lobby.querySelectorAll('.va-tile')){
    const room = NEON_DIRECTORY.find(id=>tile.classList.contains('va-'+id));
    tile.hidden = index!==0 && CASINO_ROOMS[room][0]!==casinoCategory;
  }
}
function casinoDirectory(lobby) {
  if(lobby.querySelector('.casino-categories'))return;
  const filters = document.createElement('div');
  filters.className = 'casino-categories';
  filters.setAttribute('aria-label','Filter games');
  filters.innerHTML = CASINO_CATEGORIES.map((label,i)=>
    '<button onclick="casinoFilter(this,'+i+')" aria-pressed="false">'+label+'</button>').join('');
  lobby.querySelector('.va-game-grid').before(filters);
  const selected = CASINO_CATEGORIES.indexOf(casinoCategory);
  casinoFilter(filters.children[selected],selected);
}
function casinoRefreshPage() {
  const root=$('#view');
  const route=view==='floor'?tab:view;
  const previous=casinoRoute;
  casinoRoute=route;
  const stage=root.querySelector('.va-stage');
  const lobby=stage?.querySelector('.va-lobby');
  if(lobby)casinoDirectory(lobby);
  if(view==='floor'&&tab!=='deck'&&stage){
    const room=tab;
    const game=stage.querySelector('.va-game-body > .game');
    if(game && !game.classList.contains('casino-game')){
      const toolbar=document.createElement('header');
      toolbar.className='casino-toolbar';
      toolbar.innerHTML='<div><button onclick="vaNavigate(\'deck\')" '+(vaActive()?'disabled':'')+'>Casino Floor</button><span aria-hidden="true"> / </span><span>'+
        CASINO_ROOMS[room][0]+'</span></div><div><button onclick="casinoHelp(\''+room+'\')">How to play</button>'+
        '<button onclick="casinoTheater(this)" aria-pressed="'+$('#app').classList.contains('casino-theater')+'">'+
        ($('#app').classList.contains('casino-theater')?'Show Abyss Log':'Expand table')+'</button></div>';
      stage.prepend(toolbar);
      game.classList.add('casino-game');
      game.dataset.room=room;
      casinoAddContent(game,room);
      if(room==='construct')Construct.syncScene();
      game.insertAdjacentHTML('beforeend',casinoReceipt(room));
    }
  }
  if(previous!==route){
    if(previous!==undefined)root.scrollTop=0;
  }
  neonMotionPage(route);
}

// Changing volume switches changes the corresponding original audio channel.
for (const id of ['snd','chip']) {
  const input = document.getElementById(id);
  try {
    const enabled = localStorage.getItem(CASINO_SETTINGS_KEY+'-'+id);
    if(enabled !== null)input.checked = enabled==='on';
  } catch {}
  input.addEventListener('change',()=>{
    try { localStorage.setItem(CASINO_SETTINGS_KEY+'-'+id,input.checked?'on':'off'); } catch {}
  });
}
document.addEventListener('pointerdown',event=>{
  if($('#chip').checked && !event.target.closest('#chip'))music();
},{once:true,capture:true});

// A single drawing surface for the multiplier, elapsed-time graph and end
// state. Settlement continues to use the original Crash clock and thresholds.
drawCR=function(ctx){
  const width=800, height=420, left=56, bottom=373, right=772, top=105;
  const round=CR||CRX;
  const stopped=!!round?.dead, cash=stopped&&round.won;
  const value=cash?round.cashed:round?.m||1;
  const color=stopped&&!cash?'#ff7b9a':'#8dfdd5';
  const samples=round?.h||[];
  const gradient=ctx.createLinearGradient(0,0,0,height);
  gradient.addColorStop(0,'#090e23');
  gradient.addColorStop(1,'#092523');
  ctx.save();
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,width,height);
  ctx.textAlign='left';
  ctx.font='bold 13px monospace';
  ctx.strokeStyle='#345b61';
  ctx.fillStyle='#a2c9ca';
  const max=Math.max(2,value,...samples);
  const scale=Math.max(1,Math.ceil(Math.log2(max)));
  for(let i=0;i<=4;i++){
    const y=bottom-(bottom-top)*i/4;
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    ctx.fillText((2**(i*scale/4)).toFixed(i?1:0)+'×',7,y+4);
  }
  const span=Math.max(samples.length-1,95);
  for(let i=0;i<=6;i++){
    const x=left+(right-left)*i/6;
    ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
    ctx.fillText((i*span*.06/6).toFixed(1)+'s',x-13,bottom+25);
  }
  if(samples.length){
    const points=samples.map((sample,i)=>[
      left+i/span*(right-left),
      bottom-Math.max(0,Math.log2(Math.max(1,stopped&&i===samples.length-1?value:sample)))/scale*(bottom-top)
    ]);
    ctx.beginPath();
    for(const [i,[x,y]] of points.entries()) i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    ctx.strokeStyle=color;
    ctx.lineWidth=4;ctx.shadowColor=color;ctx.shadowBlur=10;ctx.stroke();
    ctx.shadowBlur=0;
    const [x,y]=points.at(-1);
    ctx.fillStyle=color;ctx.fillRect(x-4,y-4,8,8);
  }
  ctx.textAlign='center';
  ctx.fillStyle=color;
  ctx.font='bold 15px monospace';
  ctx.fillText(!round?'READY TO BREACH':cash?'CASHED OUT':stopped?'SIGNAL LOST':'BREACH LIVE',width/2,37);
  ctx.font='bold 47px monospace';
  ctx.fillText(value.toFixed(2)+'×',width/2,86);
  ctx.restore();
};

// Update the small receipt during wagers that settle or tick without a render.
const neonPreviousLedger=vaLedger;
vaLedger=function(){
  neonPreviousLedger();
  const game=$('#view .casino-game');
  const receipt=game?.querySelector('.casino-receipt');
  if(!receipt)return;
  const markup=casinoReceipt(game.dataset.room);
  if(receipt.outerHTML!==markup){const open=receipt.querySelector('details')?.open;receipt.outerHTML=markup;if(open)game.querySelector('details.round-slip')?.setAttribute('open','');}
};
