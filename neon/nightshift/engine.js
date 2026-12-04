// A shift buys three boards. Keep fractional credits until the shift settles.
// Four choices for each of the first three rows give 64 unique five-reel paths.
const NightMath=(()=>{
  const lines=[];
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){
    lines.push([a,b,c,(a+b+c)%4,(a+2*b+c)%4]);
  }
  const rates=[.075,.375,2.1];
  function board(rng,unit,rank,bonus){
    const grid=Array.from({length:5},()=>Array.from({length:4},()=>Math.floor(rng()*5)));
    const wins=[];
    for(const [index,path] of lines.entries()){
      const symbol=grid[0][path[0]];
      let length=1;
      while(length<5&&grid[length][path[length]]===symbol)length++;
      if(length>=3)wins.push({index,length,symbol,value:unit*rates[length-3]*(symbol===4?rank:1)});
    }
    return {grid,wins,rank,bonus,value:wins.reduce((sum,w)=>sum+w.value,0)};
  }
  function shift(rng,stake,progress,volume,echo){
    const frames=[];
    for(let i=0;i<3;i++){
      frames.push(board(rng,stake/3,1+Math.floor(progress/4),false));
      progress++;volume+=stake/3;
      if(progress===12){
        if(!echo)frames.push(board(rng,volume/12*5.5,3,true));
        progress=0;volume=0;
      }
    }
    return {frames,progress,volume,base:Math.round(frames.reduce((sum,f)=>sum+f.value,0))};
  }
  return {lines,rates,shift,board};
})();
