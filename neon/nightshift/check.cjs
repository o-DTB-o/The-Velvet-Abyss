const assert=require('node:assert/strict');
const fs=require('node:fs');
const math=new Function(fs.readFileSync(__dirname+'/engine.js','utf8')+';return NightMath')();
assert.equal(new Set(math.lines.map(p=>p.join(','))).size,64);
const peak=math.board(()=>.99,10,3,true);
assert.equal(peak.wins.length,64);
assert.equal(peak.value,64*10*2.1*3);
const mixed=math.shift(()=>.99,240,9,90,false);
assert.equal(mixed.frames.length,4);
assert.equal(mixed.frames[3].value,Math.round(64*2.1*3*(330/12*5.5)));
assert.equal(math.shift(()=>.99,240,9,90,true).frames.length,3);
let seed=838789,progress=0,volume=0,total=0,paid=0,profit=0;
const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
for(let i=0;i<100000;i++){
  const r=math.shift(rng,30,progress,volume,false);
  total+=r.base;paid+=r.base>0;profit+=r.base>30;
  ({progress,volume}=r);
}
console.log({shifts:100000,returnPct:total/30000,anyReturnPct:paid/1000,profitPct:profit/1000});
