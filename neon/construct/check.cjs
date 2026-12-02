const assert=require('node:assert/strict');
const m=require('./engine.js');
function seed(s){return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/2**32;};}
// A three-reel win with stacked alternatives and two additive wild factors.
const hit=m.evaluate([[0,0],[14,14],[0,0],[7],[8],[9]],[0,2,4,0,0,0],[],2).hits.find(h=>h.id===0);
assert.deepEqual(hit,{id:0,length:3,ways:8,factor:12,amount:2880});
assert.equal(m.evaluate(Array.from({length:6},()=>[14,14]),[],[],1).amount,0);
const rng=seed(1922921);
let checked=0,nudged=0,cap=0,conversions=0,anomaly=0;
for(let i=0;i<1450;i++){
 const {state,frames}=m.createRound({rng,record:true,buy:i%7===0?10:0,overclock:i%2===0});
 assert(state.paid<=m.CAP);
 assert.equal(state.paid,state.base+state.bonus);
 for(const frame of frames){
  assert.equal(frame.grid.length,6);
  assert(frame.grid.every(col=>col.length>=4&&col.length<=6));
  assert.equal(frame.ways,frame.grid.reduce((n,col)=>n*col.length,1));
  if(frame.stage==='Spin'&&frame.feature)assert(frame.grid.flat().includes(13));
  if(frame.stage==='Nudge')nudged++;
 }
 cap+=state.capped;conversions+=state.converted.length;anomaly+=state.anomaly>1;checked++;
}
assert(checked&&nudged&&conversions&&anomaly);
const forced=()=>.00001;
const hard=m.createRound({rng:forced,record:true,buy:10});
assert(hard.state.capped);assert.equal(hard.state.paid,m.CAP);
assert.equal(hard.frames.at(-1).stage,'Total Breach');assert.equal(hard.state.left,0);
console.log({checked,nudged,conversions,anomaly,naturallyCapped:cap,forcedCap:hard.state.paid/100});

// Replays use deterministic draws. Recording movement must never affect math.
const replay=seedValue=>m.createRound({rng:seed(seedValue),record:true});
for(const seedValue of [11,41,60,258]){
 const recorded=replay(seedValue);
 assert.deepEqual(m.createRound({rng:seed(seedValue)}).state,recorded.state);
}
const multi=replay(60);
assert.equal(multi.state.cascades,3);
let duplicateSurvivors=false;
for(const [index,frame] of multi.frames.entries()){
 if(frame.stage!=='Gravity Drop')continue;
 const before=multi.frames[index-1],marks=new Set(before.marked);
 for(const [reel,column] of frame.grid.entries()){
  const survivors=before.tiles[reel].filter((_,row)=>!marks.has(reel*6+row));
  const incoming=column.length-survivors.length;
  assert.deepEqual(frame.tiles[reel].slice(incoming),survivors);
  const values=survivors.map(id=>before.grid[reel][before.tiles[reel].indexOf(id)]);
  if(new Set(values).size<values.length)duplicateSurvivors=true;
  frame.motion[reel].forEach((move,row)=>{
   assert.equal(move.id,frame.tiles[reel][row]);
   assert.equal(move.to,row);
   assert.equal(move.from,row<incoming?row-incoming:before.tiles[reel].indexOf(move.id));
  });
 }
}
assert(duplicateSurvivors);
assert(replay(11).frames.some(f=>f.stage==='Nudge & Expand'&&f.grid.some(col=>col.length>4)&&f.overrides.some(Boolean)));
const converted=replay(41).frames;
const conversion=converted.findIndex(f=>f.converted.length);
assert(conversion>0);
const meter=converted[conversion];
assert.equal(meter.stage,'Breach Meter');
assert.equal(meter.converted.length,1);
assert.equal(meter.meter,0);
assert.equal(meter.left,converted[conversion-1].left+2);
assert.equal(converted.slice(0,conversion).filter(f=>f.feature&&f.stage==='Evaluate Ways'&&!f.hits.some(h=>h.id===0)).length,4);
const retained=replay(258).frames;
const retainedIndex=retained.findIndex((f,i)=>f.stage==='Gravity Drop'&&retained[i-1].overrides.some((v,r)=>v>0&&v<4&&f.overrides[r]===v));
assert(retainedIndex>0);
const held=retained[retainedIndex];
assert(retained[retainedIndex-1].overrides.some((value,reel)=>value>0&&value<4&&value===held.overrides[reel]));
assert.equal(hard.frames.filter(f=>f.stage==='Total Breach').length,1);
assert(hard.frames.at(-2).paid===m.CAP&&hard.frames.at(-1).feature);
console.log('Stable duplicate survivors, simultaneous specials, fourth-cascade conversion, retained Override and exact cap passed.');
const richScatters=seed(312);
const seenTriggers=new Set();
for(let i=0;i<200;i++){
 const r=m.createRound({rng:richScatters,record:true,config:{...m.config,scatterChance:.55}});
 const count=r.frames[0].grid.flat().filter(id=>id===12).length;
 assert.equal(r.state.trigger,count>=3?10+3*(count-3):0);
 seenTriggers.add(count);
}
assert([3,4,5,6].every(count=>seenTriggers.has(count)));
