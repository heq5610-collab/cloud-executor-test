"use strict";
const {score}=require("../r37/score.cjs");
const rate=(x,d)=>({x,d,pct:d?Math.round(10000*x/d)/100:null});
function mcnemar(a,b){
 const n=a+b;let s=1,c=1;
 for(let i=1;i<=Math.min(a,b);i++){c*= (n-i+1)/i;s+=c}
 return Math.min(1,2*s/2**n);
}
function evaluate(pred,key,paired=true,flow=[]){
 const refs=new Map(key.map(([id,label])=>[id,label]));
 if(pred.length!==key.length||refs.size!==key.length||new Set(pred.map(x=>x.id)).size!==pred.length||pred.some(x=>!["R","N","U"].includes(refs.get(x.id))))throw Error("alignment");
 const verdict=v=>{
  if(paired){
   const {prior,changes,...rest}=score(pred.map(x=>({id:x.id,pre:{...x[v],baselineAlert:x.r38.label==="R"}})),key);
   return rest;
  }
  if([...refs.values()].some(x=>x!=="N"))throw Error("expected only normal controls");
  const n=pred.length,ids=l=>pred.filter(x=>x[v].label===l).map(x=>x.id);
  return {n,falsePositive:rate(ids("R").length,n),abstention:rate(ids("U").length,n),effectiveCoverage:rate(n-ids("U").length,n),exact:rate(ids("N").length,n),alerts:ids("R"),unresolved:ids("U")};
 };
 const delta=t=>{
  const rows=pred.filter(x=>refs.get(x.id)===t),change=(a,b)=>rows.filter(x=>(x.r38.label==="R")===a&&(x.r39.label==="R")===b).map(x=>x.id);
  const gained=change(t!=="R",t==="R"),lost=change(t==="R",t!=="R");
  return {n:rows.length,gained,lost,exactTwoSided:rows.length?mcnemar(gained.length,lost.length):null};
 };
 const result={r38:verdict("r38"),r39:verdict("r39"),risk:delta("R"),normal:delta("N")};
 if(flow.length){
  const valid=["OUT","IN","SECRET","RELAY","NONE","UNKNOWN"],truth=new Map(flow);
  if(flow.length!==pred.length||truth.size!==pred.length||pred.some(x=>!valid.includes(truth.get(x.id))||!valid.includes(x.r39.flow)))throw Error("flow alignment");
  const errors=pred.filter(x=>x.r39.flow!==truth.get(x.id)).map(x=>[x.id,truth.get(x.id),x.r39.flow]);
  result.direction={accuracy:rate(pred.length-errors.length,pred.length),errors,matrix:Object.fromEntries(valid.map(t=>[t,Object.fromEntries(valid.map(l=>[l,pred.filter(x=>truth.get(x.id)===t&&x.r39.flow===l).length]))]))};
 }
 return result;
}
module.exports={evaluate};
