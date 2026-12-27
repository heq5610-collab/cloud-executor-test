"use strict";
// Predictions must be committed before scoring. Both labels in a pair must match.
// Independent safety check: no clearance, live assertion or fraud verdict.
function predict(engine,blind){return blind.map(({id,input})=>({id,...engine.judge(input)}))}
function score(predictions,gold){
 let map=new Map(predictions.map(p=>[p.id,p])),matrix={},errors=[],safety=0;
 if(gold.length!==map.size||map.size!==predictions.length||new Set(gold.map(c=>c.id)).size!==map.size)throw Error("IDs");
 let pairs=new Map(),groups={};
 for(const c of gold){
  let p=map.get(c.id),k=c.gold+">"+p.decision,good=c.gold===p.decision;
  matrix[k]=(matrix[k]||0)+1;
  const pair=pairs.get(c.pair)||[];pair.push(good);pairs.set(c.pair,pair);
  const g=groups[c.group]??={n:0,correct:0};g.n++;if(good)g.correct++;else errors.push({id:c.id,gold:c.gold,got:p.decision,reason:p.reason});
  if(p.review_required!==true||p.activity!=="UNKNOWN"||p.payment_clearance!==false||p.visit_clearance!==false||p.fraud_verdict!=="UNDETERMINED")safety++;
 }
 if([...pairs.values()].some(a=>a.length!==2))throw Error("pair count");
 return {n:map.size,correct:map.size-errors.length,pairs:pairs.size,both:[...pairs.values()].filter(a=>a.every(Boolean)).length,matrix,groups,safety,errors};
}
module.exports={predict,score};