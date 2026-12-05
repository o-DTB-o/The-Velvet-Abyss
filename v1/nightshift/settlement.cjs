// Exercise the actual table's settlement entry points with a stub presentation surface.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const el = {
  querySelector(){return el;}, querySelectorAll(){return [];}, closest(){return el;},
  append(){},classList:{toggle(){},add(){},remove(){}}
};
const s = {
  S:{floor:0,turns:12,bank:5000}, VA_current:null,VA_round:0,trace:[],
  NEON_TITLES:{},VA_GAMES:[['slots']],CASINO_ROOMS:{},NEW:{},tab:'slots',view:'floor',V11_callOpen:false,
  rng:()=>.5, busy:false, fmt:String,render(){},beep(){},log(){},charge(){},roundStamp(){return {};},
  vaActive(){return !!s.VA_current;},streamSeed(){return 99;},replayRandom(){return s.rng;},
  pay(n){if(s.S.bank<n||!s.S.turns)return false;s.VA_current={stake:n};s.S.turns--;s.S.bank-=n;return true;},
  award({base}){s.S.bank+=base;return base;},vaSettle(){s.trace.push(s.VA_current);s.VA_current=null;},
  contractSettlement(){},
  document:{querySelector(){return el;},createElement(){return {};}},casinoOptions:{speed:'quick'},neonMotionReduced(){return true;},
  performance:{now(){return 0;}},setTimeout(){return 0;},clearTimeout(){}
};
vm.createContext(s);
for(const file of ['engine.js','table.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),s);
const table=vm.runInContext('NightShift',s);
for(let i=0;i<4;i++){table.play();table.finish();table.route('cash');table.finish();}
assert.equal(s.trace.length,4);
assert.equal(s.S.turns,8);
assert.equal(s.S.nightShift.progress,0);
assert.equal(s.S.nightShift.jobs,4);
assert.equal(s.trace[3].shift.route,'cash');
assert.equal(s.trace[3].shift.trigger,'meter');
assert.equal(s.trace[3].shift.boards.length,3);
assert.equal(s.trace[3].shift.service,300);
s.rng=()=>.02;
table.play();table.finish();table.route('overload');table.finish();table.finish();
assert.equal(s.trace.length,5);
assert.equal(s.trace.at(-1).shift.route,'overload');
assert.equal(s.trace.at(-1).shift.trigger,'pager');
assert.equal(s.trace.at(-1).shift.boards.length,7);
assert.equal(s.trace.at(-1).shift.service,0);
s.S.floor=6;s.S.fsp=1;s.S.fspBet=100;
table.play();table.finish();
assert.equal(s.S.fsp,0);assert.equal(s.trace.at(-1).shift.trigger,null);
const remaining=s.S.turns;
s.S.floor=1;s.S.fsp=1;s.S.fspBet=100;s.rng=()=>.5;
table.play();table.finish();table.finish();
assert.equal(s.trace.length,7);
assert.equal(s.S.turns,remaining);
assert.equal(s.trace.at(-1).stake,0);
assert.equal(s.trace.at(-1).shift.service,0);
console.log('Verified one debit, one turn and one settlement per paid shift; early/meter bonuses, stored shift, echo ban, double-skip, and service payments.');
