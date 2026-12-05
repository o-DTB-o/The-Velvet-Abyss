const fs = require('node:fs');
const assert = require('node:assert/strict');
const m = new Function(fs.readFileSync(__dirname + '/engine.js','utf8') + ';return NightMath')();
assert.equal(m.lines.length, 64);
assert.equal(new Set(m.lines.map(p => p.join(','))).size, 64);
for (const p of m.lines) assert.ok(p.length === 5 && p.every(r => Number.isInteger(r) && r>=0 && r<3));
const columns = ids => ids.map(id => Array(3).fill(id));
const peak = m.evaluate(columns([4,4,4,4,4]),10,3);
assert.equal(peak.wins.length,64);
assert.ok(Math.abs(peak.value - 64*10*2.18*3) < 1e-6);
assert.equal(m.evaluate(columns([1,5,1,6,1]),10,1).wins[0].length,3);
assert.equal(m.evaluate(columns([6,5,1,1,1]),10,1).value,0);
assert.equal(m.evaluate(columns([5,5,5,6,1]),10,3).wins[0].symbol,4);
const bonus = m.shift(() => .005,240,9,90,false,true);
assert.equal(bonus.frames.length,3);
assert.equal(bonus.safe,83);
assert.equal(bonus.trigger,'meter');
assert.deepEqual(bonus.offers,['overload','collection']);
assert.equal(bonus.payload.overload.length,m.FREE_SPINS);
assert.ok(bonus.payload.overload.every(frame=>frame.expandedReel===0 && frame.grid[0].every(id=>id===m.WILD)));
const early = m.shift(()=>.02,30,0,0,false);
assert.equal(early.trigger,'pager');
assert.equal(early.safe,8);
assert.equal(early.progress,0);
assert.deepEqual(m.shift(()=>.02,30,9,90,true).offers,[]);
assert.equal(m.shift(()=>.02,30,0,0,true).progress,3);
assert.deepEqual(m.blackoutAward([15,'boost',7],[0,1,2]),{value:29,multiplier:2});
assert.deepEqual(m.blackoutAward([15,'boost',7],[1,0,2]),{value:44,multiplier:2});
const blackout=m.shift(()=>.99,30,9,90,false);
assert.equal(new Set(blackout.payload.blackout).size,6);

let seed=838789,progress=0,volume=0,total=0,leadTotal=0,safeTotal=0,calls=0;
const counts={overload:0,collection:0,blackout:0};
const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
const shifts = Number(process.argv[2] || 10000);
for(let i=0;i<shifts;i++){
  // Always taking a lead simulates an upper bound on lead availability.
  const r=m.shift(rng,30,progress,volume,false,true);
  const value=id=>id==='blackout'?m.blackoutAward(r.payload[id],[0,1,2]).value:
    r.payload[id].reduce((sum,frame)=>sum+frame.value,0);
  if(r.trigger){
    calls++;
    counts[r.offers[0]]++;
  }
  const first=r.trigger?value(r.offers[0]):0;
  // This intentionally selects by feature family, never revealed payouts.
  const preferred=r.offers.find(id=>id==='blackout')||r.offers.find(id=>id==='overload')||r.offers[0];
  total+=Math.round(r.base+first);
  leadTotal+=Math.round(r.base+(r.trigger?value(preferred):0));
  safeTotal+=Math.round(r.base+r.safe);
  ({progress,volume}=r);
}
console.log({shifts,acceptFirst:total/(30*shifts),preferFeatureWithLead:leadTotal/(30*shifts),guaranteedRoute:safeTotal/(30*shifts),callFrequency:calls/shifts,counts});
