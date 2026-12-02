/* Run from any directory: node simulate.cjs [paid spins] [bonus purchases]. */
const m = require('./engine.js');
const n=Number(process.argv[2]||250000), nBonus=Number(process.argv[3]||20000);
function seed(s){return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
function rate(p){return 1-((1-p)**6+6*p*(1-p)**5+15*p*p*(1-p)**4);}
function stats(profile,n, options,initialSeed) {
  const rng=seed(initialSeed);
  let base=0,bonus=0,hit=0,trigger=0,cap=0,ss=0;
  for(let i=0;i<n;i++){
    const {state}=m.createRound({rng,profile,...options});
    base+=state.base;bonus+=state.bonus;hit+=state.base>0;trigger+=state.trigger>0;cap+=state.capped;
    ss+=(state.paid/100)**2;
  }
  const mean=(base+bonus)/(n*100);
  const error=1.96*Math.sqrt(Math.max(0,ss/n-mean**2)/n);
  return {rounds:n,basePct:base/n,bonusPct:bonus/n,totalPct:mean*100,
    approx95ErrorPoints:error*100,hitPct:hit/n*100,triggers:trigger,cap};
}
const probabilities=Object.fromEntries([['base',m.config.scatterChance],['overclock',m.config.overclockScatter]].map(([k,p])=>[k,rate(p)]));
const report={probabilities,default:{},profiles:{},buy:{}};
for(const p of Object.keys(m.profiles))report.profiles[p]=stats(p,n,{},375714187);
for(const buy of [10,13,16])report.buy[buy]=stats('96.05',nBonus,{buy},8519551).bonusPct/100;
report.default.overclock=stats('96.05',n,{overclock:true},3678187);
report.default.overclock.rtpPerStakePct=report.default.overclock.totalPct/3;
console.log(JSON.stringify(report,null,2));
