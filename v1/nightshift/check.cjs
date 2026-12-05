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
const bonus = m.shift(() => .99,240,9,90,false);
assert.equal(bonus.frames.length,7);
assert.equal(bonus.safe,83);
assert.equal(bonus.trigger,'meter');
assert.ok(Math.abs(bonus.frames[3].value - 64*2.18*3*(330*1.1/12)) < 1e-6);
const early = m.shift(()=>.02,30,0,0,false);
assert.equal(early.trigger,'pager'); assert.equal(early.safe,8);
assert.equal(early.frames.length,7);
assert.ok(early.frames.slice(3).every(frame=>frame.bonus && frame.expandedReel===-1));
const overload = m.shift(()=>.005,120,9,0,false);
assert.ok(overload.frames.slice(3).every(frame=>frame.expandedReel===0 && frame.grid[0].every(id=>id===m.WILD)));
assert.equal(overload.frames.filter(frame=>frame.bonus).length,m.FREE_SPINS); assert.equal(early.progress,0);
assert.equal(m.shift(()=>.02,30,9,90,true).frames.length,3);
assert.deepEqual(m.shift(()=>.02,30,0,0,true).progress,3);

let seed=838789,progress=0,volume=0,total=0,safeTotal=0,paid=0,profit=0,pages=0,calls=0;
const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296;};
const shifts = Number(process.argv[2] || 10000);
for(let i=0;i<shifts;i++){
  const r=m.shift(rng,30,progress,volume,false);
  const bank=Math.round(r.frames.slice(0,3).reduce((s,f)=>s+f.value,0)+r.safe);
  total+=r.base;safeTotal+=bank;paid+=r.base>0;profit+=r.base>30;
  pages+=r.trigger==='pager';calls+=Boolean(r.trigger);
  ({progress,volume}=r);
}
console.log({shifts,variableRouteRtp:total/(30*shifts),guaranteedRouteRtp:safeTotal/(30*shifts),anyReturn:paid/shifts,positiveReturn:profit/shifts,pagerTrigger:pages/shifts,anyDividend:calls/shifts});
