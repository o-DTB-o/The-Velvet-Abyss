// Presentation reads the settled table state. It never draws cards or posts wagers.
(() => {
  'use strict';
  const width = 900, height = 480;
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const suits = ['♠','♥','♣','♦'];
  const suitNames = ['spades','hearts','clubs','diamonds'];
  const hidden = -1;
  let app, unavailable = false, attached, generation = 0, animation;
  let previousRoom, previousRound, previousSignature, previousKeys = new Map();
  const textures = new Map();

  function name(card) {
    if (card === hidden) return 'face down';
    return ranks[card % 13] + ' of ' + suitNames[Math.floor(card / 13)];
  }
  function snapshot(room) {
    if (room === 'hilo') {
      const h = HL;
      return {round:h, groups:[
        {label:'Next',cards:[hidden]},
        {label:'Current',cards:h ? [h.c] : []}
      ], note:h ? (h.msg || 'Call higher or lower') : 'Start the show to reveal the first card',
      step:h?.hist?.length || 0};
    }
    const b = BJ;
    if (!b) return {round:null,groups:[],note:'Place your wager and deal'};
    const shown = b.d.map((card,i) => !b.done && i > 0 ? hidden : card);
    const groups = [{label:'Dealer · ' + hv(b.done ? b.d : [b.d[0]]),cards:shown}];
    const hands = b.hands || [{cards:b.p,bet:b.bet}];
    hands.forEach((hand,i) => {
      const active = !b.done && (b.index || 0) === i;
      const label = hands.length === 1 ? 'Your hand' : 'Hand ' + (i + 1);
      groups.push({label:label + ' · ' + hv(hand.cards) +
        (hand.result ? ' · ' + hand.result : ''),cards:hand.cards.slice(), active});
    });
    return {round:b,groups,note:b.offer ? 'Insurance offered' : '',step:0};
  }

  // All 52 faces and the house back are resolution-independent source drawings.
  // Texture creation happens on first use and is shared across table changes.
  function cardTexture(id) {
    if (textures.has(id)) return textures.get(id);
    const canvas = document.createElement('canvas');
    canvas.width = 216; canvas.height = 300;
    const c = canvas.getContext('2d');
    c.fillStyle = id === hidden ? '#b89964' : '#bd9672';
    c.beginPath(); c.roundRect(1,1,214,298,12); c.fill();
    c.save();
    c.beginPath(); c.roundRect(5,5,206,290,9); c.clip();
    const ground = c.createLinearGradient(0,0,216,300);
    ground.addColorStop(0,id === hidden ? '#24513d' : '#fff5df');
    ground.addColorStop(1,id === hidden ? '#082c26' : '#e3ccb0');
    c.fillStyle = ground; c.fillRect(0,0,216,300);
    for (let y=8; y<298; y+=4) {
      for (let x=7; x<214; x+=4) {
        c.fillStyle = 'rgba(82,49,15,'+(((x*29+y*37)%11)/115)+')';
        c.fillRect(x,y,1,1);
      }
    }
    if (id === hidden) {
      c.strokeStyle = '#dab97c'; c.lineWidth = 2;
      [12,18].forEach(n => c.strokeRect(n,n,216-n*2,300-n*2));
      c.save(); c.beginPath(); c.rect(20,20,176,260); c.clip();
      for (let x=-260;x<=440;x+=22) {
        c.beginPath(); c.moveTo(108,152); c.lineTo(x,-10);
        c.moveTo(108,152); c.lineTo(x,310); c.stroke();
      }
      c.restore();
      c.fillStyle = '#123c2d'; c.beginPath(); c.arc(108,150,33,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle = '#e7cf88'; c.font = 'bold 28px Georgia';c.textAlign='center';c.fillText('VA',108,160);
    } else {
      const rank = ranks[id % 13], suitId = Math.floor(id / 13), suit = suits[suitId];
      c.fillStyle = suitId % 2 ? '#a52b32' : '#1d201d'; c.textAlign='center';
      for(let turn=0;turn<2;turn++) {
        c.save();
        if(turn) {c.translate(216,300);c.rotate(Math.PI);}
        c.font='bold 42px Georgia';c.fillText(rank,31,50);
        c.font='28px Georgia';c.fillText(suit,31,79);c.restore();
      }
      const count = id % 13 + 1;
      const pairs = y => [[75,y],[141,y]];
      const middle = y => [[108,y]];
      const patterns = [
        middle(151),[[108,92],[108,212]],[[108,87],[108,151],[108,215]],
        [...pairs(87),...pairs(215)],[...pairs(87),...middle(151),...pairs(215)],
        [...pairs(87),...pairs(151),...pairs(215)],
        [...pairs(87),...middle(120),...pairs(151),...pairs(215)],
        [...pairs(87),...middle(120),...pairs(151),...middle(181),...pairs(215)],
        [...pairs(78),...pairs(124),...middle(150),...pairs(178),...pairs(224)],
        [...pairs(78),...middle(100),...pairs(124),...pairs(178),...middle(201),...pairs(224)]
      ];
      if(count<=10){
        c.font=(count===1?'90':'40')+'px Georgia';c.textBaseline='middle';
        for(const [x,y] of patterns[count-1]) c.fillText(suit,x,y);
      } else {
        c.strokeStyle='#a98a56';c.lineWidth=2;c.strokeRect(52,75,112,148);
        c.font='25px Georgia';c.fillText('✦',108,108);
        c.font='bold 61px Georgia';c.fillText(rank,108,172);
        c.font='36px Georgia';c.fillText(suit,108,209);
      }
    }
    c.restore();
    const tex = PIXI.Texture.from(canvas);
    textures.set(id,tex);
    return tex;
  }

  function startRenderer() {
    if(app) return true;
    if(unavailable || !window.PIXI) return false;
    try {
      app = new PIXI.Application({width,height,antialias:true,autoStart:false,
        backgroundAlpha:0,resolution:Math.min(window.devicePixelRatio || 1,2)});
      app.view.className='velvet-card-canvas';app.view.setAttribute('aria-hidden','true');
      app.view.addEventListener('webglcontextlost',e => {
        e.preventDefault();app.view.remove();attached?.classList.remove('has-card-canvas');
      });
      app.view.addEventListener('webglcontextrestored',() => {
        const host=attached,room=previousRoom;
        if(host?.isConnected) {previousSignature=null;window.velvetCardStage(room,host);}
      });
      return true;
    } catch {unavailable=true;return false;}
  }
  function layout(room,groupCount,group,i,length) {
    if(room==='hilo') return {x:600,y:group===0?145:339,w:111,h:148,r:0};
    const dealer=group===0, split=groupCount>2;
    const mid=dealer?491:split?(group===1?295:663):477;
    const span=dealer?520:split?290:680;
    const step=Math.min(dealer?71:79,span/Math.max(1,length));
    const compact=split&&length>3;
    return {x:mid+(i-(length-1)/2)*step,y:dealer?236:389,
      w:dealer?79:compact?71:88,h:dealer?84:compact?85:105,
      r:(i-(length-1)/2)*Math.min(0.065,0.28/Math.max(length,1))+(dealer?-.025:.015)};
  }
  function note(host,text,className) {
    const n=document.createElement('span'); n.className=className; n.textContent=text;host.append(n);return n;
  }
  function mountHtml(host,room,model) {
    host.replaceChildren();
    // Persistent background is outside the canvas so it loads even without WebGL.
    const scene=document.createElement('div');scene.className='velvet-card-scene scene-'+room;
    const fallback=document.createElement('div');fallback.className='velvet-card-fallback';
    model.groups.forEach((group,g) => {
      const label=note(scene,group.label,'velvet-card-label group-'+g);
      if(group.active) label.classList.add('active-hand');
      if(room==='bj'&&model.groups.length>2) scene.classList.add('split-stage');
      group.cards.forEach((id,i) => {
        const p=layout(room,model.groups.length,g,i,group.cards.length);
        const face=note(fallback,id===hidden?'VA':ranks[id%13]+suits[Math.floor(id/13)],'velvet-fallback-face');
        if(id===hidden) face.classList.add('back');
        if(id!==hidden && Math.floor(id/13)%2) face.classList.add('red');
        Object.assign(face.style,{left:(100*p.x/width)+'%',top:(100*p.y/height)+'%',width:(100*p.w/width)+'%',height:(100*p.h/height)+'%',transform:'translate(-50%, -50%) rotate('+p.r+'rad)'});
      });
    });
    if(model.note) note(scene,model.note,'velvet-card-note');
    const sr=note(scene,model.groups.map(g=>g.label+': '+(g.cards.map(name).join(', ')||'empty')).join('. ')+'. '+model.note,'velvet-card-sr');
    sr.setAttribute('role','status');fallback.setAttribute('aria-hidden','true');
    scene.append(fallback);host.append(scene);return scene;
  }

  window.velvetCardStage=function(room,host) {
    if(!host || !['bj','hilo'].includes(room)) return;
    const model=snapshot(room), sig=JSON.stringify([model.groups,model.note,model.step]);
    if(host===attached && host.firstElementChild && room===previousRoom && model.round===previousRound && sig===previousSignature) return;
    const sameRound=room===previousRoom && model.round && model.round===previousRound;
    const prior=sameRound ? previousKeys : new Map();
    const sameFrame=sameRound && sig===previousSignature;
    previousRoom=room;previousRound=model.round;previousSignature=sig;attached=host;
    previousKeys=new Map(); ++generation; cancelAnimationFrame(animation);
    host.classList.add('velvet-card-host');host.classList.remove('has-card-canvas');
    const scene=mountHtml(host,room,model);
    if(!startRenderer()) return;
    scene.append(app.view);host.classList.add('has-card-canvas');
    app.stage.removeChildren().forEach(child=>child.destroy({children:true}));
    const movers=[];
    model.groups.forEach((group,g)=>group.cards.forEach((id,i)=>{
      const key=g+'/'+i,old=prior.get(key),p=layout(room,model.groups.length,g,i,group.cards.length);
      previousKeys.set(key,id);
      const sprite=new PIXI.Sprite(cardTexture(id));sprite.anchor.set(.5);sprite.width=p.w;sprite.height=p.h;sprite.rotation=p.r;
      sprite.position.set(p.x,p.y);app.stage.addChild(sprite);
      const move=!sameFrame&&(old!==id || (room==='hilo' && g===1));
      if(move) movers.push({sprite,p,flip:old===hidden||room==='hilo',delay:Math.min(140,(i+g)*40),slide:room==='hilo'&&g===1&&sameRound});
    }));
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const token=generation,began=performance.now();
    function frame(now) {
      if(token!==generation || !host.isConnected) return;
      let unsettled=false;
      for(const {sprite,p,flip,delay,slide} of movers){
        const t=reduced?1:Math.min(1,Math.max(0,(now-began-delay)/380)), ease=1-(1-t)**3;
        if(t<1) unsettled=true;
        sprite.x=p.x+(room==='bj'?87*(1-ease):0);
        sprite.y=p.y-(slide?170:room==='bj'?58:12)*(1-ease);
        sprite.rotation=p.r-(room==='bj'?.18:0)*(1-ease);
        sprite.width=p.w*(flip?Math.max(.08,ease):1);sprite.alpha=Math.min(1,t*6+.08);
      }
      app.render();
      if(unsettled) animation=requestAnimationFrame(frame);
    }
    frame(began);
  };
})();
