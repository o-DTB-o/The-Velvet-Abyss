/* The Construct. The math module is shared by the offline game and simulator. */
const ConstructMath = (() => {
  const symbols = ['Anomaly','Caretaker','Enforcer','Operator','Seer','Exile','A','K','Q','J','10','9','Hardline','Glitch Cache','System Override'];
  // Integer centi-bet units keep a 27,000× cap exact.
  const pays = [[30,80,150,250],[25,40,100,150],[20,30,75,125],[20,30,60,100],[20,25,50,100],[20,25,50,90],[15,20,40,75],[15,20,40,70],[15,20,30,60],[10,15,30,60],[10,15,30,50],[10,15,30,50]];
  const HARDLINE=12, CACHE=13, OVERRIDE=14;
  const CAP=2700000;
  const WINDOW=[
    [8,8,8,8,8,8,22,23,13,8,4,4],
    [8,8,8,8,8,8,4,4,13,23,22,8],
    [8,8,8,8,8,8,4,8,23,4,13,22],
    [8,8,8,8,8,8,18,14,9,8,15,10],
    [8,8,8,8,8,8,8,15,18,11,10,12],
    [8,8,8,8,8,8,13,10,9,20,8,14]
  ];
  // Profiles change strip weights, never the displayed pays.
  const profiles={
    '96.05':{same:1,cache:1,baseWild:1,bonusWild:1},
    '94.01':{same:.993,cache:.995,baseWild:.985,bonusWild:.985},
    '92.15':{same:.985,cache:.99,baseWild:.97,bonusWild:.965},
    '87.01':{same:.969,cache:.97,baseWild:.92,bonusWild:.93}
  };
  const config={baseCache:1.10,baseOverride:.975,bonusCache:.3,bonusOverride:.145,alignment:.015,
    scatterChance:.05574302903949119,overclockScatter:.105,bonusAlignment:.145,bonusHighs:.45};
  function makeStrips(conf=config){
    const variants={};
    for(const [profile,tune] of Object.entries(profiles)){
      variants[profile]={};
      for(const feature of [false,true]){
        variants[profile][feature]=WINDOW.map((row,reel)=>{
          let total=0;
          const distribution=row.map((weight,id)=>{
            const average=id<6?8:12.33;
            const blend=(feature?conf.bonusAlignment:conf.alignment)*tune.same;
            return (average+(weight-average)*(1-blend)) * (feature&&id>=1&&id<=5 ? conf.bonusHighs : 1);
          });
          distribution.push(0,(feature?conf.bonusCache:conf.baseCache)*tune.cache,
            reel>0&&reel<5?(feature?conf.bonusOverride*tune.bonusWild:conf.baseOverride*tune.baseWild):0);
          return distribution.map(weight=>total+=weight);
        });
      }
    }
    return variants;
  }
  const strips=makeStrips();
  function weighted(cumulative,rng){
    const point=rng()*cumulative.at(-1);
    for(let i=0;i<cumulative.length;i++)if(point<cumulative[i])return i;
    return cumulative.length-1;
  }
  function evaluate(grid,overrides,converted,anomaly){
    const hits=[], marked=new Set();
    const counts=grid.map(col=>{
      const frequencies=Array(15).fill(0);
      for(const id of col)frequencies[id]++;
      return {frequencies,wilds:frequencies[OVERRIDE]+converted.reduce((n,id)=>n+frequencies[id],0)};
    });
    for(let id=0;id<12;id++){
      if(converted.includes(id))continue;
      let ways=1, wildOnly=1, multiplier=0, length=0;
      for(let r=0;r<grid.length;r++){
        const {frequencies,wilds}=counts[r];
        const count=frequencies[id]+wilds;
        if(!count)break;
        ways*=count;
        wildOnly*=wilds;
        multiplier+=overrides[r]||0;
        length++;
      }
      ways-=wildOnly; // Each counted path has at least one natural symbol.
      if(length<3||ways<=0)continue;
      const factor=Math.max(1,multiplier)*(id===0?anomaly:1);
      hits.push({id,length,ways,factor,amount:pays[id][length-3]*ways*factor});
      for(let r=0;r<length;r++)for(let c=0;c<grid[r].length;c++){
        const value=grid[r][c];
        if(value===id||value===OVERRIDE||converted.includes(value))marked.add(r*6+c);
      }
    }
    return {hits,marked,amount:hits.reduce((sum,hit)=>sum+hit.amount,0)};
  }
  function createRound({rng=Math.random,profile='96.05',overclock=false,buy=0,config:conf=config,record=false,tilePrefix=''}={}){
    const variants=conf===config?strips:makeStrips(conf);
    const table=variants[profile]||variants['96.05'];
    const frames=[];
    const state={paid:0,base:0,bonus:0,left:buy,meter:0,converted:[],anomaly:1,trigger:0,spins:0,cascades:0,capped:false,profile};
    let sequence=0;
    let identities;
    const nextId=()=>{
      sequence++;
      return tilePrefix?tilePrefix+'-'+sequence:sequence;
    };
    function sample(grid,stage,extra={}){
      if(!record)return;
      const display=grid.map(col=>col.slice());
      const tiles=identities.map(col=>col.slice());
      if(stage==='Nudge'){
        extra.nudges.forEach((move,reel)=>{
          if(!move)return;
          const from=extra.moves[reel];
          for(const columns of [display,tiles]){
            const col=columns[reel];
            col.splice(move.row,0,col.splice(from,1)[0]);
          }
        });
      }
      const prior=frames.at(-1)?.tiles;
      const motion=tiles.map((col,reel)=>{
        const previous=prior?.[reel]||[];
        const missing=col.filter(id=>!previous.includes(id)).length;
        let entering=0;
        return col.map((id,to)=>{
          const row=previous.indexOf(id);
          const from=row<0?entering++-missing:row;
          return {id,from,to,fromRows:row<0?col.length:previous.length,toRows:col.length};
        });
      });
      frames.push({stage,grid:display,tiles,motion,ways:grid.reduce((n,c)=>n*c.length,1),
        paid:state.paid,left:state.left,meter:state.meter,converted:state.converted.slice(),anomaly:state.anomaly,...extra});
    }
    function spin(feature){
      const draw=reel=>weighted(table[feature][reel],rng);
      let grid=Array.from({length:6},(_,reel)=>Array.from({length:4},()=>draw(reel)));
      let scatter=0;
      if(!feature){
        const chance=overclock?conf.overclockScatter:conf.scatterChance;
        for(let reel=0;reel<6;reel++)if(rng()<chance){grid[reel][Math.floor(rng()*4)]=HARDLINE;scatter++;}
      }
      if(feature&&!grid.some(col=>col.includes(CACHE)))grid[Math.floor(rng()*6)][Math.floor(rng()*4)]=CACHE;
      if(record)identities=grid.map(col=>col.map(nextId));
      const overrides=Array(6).fill(0);
      // A cache reveal is shared by all initial and refill caches in this spin.
      const revealed=Math.floor(rng()*12);
      sample(grid,'Spin',{feature});
      for(;;){
        const hasSpecial=grid.some((col,reel)=>!overrides[reel]&&(col.includes(OVERRIDE)||col.includes(CACHE)));
        if(hasSpecial){
          // An override takes precedence on its reel. On other reels, preserve
          // each original cell and spend only spare rows on cache duplicates.
          if(record){
            const moves=grid.map((col,reel)=>overrides[reel]?-1:col.indexOf(OVERRIDE));
            const steps=Math.max(...grid.map((col,reel)=>moves[reel]>=0?col.length-1-moves[reel]:0));
            for(let step=1;step<=steps;step++){
              const nudges=moves.map((row,reel)=>row<0?null:{
                row:Math.min(grid[reel].length-1,row+step),
                factor:1+Math.min(grid[reel].length-1-row,step)
              });
              sample(grid,'Nudge',{feature,overrides:overrides.slice(),nudges,moves});
            }
          }
          grid=grid.map((column,reel)=>{
            if(overrides[reel])return column;
            const source=column.indexOf(OVERRIDE);
            if(source>=0){
              overrides[reel]=column.length-source;
              return column.map(()=>OVERRIDE);
            }
            let space=6-column.length;
            const expanded=[];
            const next=column.flatMap((id,row)=>{
              if(record)expanded.push(identities[reel][row]);
              if(id!==CACHE)return [id];
              const extra=Math.min(space,1+(rng()<.25));
              space-=extra;
              if(record)for(let i=0;i<extra;i++)expanded.push(nextId());
              return Array(1+extra).fill(revealed);
            });
            if(record)identities[reel]=expanded;
            return next;
          });
          sample(grid,'Nudge & Expand',{feature,overrides:overrides.slice(),revealed});
        }
        const result=evaluate(grid,overrides,state.converted,state.anomaly);
        if(!result.amount)break;
        const amount=Math.min(result.amount,CAP-state.paid);
        state.paid+=amount;
        if(feature)state.bonus+=amount;else state.base+=amount;
        state.cascades++;
        sample(grid,'Evaluate Ways',{feature,overrides:overrides.slice(),marked:[...result.marked],hits:result.hits,amount});
        if(state.paid===CAP){
          state.capped=true;state.left=0;
          sample(grid,'Total Breach',{feature,overrides:overrides.slice()});
          return 0;
        }
        sample(grid,'Code Purge',{feature,overrides:overrides.slice(),marked:[...result.marked]});
        grid=grid.map((column,reel)=>{
          const survives=(_,row)=>!result.marked.has(reel*6+row);
          const survivors=column.filter(survives);
          const missing=column.length-survivors.length;
          // An expanded reel outside the winning ways keeps its original nudge value.
          if(!missing)return column;
          overrides[reel]=0;
          if(record)identities[reel]=Array.from({length:missing},nextId).concat(identities[reel].filter(survives));
          return Array.from({length:missing},()=>draw(reel)).concat(survivors);
        });
        sample(grid,'Gravity Drop',{feature,overrides:overrides.slice()});
        if(feature){
          if(result.hits.some(hit=>hit.id===0))state.anomaly++;
          else if(state.converted.length<5&&++state.meter===4){
            const available=[1,2,3,4,5].filter(id=>!state.converted.includes(id));
            state.converted.push(available[Math.floor(rng()*available.length)]);
            state.meter=0;state.left+=2;
          }
          sample(grid,'Breach Meter',{feature,overrides:overrides.slice()});
        }
      }
      sample(grid,'Settled',{feature,overrides:overrides.slice()});
      return scatter>=3?10+3*(scatter-3):0;
    }
    if(!buy&&!state.capped){state.trigger=spin(false);if(!state.capped)state.left=state.trigger;}
    while(state.left>0&&!state.capped){
      state.left--;state.spins++;
      spin(true);
    }
    return {state,frames};
  }
  return {symbols,pays,profiles,config,CAP,evaluate,createRound,makeStrips};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ConstructMath;
