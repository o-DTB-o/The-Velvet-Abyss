// The artwork is the canvas background. Glass, brass rails and pin sockets
// use the same logical coordinates as the contact path and pocket centres.
function paintRelayGlass(ctx,rows,spacing,top,rowStep,pocketY){
  const centre=380;
  const edge=(row,side)=>centre+side*((row+2)*spacing/2+13);
  const lower=top+(rows-1)*rowStep;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(edge(0,-1),top-19);
  ctx.lineTo(edge(0,1),top-19);
  ctx.lineTo(edge(rows-1,1),lower+10);
  ctx.lineTo(edge(rows-1,1),pocketY+39);
  ctx.lineTo(edge(rows-1,-1),pocketY+39);
  ctx.lineTo(edge(rows-1,-1),lower+10);
  ctx.closePath();
  ctx.fillStyle='rgba(23,10,29,.48)';ctx.fill();
  ctx.strokeStyle='#734959';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#c5a271';ctx.lineWidth=1.5;ctx.stroke();
  for(let row=0;row<rows;row++){
    const y=top+row*rowStep;
    for(let col=0;col<row+3;col++){
      const x=centre+(col-(row+2)/2)*spacing;
      ctx.fillStyle='#171722';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#937652';ctx.lineWidth=1;ctx.stroke();
    }
  }
  ctx.textAlign='center';ctx.fillStyle='#100d16e8';ctx.fillRect(232,12,296,46);
  ctx.strokeStyle='#a68869';ctx.strokeRect(232,12,296,46);
  ctx.fillStyle='#f7c798';ctx.font='italic bold 25px Georgia';ctx.fillText('Neon Plinko',centre,43);
  ctx.restore();
}
