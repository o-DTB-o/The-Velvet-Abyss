// The shell presents the run. Only the existing table engines debit or settle wagers.
const velvetRooms = ['bj','hilo','baccarat','roul','slots','construct','manifest','crash','plinko','mines','wheel','sicbo','keno'];
const velvetGroups = {Cards:['bj','hilo','baccarat'],Slots:['slots','construct','manifest'],Tables:['roul','sicbo','wheel'],Arcade:['crash','plinko','mines','keno']};
let velvetFilter='All games',velvetOpenOnly=false,velvetLastTable='',velvetTimer;
NEON_TITLES.mines='Cashier Tap';
VA_GAMES.find(entry=>entry[0]==='mines')[1]='Cashier Tap';
CASINO_ROOMS.mines[1]='Open clean tills to raise your cash-out offer. A silent alarm forfeits your wager and applies the displayed security fine.';
const tapPanel=NEW.mines;
NEW.mines=()=>tapPanel().replaceAll('ICE MINES // FROZEN DATA VAULT','CASHIER TAP').replaceAll('SECURITY SCAN','CASHIER CAGE').replaceAll('ICE TRAPS','SILENT ALARMS').replaceAll('DECRYPTED','TILLS OPEN').replaceAll('START SCAN','TAP THE CAGE').replaceAll('Hit ICE','Trip an alarm').replaceAll('Crystal','Clean till').replaceAll('Hidden tile','Sealed till').replaceAll('aria-label="Mine"','aria-label="Alarm"').replaceAll('◆','✓');
function velvetLocked(id){return id==='manifest'?S.floor<2:id==='roul'?!S.vip:['wheel','keno'].includes(id)?!Broadcast.unlocked(id):false;}
function velvetFilters(f,open){velvetFilter=f;velvetOpenOnly=open;render(true);}
vaLobby=function(){
 const buttons=['All games',...Object.keys(velvetGroups)].map(f=>`<button aria-pressed="${f===velvetFilter}" onclick="velvetFilters('${f}',velvetOpenOnly)">${f}</button>`).join('');
 const cards=velvetRooms.filter(id=>(velvetFilter==='All games'||velvetGroups[velvetFilter].includes(id))&&(!velvetOpenOnly||!velvetLocked(id))).map(id=>`<button class="vault-tile" onclick="vaNavigate('${id}')"><img src="art/thumbs/${id}.webp" alt=""><strong>${NEON_TITLES[id]}</strong>${velvetLocked(id)?'<span aria-label="Locked">⚿ Locked '+(id==='manifest'?'· Floor 3':'')+'</span>':''}</button>`).join('');
 return `<section class="vault-directory"><header><h1>Casino Home</h1>${velvetLastTable?`<button onclick="vaNavigate('${velvetLastTable}')">Return to ${NEON_TITLES[velvetLastTable]}</button>`:''}</header><div class="vault-filters">${buttons}<label><input type="checkbox" ${velvetOpenOnly?'checked':''} onchange="velvetFilters(velvetFilter,this.checked)"> Unlocked only</label></div><p class="vault-route-progress">Route diversity · ${Math.min(S.v11Games?.length||0,3)}/3 tables · ${S.v11Variety?'Reward claimed':'+$500 and 1 turn'}</p>${NightShift.hasLead()?'<p class="vault-route-progress">Switchboard lead ready · reveal an alternate Night Shift bonus.</p>':''}<div class="vault-grid">${cards||'<p>No unlocked games in this category.</p>'}</div></section>`;
};
const velvetChat=[
 ['relay','guest_017 joined #ransom. Cashier access transferred.'],
 ['switch','Watch camera three. The cashier just tried her key twice. We changed the lock.'],
 ['switch','Eight floors. Eight payments. Clear the last one and we release your account.'],
 ['kit','I still have a line to the tables. Build your stack before the turns run out.'],
 ['kit','First floor: $5,000 in hand. Reach $8,000, pay $6,500 and carry $1,500 upstairs.']];
function velvetTranscript(all=false){
 clearTimeout(velvetTimer);const chat=document.querySelector('#vault-chat');if(!chat)return;chat.replaceChildren();
 let i=0;function line(){if(!chat.isConnected)return;const [who,msg]=velvetChat[i++],p=document.createElement('p');p.innerHTML='<b>&lt;'+who+'&gt;</b> '+msg;chat.append(p);chat.scrollTop=chat.scrollHeight;}
 if(all||neonMotionReduced()){while(i<velvetChat.length)line();}else{(function tick(){line();if(i<velvetChat.length)velvetTimer=setTimeout(tick,1550);})();}
}
menuView=function(el){el.innerHTML=`<main class="vault-entry"><div class="vault-poster"><img src="art/menu-logo.webp" alt="The Velvet Abyss"><div class="entry-buttons"><button onclick="startRun()">Enter Casino</button>${S&&!S.over?'<button onclick="vaNavigate(\'deck\')">Resume run</button>':''}<button onclick="loadG()">Load session</button><button onclick="opts()">Options</button></div></div><section class="vault-irc"><header>#ransom <button onclick="velvetTranscript(true)">Read transcript</button></header><div id="vault-chat" role="log"></div></section></main>`;velvetTranscript();};
function velvetInventory(which){
 const charm=which==='Charms',list=charm?S.charms:S.cons;
 const rows=list.map((item,i)=>{const def=charm?CHARMS.find(c=>c.id===item.id):CONS.find(c=>c.id===item);return def?`<p><b>${vaEsc(def.n)}</b> · ${vaEsc(def.d||'')} <button ${vaActive()?'disabled':''} onclick="${charm?'swap':'useCons'}(${i});this.closest('.win95')?.remove()">${charm?'Move left':'Use'}</button></p>`:'';}).join('');
 win95(which,rows||'No '+which.toLowerCase()+' equipped. Visit the Black Market between floors.',['Close'],()=>{},'');
}
function velvetCashier(){if(!S)return;win95('Cashier',`Cash stack <b>${fmt(S.bank)}</b><br>Ransom <b>${fmt(S.quota)}</b><br>Required carryover <b>${fmt(v11Reserve())}</b><br>${v11Short()?fmt(v11Short())+' still needed.':'Transfer ready.'}`,view==='floor'&&v11Ready()&&!vaActive()?['Pay ransom','Close']:['Close'],i=>{if(i===0&&view==='floor'&&v11Ready()&&!vaActive())v11RequestAdvance();},'');}
function velvetFullscreen(){const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();p?.catch(()=>win95('Fullscreen','Open the game in its own browser tab to use fullscreen.',['Close'],()=>{}));}
function velvetBookmarks(){
 let bar=document.querySelector('#vault-books');if(!bar){bar=document.createElement('nav');bar.id='vault-books';$('#screen').before(bar);}
 const live=S&&view!=='menu';const labels=[`Charms [${live?S.charms.length:0}]`,`Supplies [${live?S.cons.length:0}]`,'Deck','Upgrades','Black Market','Options'];
 const calls=["velvetInventory('Charms')","velvetInventory('Supplies')","vaInventory()","hint()","neonMarket()","opts()"];
 bar.innerHTML=labels.map((n,i)=>`<button ${!live&&i<5?'disabled':''} onclick="${calls[i]}"><img src="art/chrome/bookmark-${i}.webp" alt="">${n}</button>`).join('');
}
function velvetHud(){
 let bar=$('#vault-hud');if(!bar){bar=document.createElement('div');bar.id='vault-hud';$('#hud').after(bar);}
 bar.hidden=!S||view==='menu';if(bar.hidden)return;
 const fields=[['Floor',(Math.min(S.floor+1,8))+'/8'],['Round',VA_round||1],['Turns',S.turns],['Cash',fmt(S.bank)],['Ransom',fmt(S.quota)]];
 bar.innerHTML=fields.map(([label,value])=>`<span>${label} <b>${value}</b></span>`).join('')+'<button onclick="velvetCashier()">Cashier</button>';
}
const previousHud=hud;hud=function(...args){previousHud(...args);velvetHud();};
const previousWire=vaWire;
vaWire=function(){
 const tmp=document.createElement('template');tmp.innerHTML=previousWire();const wire=tmp.content.querySelector('.va-wire');if(!wire)return tmp.innerHTML;
 const actions=wire.querySelector('.va-wire-actions')?.outerHTML||'';
 const job=floorJob(),def=V14_CONTRACTS.find(x=>x.id===job.id);
 return `<aside class="pnl va-wire"><h3>Abyss Log</h3><div id="log" role="log"></div><section class="vault-contract"><h4>Floor Contract</h4><button onclick="chooseJob()">${def?vaEsc(def.name):'Choose a contract'}</button><p>${job.done?'Contract complete':def?vaEsc(def.desc):'Take an optional job for a cartridge and chips.'}</p></section><details class="vault-ledger"><summary>Cashier ledger</summary><div id="va-ledger"></div></details>${actions}</aside>`;};
const prevRender=render;
render=function(...args){
 const result=prevRender(...args);velvetBookmarks();velvetHud();
 const route=view==='floor'?tab:view;const app=$('#app');app.dataset.route=route;
 const stage=$('#view .va-stage');const game=stage?.querySelector('.casino-game');
 const home=$('#urlbar button:nth-child(2)');home.title='Casino Home';home.setAttribute('aria-label','Casino Home');home.onclick=()=>S&&!S.over?vaNavigate('deck'):go('menu');
 $('#urlbar button:first-child').onclick=()=>{if(view==='floor'&&tab==='deck'&&velvetLastTable)vaNavigate(velvetLastTable);else if(view==='floor'&&tab!=='deck')vaNavigate('deck');else vaNavigate('menu');};
 if(!$('#vault-full'))$('#urlbar').insertAdjacentHTML('beforeend','<button id="vault-full" title="Fullscreen" aria-label="Fullscreen" onclick="velvetFullscreen()">⛶</button>');
 $('#url').textContent='velvet.abyss/'+(route==='deck'?'home':route==='mines'?'cashier-tap':route);
 $('#neon-title strong').textContent='THE VELVET ABYSS — Online Casino (Hacked Feed) — '+(NEON_TITLES[route]||({menu:'Welcome',shop:'Black Market',bonus:'Glitch Circuit',over:'Run Report'})[route]||route);
 if(game&&S&&!(tab==='manifest'&&S.manifest?.pending)&&(S.v11CallPending||V11_callOpen)){
  const callNotice=document.createElement('p');
  callNotice.className='vault-call-notice';callNotice.setAttribute('role','status');
  callNotice.textContent='Answer the Syndicate call to continue.';
  game.prepend(callNotice);
  for(const control of game.querySelectorAll('button,select,input'))control.disabled=true;
 }
 if(game){velvetLastTable=tab;stage.style.setProperty('--plate',`url("art/rooms/${tab}.webp")`);let header=game.querySelector('.vault-table-title');if(!header){header=document.createElement('h2');header.className='vault-table-title';header.textContent=NEON_TITLES[tab];game.prepend(header);}
 if(['bj','hilo'].includes(tab)){const surface=document.createElement('div');surface.className='vault-card-scene';header.after(surface);window.velvetCardStage?.(tab,surface);}
 const cash=game.querySelector('button[onclick="hiloCash()"]');if(cash&&HL)cash.textContent='Cash Out '+fmt(HL.bet*HL.m*(cart('deck')?1.25:1));
 }
 window.velvetReelStage?.(route,game);return result;
};
// Session operations stay accessible without permanent per-game navigation.
function velvetSession(){
 const busy=vaActive()||view==='bonus';const choices=busy?['Options','Close']:['Save run','Options','Main menu','Close'];
 win95('Session',busy?'Finish the current wager to save or leave.':'Save your current floor, bankroll, inventory and contract.',choices,i=>{const action=choices[i];if(action==='Save run')saveG();if(action==='Options')opts();if(action==='Main menu')vaNavigate('menu');},'');
}
const velvetBasePrefs=opts;opts=function(){velvetBasePrefs();const box=[...document.querySelectorAll('.casino-preferences')].at(-1);if(S&&view!=='menu'&&box){const b=document.createElement('button');b.textContent='Session / Save';b.onclick=velvetSession;box.append(b);}};
