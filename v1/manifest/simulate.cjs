const math=require('./engine.js');
function rng(seed){return ()=>{seed=(seed+0x6d2b79f5)>>>0;let t=Math.imul(seed^(seed>>>15),seed|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const rounds=Number(process.argv[2]||300000);
for(const route of ['low','high']){
 const base=rng(428),feature=rng(937);
 let triggers=0,hit=0,sum=0,cascades=0,dry=0,longest=0,over10=0,over25=0;
 let coinless=0,bonusSum=0,squares=0;
 for(let i=0;i<rounds;i++){
  const s=math.spin(base,'',false,math.cap,false);
  let value=s.gems+s.bank;
  hit+=value>0;cascades+=s.cascades;
  if(s.scatters>=3){triggers++;const b=math.bonus(feature,route,math.cap-value,false);
   const award=b.gems+b.bank;coinless+=b.bank===0;bonusSum+=award;squares+=award**2;value+=award;}
  sum+=value;dry=value?0:dry+1;longest=Math.max(dry,longest);over10+=value>10;over25+=value>25;
 }
 const mean=bonusSum/triggers,sd=Math.sqrt(squares/triggers-mean**2);
 console.log({route,rounds,triggers,hit:hit/rounds,returnPerStake:sum/rounds,cascades:cascades/rounds,longest,over10,over25,coinless:coinless/triggers,bonusMean:mean,bonusSD:sd,bonusMean95HalfWidth:1.96*sd/Math.sqrt(triggers)});
}
