// Cash is expressed in multiples of the original wager until settlement.
const ManifestMath = (() => {
  const names=['Amber','Garnet','Amethyst','Aquamarine','Emerald','Sapphire','Ruby','Diamond','Copper','Silver','Gold','Collect','Scatter','Wild'];
  const rates=[.52,.68,.85,1.05,1.4,2,3,5];
  const weights=[15,14,13,12,11,10,9,8];
  const coins=[[.25,.5,.75],[1,1.5,2.5],[4,6,8]];
  const cap=250;
  function distribution(route,opening){
    let sum=0;
    return [...weights,1.8,.6,.12,route==='high'?.55:1.25,opening&&!route?1.75:0,1.3].map(w=>sum+=w);
  }
  function groups(board){
    const buckets=Array.from({length:14},()=>[]);
    board.forEach((tile,i)=>buckets[tile.kind].push(i));
    const wild=buckets[13].slice(), wins=[];
    for(let kind=7;kind>=0;kind--){
      const cells=buckets[kind],need=Math.max(0,8-cells.length);
      if(!cells.length||need>wild.length)continue;
      cells.push(...wild.splice(0,need));
      wins.push({kind,cells,value:rates[kind]*(cells.length>=12?6:cells.length>=10?2.5:1)});
    }
    return wins;
  }
  function spin(random,route='',protect=false,limit=cap,record=true){
    let id=0,gems=0,bank=0,cascades=0;
    const frames=[],opening=distribution(route,true),refill=distribution(route,false);
    function tile(kind){
      const tier=coins[kind-8];
      return {id:++id,kind,value:tier?tier[Math.floor(random()*tier.length)]:0};
    }
    function draw(dist){
      const pick=random()*dist.at(-1);
      return tile(dist.findIndex(n=>pick<n));
    }
    let board=Array.from({length:30},()=>draw(opening));
    if(protect){
      const first=Math.floor(random()*30),second=(first+1+Math.floor(random()*29))%30;
      board[first]=tile(11);board[second]=tile(8);
    }
    const scatters=board.filter(t=>t.kind===12).length;
    function event(label,extra={}){if(record)frames.push({label,board:board.slice(),...extra});}
    event(protect?'Guaranteed collection':'Shipment received');
    while(gems<limit){
      const wins=groups(board);
      if(!wins.length)break;
      cascades++;
      const clear=new Set(wins.flatMap(w=>w.cells));
      gems=Math.min(limit,gems+wins.reduce((sum,w)=>sum+w.value,0));
      event('Facet match',{clear:[...clear],gems});
      if(gems>=limit)break;
      const next=Array(30);
      for(let col=0;col<6;col++){
        const keep=board.filter((_,i)=>i%6===col&&!clear.has(i));
        while(keep.length<5)keep.unshift(draw(refill));
        keep.forEach((t,row)=>next[row*6+col]=t);
      }
      board=next;event('Gravity refill');
    }
    const collector=board.some(t=>t.kind===11),sum=board.reduce((n,t)=>n+t.value,0);
    bank=collector?Math.min(limit-gems,sum*(route==='high'?2:1)):0;
    event(bank?'Shipment banked':sum&&!collector?'Collector required':'Manifest closed',{bank});
    return {gems,bank,cascades,scatters,frames};
  }
  function bonus(random,route,limit=cap,record=true){
    if(!['low','high'].includes(route))throw Error('Unknown shipment');
    const spins=[];let bank=0,gems=0,protectedFinal=false;
    for(let i=0;i<6&&limit-gems-bank>1e-8;i++){
      protectedFinal=i===5&&route==='low'&&bank===0;
      const s=spin(random,route,protectedFinal,limit-gems-bank,record);
      spins.push(s);bank+=s.bank;gems+=s.gems;
    }
    return {spins,bank,gems,protectedFinal};
  }
  return {version:1,names,rates,cap,spin,bonus,groups};
})();
if(typeof module!=='undefined')module.exports=ManifestMath;
