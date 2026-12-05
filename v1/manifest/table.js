// Round outcomes are committed before playback. Only settle() can credit a shipment.
const Manifest=(()=>{
  const key='va-v14',stakes=[30,60,120,240];
  const preview={board:Array.from({length:30},(_,i)=>({id:i,kind:[0,3,6,5,1,7,2,4,5,8,3,0,5,10,4,1,13,6,7,2,0,4,11,3,3,5,12,7,2,1][i],value:i===9?.5:i===13?4:0}))};
  let timer,index=0,frames=[],shown,lastHost;
  function state(){return S.manifest ||= {stake:60};}
  function pending(){return state().pending;}
  function checkpoint(){
    S.vaPreview={last:VA_last,history:VA_history.slice(0,30),round:VA_round,screen:view};
    localStorage.setItem(key,JSON.stringify(S));
  }
  function setStake(n){if(!vaActive()&&stakes.includes(n)){state().stake=n;render(true);}}
  function panel(){
    if(S.floor<2)return '<section class="game mf"><h3>Bonded vault</h3><p>The baggage lift opens on Floor 3.</p></section>';
    const r=pending(),d=state(),choice=r?.phase==='choice';
    const controls=choice?'<div class="mf-routes"><strong>Dispatch intercepted · Choose a route</strong><button onclick="Manifest.choose(\'low\')">Secure Shipment<small>Low risk · 6 spins · guaranteed collection</small></button><button onclick="Manifest.choose(\'high\')">After-Hours Run<small>High risk · 6 spins · 2× banked coins</small></button></div>':
      r?'<button onclick="Manifest.skip()">Show result</button>':
      '<label>Wager <select onchange="Manifest.setStake(+this.value)">'+stakes.map(n=>'<option '+(n===d.stake?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button onclick="Manifest.help()">Paytable</button><button onclick="Manifest.play()">Dispatch</button>';
    return '<section class="game mf" data-shipment="'+(r?.route||'base')+'"><div class="mf-head">Bonded baggage vault <b>'+ (r?.route==='high'?'After-Hours Run · 2× banked coins':r?.route==='low'?'Secure Shipment':'Midnight Manifest')+'</b></div><div class="mf-viewport"><div class="mf-grid" role="group" aria-label="Six reels, five rows"></div>'+ (choice?'<div class="mf-iris"><img src="art/manifest/14.webp" alt="Vault unlocked"></div>':'')+'</div><output class="mf-tray" role="status">'+(choice?r.base.scatters+' dispatch envelopes · Select your shipment':d.message||'Awaiting dispatch')+'</output><div class="mf-controls">'+controls+'</div></section>';
  }
  function sync(){
    const host=document.querySelector('.mf-grid');
    if(!host){if(lastHost)ManifestStage.dispose();lastHost=null;return;}
    if(host!==lastHost){lastHost=host;ManifestStage.draw((pending()?shown:null)||state().last||preview,'idle',state().stake);}
  }
  function play(){
    if(!S||view!=='floor'||tab!=='manifest'||S.floor<2||S.over||S.turns<=0||vaActive()||pending()||S.v11CallPending||V11_callOpen)return;
    const cost=state().stake;if(!pay(cost))return;
    busy=true;
    const seed=streamSeed('manifest'),base=ManifestMath.spin(replayRandom(seed));
    state().pending={version:ManifestMath.version,id:VA_current.id,receipt:{...VA_current},cost,seed,base,phase:'base',eligible:S.floor!==6&&base.scatters>=3&&base.gems+base.bank<ManifestMath.cap};
    checkpoint();startPlayback();
  }
  function startPlayback(){
    const r=pending();index=0;
    shown=r.route?r.base.frames.at(-1):state().last||preview;
    const spins=r.route?r.bonus.spins:[r.base];
    frames=spins.flatMap((s,i)=>s.frames.map(f=>({f,spin:i,tag:r.route?'Free spin '+(i+1)+'/6':'Opening shipment'})));
    render(true);step();
  }
  function step(){
    const r=pending(),event=frames[index++];if(!r)return;
    if(!event){skip();return;}
    document.querySelector('.mf-award')?.remove();
    shown=event.f;ManifestStage.draw(shown,event.spin,r.cost);
    const tray=document.querySelector('.mf-tray');
    tray.textContent=event.tag+' · '+shown.label+(shown.bank?' · '+fmt(shown.bank*r.cost):shown.gems?' · '+fmt(shown.gems*r.cost):'');
    if(shown.clear){
      const amount=(shown.award??shown.gems)*r.cost;
      const caption='Tumble win +'+amount.toLocaleString('en-US',{maximumFractionDigits:2});
      tray.textContent=event.tag+' · '+caption;
      const badge=document.createElement('strong');badge.className='mf-award';
      badge.textContent=caption;badge.setAttribute('aria-hidden','true');
      document.querySelector('.mf-viewport').append(badge);
    }
    if(shown.bank||shown.clear)beep(shown.bank?640:430,.08,'triangle',.035);
    timer=setTimeout(step,shown.clear?900:neonMotionReduced()?100:shown.bank?520:620);
  }
  function skip(){
    clearTimeout(timer);const r=pending();if(!r||r.phase==='choice')return;
    if(!r.route&&r.eligible){
      shown=r.base.frames.at(-1);r.phase='choice';checkpoint();render(true);
      document.querySelector('.mf-routes button')?.focus();return;
    }
    settle();
  }
  function choose(route){
    const r=pending();if(r?.phase!=='choice'||!['low','high'].includes(route))return;
    r.route=route;r.phase='feature';
    r.bonus=ManifestMath.bonus(replayRandom(r.seed^(route==='low'?0xafd81:0xc3781)),route,ManifestMath.cap-r.base.gems-r.base.bank,true,r.version);
    checkpoint();log('MANIFEST · '+(route==='low'?'Secure Shipment':'After-Hours Run'),'w');startPlayback();
  }
  function settle(){
    const d=state(),r=d.pending;if(!r||VA_current?.id!==r.id)return;
    const b=r.base,f=r.bonus,base=b.gems+b.bank,bonusGems=f?.gems||0,bonusCoins=f?.bank||0;
    const total=Math.round((base+bonusGems+bonusCoins)*r.cost);
    d.last=(f?.spins.at(-1)||b).frames.at(-1);shown=d.last;
    delete d.pending;
    VA_current.manifest={id:r.id,seed:r.seed,version:r.version,route:r.route||'base',baseGems:b.gems*r.cost,baseCoins:b.bank*r.cost,bonusGems:bonusGems*r.cost,bonusCoins:bonusCoins*r.cost,cascades:b.cascades+(f?.spins||[]).reduce((n,s)=>n+s.cascades,0),protectedFinal:!!f?.protectedFinal};
    const credit=total?award({base:total},'manifest','V'):0;
    d.message='Base '+fmt(base*r.cost)+' · Bonus gems '+fmt(bonusGems*r.cost)+' · Bonus coins '+fmt(bonusCoins*r.cost)+' · Returned '+fmt(credit);
    charge('V');log('MANIFEST · '+d.message,credit>=r.cost?'w':'l');busy=false;vaSettle();checkpoint();render(true);checkpoint();
  }
  function help(){
    win95('Midnight Manifest · Vault register','<p>Play 15 fixed paylines. Match 3–6 gems on adjacent reels starting at the left edge. W substitutes for any gem. Each line needs a natural gem and pays its longest match. Overlapping line wins add together before matching gems tumble. Three opening envelopes award six free spins, except on Echo Ban.</p><p>Three-reel awards per winning line: '+ManifestMath.rates.map((v,i)=>ManifestMath.names[i]+' '+v+'×').join(', ')+'. Multiply by 2 for four reels, 5 for five, or 12 for all six. <details><summary>View 15 paylines (rows from top)</summary>'+ManifestMath.lines.map((rows,i)=>'<div>Line '+(i+1)+' · '+rows.map(r=>r+1).join(' – ')+'</div>').join('')+'</details></p><p>One COLLECT banks all S coins after the last tumble. Copper 0.25–0.75×, silver 1–2.5×, gold 4–8×. Secure guarantees a collection by spin six. After-Hours has fewer collectors and doubles banked coins. The combined round stops at 250× before run modifiers.</p>',['Close'],()=>{},'');
  }
  function restore(){
    if(vaActive())return false;
    const stored=JSON.parse(localStorage.getItem(key)||'null'),r=stored?.manifest?.pending;
    if(!r||![1,2].includes(r.version))return false;
    vaStopAuto();v14ClearWindows();S=stored;VA_current={...r.receipt};VA_round=S.vaPreview.round;VA_history=S.vaPreview.history;VA_last=S.vaPreview.last;
    view='floor';tab='manifest';busy=true;shown=r.base.frames.at(-1);
    if(r.phase==='choice')render(true);else startPlayback();return true;
  }
  return {play,choose,skip,help,setStake,panel,sync,restore};
})();
NEON_TITLES.manifest='Midnight Manifest';
NEON_DIRECTORY.push('manifest');
VA_GAMES.push(['manifest','Midnight Manifest','◆','Bonded baggage vault · Floor 3']);
CASINO_ROOMS.manifest=['Video Slots','Match gems from the left on 15 paylines. Collect coins and intercept three envelopes to select a shipment.'];
NEW.manifest=Manifest.panel;
const beforeManifestLoad=loadG;
loadG=function(){if(!Manifest.restore())beforeManifestLoad();};
const beforeManifestRender=render;
render=function(...args){const value=beforeManifestRender(...args);Manifest.sync();return value;};
