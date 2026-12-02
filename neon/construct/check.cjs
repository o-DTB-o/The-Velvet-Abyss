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
