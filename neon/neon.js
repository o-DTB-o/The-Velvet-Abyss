// Presentation wraps the mature V15 renderer. The wager handlers, canvas loops,
// save format and final override order stay at their existing entry points.
const NEON_TITLES = {
  deck:'Casino Floor', slots:'Velvet Slots', bj:'Blackjack', roul:'VIP Roulette',
  crash:'Packet Crash', mines:'Ice Mines', hilo:'Hi-Lo', plinko:'Neon Plinko',
  wheel:'Wheel of Misfortune', sicbo:'Signal Sic Bo', baccarat:'Ghost Baccarat'
};
const NEON_DIRECTORY = ['slots','bj','roul','crash','plinko','mines','hilo','wheel','sicbo','baccarat'];

function neonMarket() {
  if(view==='shop')return;
  win95('Black Market','The market opens after you pay this floor’s ransom. Use the cashier in the Abyss Log to see how much is left.',['Close'],()=>{});
}
function neonLog() {
  const entries=(S?.lines||[]).slice(-35);
  const content=entries.map(([line])=>'<div>'+vaEsc(line)+'</div>').join('');
  win95('Abyss Log','<div class="neon-log-popup">'+(content||'No transactions yet.')+'</div>',['Close'],()=>{},'');
}
function neonButton(label,expression,disabled=false,selected=false) {
  return '<button '+(disabled?'disabled ':'')+(selected?'aria-current="page" class="on" ':'')+'onclick="'+expression+'">'+vaEsc(label)+'</button>';
}
function neonFooter(shop=false) {
  const locked=vaActive()||view==='bonus';
  const shortcut=NEON_DIRECTORY.map(id=>neonButton(NEON_TITLES[id],"vaNavigate('"+id+"')",locked||shop,id===tab&&!shop)).join('');
  return '<nav class="va-nav" aria-label="Casino controls">'+
    neonButton('Home',"vaNavigate('menu')",locked||shop)+neonButton('Casino Floor',"vaNavigate('deck')",locked||shop,tab==='deck'&&!shop)+
    neonButton('Black Market','neonMarket()',locked||shop)+neonButton('Run Info','hint()',locked)+neonButton('Abyss Log','neonLog()')+
    neonButton('Options','opts()')+neonButton('Save','saveG()',locked)+
    '<span class="neon-nav-divider" aria-hidden="true"></span>'+shortcut+'</nav>';
}
vaNavBar=()=>neonFooter();
const neonPreviousLobby=vaLobby;
vaLobby=function(){
  const original=neonPreviousLobby();
  const cards=NEON_DIRECTORY.map(id=>{
    const [, ,icon,description]=VA_GAMES.find(entry=>entry[0]===id);
    const caption=id==='roul'&&!S.vip?'VIP key required':description;
    return '<button class="va-tile va-'+id+'" onclick="vaNavigate(\''+id+'\')"><span aria-hidden="true">'+icon+'</span><strong>'+NEON_TITLES[id]+'</strong><small>'+vaEsc(caption)+'</small></button>';
  }).join('');
  return original
    .replace(/<div class="va-game-grid">[\s\S]*?<\/div><div class="va-runlinks">/,'<div class="va-game-grid">'+cards+'</div><div class="va-runlinks">')
    .replace(/<div class="va-eyebrow">[^<]+<\/div>/,'<div class="va-eyebrow">The casino floor</div>')
    .replace(/<p>[^<]*(?:<br>[^<]*)?<\/p>/,'<p>A virus. A debt. Eight floors.</p>');
};
const neonBaseWire=vaWire;
vaWire=function(){
  return neonBaseWire().replace('▣ SYNDICATE WIRE','Abyss Log').replace('SESSION.LOG // local','Session activity');
};
menuView=function(container){
  container.innerHTML='<main class="neon-entry"><div class="va-entry-top"><div id="logo"><small>THE</small><strong>VELVET<br>ABYSS</strong></div></div>'+
    '<div class="neon-entry-sub">A virus. A debt. Eight floors.</div>'+
    '<div class="neon-menu-actions">'+neonButton('Enter Casino','startRun()')+
    (S&&!S.over?neonButton('Resume Run',"vaNavigate('deck')"):'')+neonButton('Load Session','loadG()')+neonButton('Options','opts()')+
    '</div><div class="neon-entry-sub neon-credit">Fictional chips · offline game</div></main>';
  const home=$('#urlbar button:nth-child(2)');
  if(home)home.setAttribute('onclick',"S&&!S.over?vaNavigate('deck'):go('menu')");
};
// Blackjack has its own v10 head. Hi-Lo, Mines and Roulette preserve their
// separate onscreen controls. Only rooms lacking a marquee get one here.
const neonBaseRender=render;
render=function(...args){
  const result=neonBaseRender.apply(this,args);
  neonSlotMarquee();
  const title=$('#neon-title strong');
  if(title)title.textContent='The Velvet Abyss • '+(view==='floor'?(NEON_TITLES[tab]||'Casino Floor'):({menu:'Welcome',shop:'Black Market',bonus:'Glitch Circuit',over:'Connection Report'})[view]||'Casino');
  if(view==='shop'){
    const bar=$('#view .va-nav');if(bar)bar.outerHTML=neonFooter(true);
  }
  if(view==='floor' && tab!=='deck'){
    const room=$('#view .va-stage[data-g]');
    if(room)room.querySelector(':scope > h3').hidden=true;
    if(room && !room.querySelector('.v10-banner,.va-slot-banner,.satin-table header,.construct-table,.ns-scene')){
      const body=room.querySelector('.va-game-body');
      body?.insertAdjacentHTML('afterbegin','<header class="neon-gamehead"><small>The Velvet Abyss</small><b>'+vaEsc(NEON_TITLES[tab])+'</b></header>');
    }
  }
  casinoRefreshPage();
  return result;
};

function neonSlotMarquee(){
  const banner=$('#view .va-slot-banner');
  if(!banner)return;
  const mode=SL.mode==='wheel'?'wheel':SL.fs?'free':VA_ARM?'vault':'base';
  const title={wheel:'Bonus Wheel',free:'Free Spins',vault:'Resistance Armory',base:'Velvet Slots'}[mode];
  const caption=mode==='free'?SL.fs.left+' spins remaining · sticky wilds active':mode==='wheel'?'Velvet Abyss · Core Meltdown':mode==='vault'?'Decrypt three supply crates':'The Velvet Abyss · Skynet Rises · 25 fixed paylines';
  if(banner.dataset.mode!==mode){
    banner.dataset.mode=mode;
    banner.querySelector('strong').textContent=title;
  }
  const label=banner.querySelector('small');
  if(label.textContent!==caption)label.textContent=caption;
}
const neonSlotPanel=NEW.slots;
NEW.slots=function(){
  return neonSlotPanel().replace('<strong>SKYNET RISES</strong>','<strong>Velvet Slots</strong>');
};
const neonBaseSlotLoop=slotLoop;
slotLoop=function(now){neonSlotMarquee();return neonBaseSlotLoop(now);};
