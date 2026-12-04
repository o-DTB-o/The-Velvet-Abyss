// House hosts use a four-frame portrait strip. Dialogue reads settled state;
// it never draws outcomes or advances a live table.
const roomHosts={
 bj:['Iris Vale','Green Room','Cards up. I draw on soft seventeen.'],
 hilo:['Vic Vellum','Velvet or Velvet?','One card to beat. Call it, or walk with the chips.'],
 slots:['Kit Relay','Night service','Four paid calls on each of the first three floors.'],
 plinko:['Kit Relay','Relay desk','Pick a risk and a row count. I’ll light the landing.'],
 wheel:['Kit Relay','Channel 13','Three broadcasts. Twelve sectors. Your wire.'],
 construct:['Kit Relay','Hardline','The reels are live. Watch for the Override.'],
 roul:['Iris Vale','Private room','Place your chips before the ball drops.'],
 baccarat:['Iris Vale','Ghost salon','Player, Banker, or Tie. The shoe does the rest.'],
 sicbo:['Vic Vellum','Signal cage','Three dice under glass. Pick your call.'],
 crash:['Kit Relay','Packet exchange','The line is open. Cash out before it breaks.'],
 mines:['Vic Vellum','Cold storage','A safe tile raises the offer. You decide when to leave.'],
 keno:['Kit Relay','Dead drop','Four addresses on the ticket. Eight packets on the wire.']
};
function roomDialogue(room){
  if(room==='bj'&&BJ&&!BJ.done){
    if(BJ.offer)return 'Ace showing. Insurance is on the table.';
    return 'You have '+hv(BJ.p)+'. Your move.';
  }
  if(room==='hilo'&&HL&&!HL.over)return HL.s?'That makes '+HL.s+'. Take the offer or call another.':'First card is up. Higher or lower?';
  if(room==='slots'&&S.floor>=3)return 'The subsidy is spent. The exchange still pays its lines.';
  if(VA_last?.game===room&&!VA_current)return VA_last.net>0?'That puts you '+fmt(VA_last.net)+' ahead on the round.':VA_last.net===0?'Even money. The book is square.':'Round closed. '+fmt(Math.abs(VA_last.net))+' down.';
  return roomHosts[room][2];
}
const studioPage=neonMotionPage;
neonMotionPage=function(route){
  studioPage(route);
  if(view!=='floor'||!roomHosts[tab])return;
  const bar=document.querySelector('.casino-toolbar');
  if(!bar)return;
  const [name,channel]=roomHosts[tab];
  const host=document.createElement('div');
  host.className='studio-host '+(name==='Iris Vale'?'iris':name==='Vic Vellum'?'vic':'kit');
  host.innerHTML='<i aria-hidden="true"></i><div><small>'+channel+' • '+name+'</small><p>'+roomDialogue(tab)+'</p></div>';
  bar.querySelector('.studio-host')?.remove();bar.append(host);
};
