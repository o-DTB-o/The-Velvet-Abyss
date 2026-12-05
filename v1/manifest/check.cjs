const assert=require('node:assert/strict'),m=require('./engine.js');
const cells=kinds=>kinds.map((kind,id)=>({kind,id,value:0}));
const sample=Array(30).fill(12);
sample.splice(0,6,13,4,4,4,0,4);
assert.deepEqual(m.groups(cells(sample)).map(w=>[w.line,w.kind,w.cells.length,w.value]),[[0,4,4,m.rates[4]*2]]);
sample.splice(0,6,12,1,1,1,1,1);
assert.equal(m.groups(cells(sample)).length,0);
assert.equal(m.groups(cells(Array(30).fill(13))).length,0);
assert.equal(m.groups(cells(Array(30).fill(7))).length,15);
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let seed=1;seed<=2000;seed++){
 const base=m.spin(rng(seed));
 const original=new Map(base.frames[0].board.map(t=>[t.id,t]));
 for(const f of base.frames){
  assert.equal(new Set(f.board.map(t=>t.id)).size,30);
  for(const tile of f.board)if(original.has(tile.id))assert.deepEqual(tile,original.get(tile.id));
  assert.equal(f.board.filter(t=>t.kind===12).length,base.scatters);
 }
 for(const route of ['low','high']){
  const feature=m.bonus(rng(seed),route);
  if(route==='low')assert.ok(feature.bank>0);
  for(const s of feature.spins){
   const board=s.frames.at(-1).board;
   const batch=board.some(t=>t.kind===11)?board.reduce((v,t)=>v+t.value,0):0;
   assert.equal(s.bank,batch*(route==='high'?2:1));
   assert.equal(s.scatters,0);
  }
 }
}
console.log('Wild priority, stable tile identity, scatter scope, both route awards and protection passed.');
