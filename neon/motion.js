/* Presentation clocks share the original settlement callbacks. Fast-forward
   consumes a callback exactly once and leaves all RNG and accounting in place. */
const neonPendingReveals = new Map();
const neonAccentTimers = new Set();
let neonCardReveal;
function neonMotionReduced() {
  return casinoOptions.motion==='off'||casinoMotionPreference.matches;
}
function neonAccent(callback,delay) {
  if(neonMotionReduced())return;
  const timer=setTimeout(()=>{
    neonAccentTimers.delete(timer);
    callback();
  },delay);
  neonAccentTimers.add(timer);
}
function neonClearAccents() {
  for(const timer of neonAccentTimers)clearTimeout(timer);
  neonAccentTimers.clear();
}
function neonTimedReveal(room,callback,delay) {
  const pending=neonPendingReveals.get(room)||new Set();
  neonPendingReveals.set(room,pending);
  let timer;
  const finish=()=>{
    if(!pending.delete(finish))return;
    clearTimeout(timer);
    if(!pending.size)neonPendingReveals.delete(room);
    callback();
    neonUpdateReveal();
  };
  pending.add(finish);
  timer=setTimeout(finish,neonMotionReduced()?Math.min(delay,85):delay);
  neonUpdateReveal();
}
function neonCardLock(root,callback,delay) {
  let timer;
  function finish(){
    clearTimeout(timer);
    if(neonCardReveal?.finish===finish)neonCardReveal=null;
    callback();
    neonUpdateReveal();
  }
  neonCardReveal={root,finish};
  timer=setTimeout(finish,delay);
  neonUpdateReveal();
}
function neonRevealKind() {
  if(view!=='floor')return '';
  if(neonCardReveal?.root.isConnected)return 'card';
  if(neonPendingReveals.has(tab))return 'timed';
  if(tab==='slots'&&SL.mode==='wheel'&&SL.wheel?.s&&!SL.wheel.dn)return 'bonus-wheel';
  return '';
}
function neonUpdateReveal() {
  const button=$('#neon-skip-reveal');
  if(button)button.hidden=!neonRevealKind();
}
function neonSkipReveal() {
  switch(neonRevealKind()){
    case 'card': {
      const {root,finish}=neonCardReveal;
      for(const effect of root.getAnimations({subtree:true}))if(effect instanceof Animation&&!(effect instanceof CSSAnimation))effect.cancel();
      finish();
      break;
    }
    case 'timed':
      if(tab==='slots')neonClearAccents();
      // A callback may queue the next free spin. Only advance this reveal.
      for(const finish of [...neonPendingReveals.get(tab)])finish();
      break;
    case 'bonus-wheel': {
      const wheel=SL.wheel;
      wheel.a=wheel.tot;
      wheel.dn=1;
      wheel.fin();
      neonUpdateReveal();
      break;
    }
  }
}
function neonMountAtmosphere() {
  const screen=$('#screen');
  if(screen.querySelector(':scope > .neon-atmosphere'))return;
  const ambient=document.createElement('div');
  ambient.className='neon-atmosphere';
  ambient.setAttribute('aria-hidden','true');
  ambient.innerHTML='<i class="neon-rain neon-rain-far"></i><i class="neon-rain neon-rain-near"></i>';
  screen.prepend(ambient);
}
function neonSurfaceAccent(node,tone,text=''){
  if(!node||neonMotionReduced())return;
  node.querySelector(':scope > .neon-event')?.remove();
  const effect=document.createElement('div');
  effect.className='neon-event neon-event-'+tone;
  effect.setAttribute('aria-hidden','true');
  if(text){
    const tag=document.createElement('span');
    tag.textContent=text;
    effect.append(tag);
  }
  node.append(effect);
  effect.addEventListener('animationend',()=>effect.remove(),{once:true});
}
let neonMotionRun,neonMotionFloor,neonMotionReceipt,neonMotionRoute;
function neonMotionPage(route){
  neonMountAtmosphere();
  const screen=$('#screen');
  screen.classList.toggle('neon-lobby-motion',route==='deck'||route==='menu');
  const surface=$('#view .va-stage')||$('#view');
  const routeChanged=neonMotionRoute!==route;
  const sameRun=neonMotionRun&&neonMotionRun===S;
  const floorChanged=sameRun&&S.floor!==neonMotionFloor;
  const receipt=VA_last;
  const result= view==='floor'&&receipt?.game===tab;
  if(floorChanged)neonSurfaceAccent(surface,'floor',S.floor>=8?'SYSTEM RECLAIMED':'FIREWALL '+(S.floor+1)+' UNLOCKED');
  else if(sameRun&&result&&neonMotionReceipt!==receipt&&receipt.net>0){
    neonSurfaceAccent(surface,receipt.stake>0&&receipt.net>=receipt.stake*5?'big':'win');
  }else if(routeChanged&&neonMotionRoute!==undefined){
    neonSurfaceAccent(surface,'signal');
  }
  neonMotionRun=S;
  neonMotionFloor=S?.floor;
  neonMotionReceipt=receipt;
  neonMotionRoute=route;
  const toolbar=$('#view .casino-toolbar > div:last-child');
  if(toolbar&&!$('#neon-skip-reveal')){
    const skip=document.createElement('button');
    skip.id='neon-skip-reveal';
    skip.type='button';
    skip.textContent='Skip reveal';
    skip.addEventListener('click',neonSkipReveal);
    toolbar.append(skip);
  }
  neonUpdateReveal();
}

// Bonus state also changes during the slot loop without a full page render.
const neonMotionMarquee=neonSlotMarquee;
let neonBonusState;
neonSlotMarquee=function(){
  neonMotionMarquee();
  const banner=$('#view .va-slot-banner');
  const mode=banner?.dataset.mode;
  if(mode!==neonBonusState){
    if(['vault','wheel','free'].includes(mode))neonSurfaceAccent($('.va-slot-display')||$('.va-armory')||banner,'bonus');
    neonBonusState=mode;
  }
  if(banner)neonUpdateReveal();
};

// Draw the prize only after the original landing has settled. The geometry
// uses the same pocket index and angle as the base ball, including zero.
const neonMotionRoulette=drawRW;
drawRW=function(ctx,now){
  neonMotionRoulette(ctx,now);
  if(RW.s||RW.last===null||neonMotionReduced())return;
  const elapsed=now-neonRouletteLand;
  if(elapsed<0||elapsed>950)return;
  const scale=ctx.canvas.width/240;
  const angle=RW.a+(RW.pi+.5)*TAU/37;
  const x=120+Math.cos(angle)*78;
  const y=120+Math.sin(angle)*78;
  ctx.save();
  ctx.scale(scale,scale);
  ctx.beginPath();
  ctx.arc(x,y,5+elapsed/100,0,TAU);
  ctx.strokeStyle='#fff1a8';
  ctx.globalAlpha=(1-elapsed/950)*.75;
  ctx.lineWidth=1.6;
  ctx.stroke();
  ctx.restore();
};
let neonRouletteLand=-Infinity;

const neonMotionPlinko=drawPB;
drawPB=function(ctx,now){
  neonMotionPlinko(ctx,now);
  if(neonMotionReduced())return;
  const columns=PB2.n;
  const spacing=Math.min(40,640/(columns+1));
  const rise=(320-92)/(columns-1);
  ctx.save();
  // drawPB stores these timestamps exactly when it crosses a real pin.
  for(const [key,stamp] of Object.entries(PB2.flash)){
    const age=now-stamp;
    if(age<0||age>240)continue;
    const row=Math.floor(Number(key)/20), col=Number(key)%20;
    const x=380+(col-(row+2)/2)*spacing, y=92+row*rise;
    ctx.beginPath();
    ctx.arc(x,y,4+age/29,0,TAU);
    ctx.globalAlpha=(1-age/240)*.65;
    ctx.strokeStyle='#c6fbff';
    ctx.lineWidth=1.5;
    ctx.stroke();
  }
  ctx.restore();
};

// Separate decorative particles from the engine's random-number stream,
// including when a player chooses reduced motion or skips the effect.
let neonEffectsSeed=0x193c4fa1;
function neonEffectsRandom(){
  neonEffectsSeed^=neonEffectsSeed<<13;
  neonEffectsSeed^=neonEffectsSeed>>>17;
  neonEffectsSeed^=neonEffectsSeed<<5;
  return (neonEffectsSeed>>>0)/4294967296;
}

// Show the card back during the first half of an actual face reveal.
const neonFlipAnimation=v13Animate;
v13Animate=function(element,frames,options){
  if(!element?.matches('.va-card:not(.va-back),.v10-bigcard:not(.v10-cardback)')||
     !frames[0]?.transform?.includes('rotateY(-90deg)')||neonMotionReduced()){
    return neonFlipAnimation(element,frames,options);
  }
  const back=document.createElement('i');
  back.className='neon-card-reveal-back';
  back.setAttribute('aria-hidden','true');
  element.append(back);
  const delay=options.delay||0;
  const duration=options.duration||300;
  const mask=back.animate([{opacity:1},{opacity:1,offset:.48},{opacity:0,offset:.49},{opacity:0}],{delay,duration});
  const clean=()=>back.remove();
  mask.addEventListener('finish',clean,{once:true});
  mask.addEventListener('cancel',clean,{once:true});
  return neonFlipAnimation(element,[
    {...frames[0],transform:frames[0].transform.replace('rotateY(-90deg)','rotateY(-178deg)')},
    {transform:'rotateY(-90deg)',offset:.49},
    {transform:'none',opacity:1}
  ],options);
};
