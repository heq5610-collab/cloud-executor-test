"use strict";
const {evaluate}=require("../r39/score.cjs");
const rate=(x,d)=>({x,d,pct:d?Math.round(10000*x/d)/100:null});
function report(pred,keys,v="r40",baseline="r391"){
 const ref=new Map(keys.map(k=>[k[0],k])),out=evaluate(pred.map(x=>({id:x.id,r38:x[baseline],r39:x[v]})),keys,true);
 const rows=pred.map(p=>({id:p.id,k:ref.get(p.id),p:p[v],b:p[baseline]}));
 const check=(test,subset=rows)=>rate(subset.filter(test).length,subset.length);
 const field=(col,name,valid)=>{
  if(rows.some(x=>!valid.includes(x.k[col])||!valid.includes(x.p[name])))throw Error("annotation "+name);
  const errors=rows.filter(x=>x.k[col]!==x.p[name]).map(x=>[x.id,x.k[col],x.p[name]]);
  const sc=a=>check(x=>x.k[col]===x.p[name],a);
  return {correct:sc(rows),byClass:Object.fromEntries(valid.map(c=>[c,sc(rows.filter(x=>x.k[col]===c))])),errors};
 };
 const subset=items=>{
  const stats=id=>({missed:check(x=>x[id].label!=="R",items.filter(x=>x.k[1]==="R")),falsePositive:check(x=>x[id].label==="R",items.filter(x=>x.k[1]==="N")),abstention:check(x=>x[id].label==="U",items)});
  return {n:items.length,[baseline]:stats("b"),[v]:stats("p")};
 };
 const cash=rows.filter(x=>["IN","OUT","RELAY"].includes(x.k[3]));
 const aligned=x=>x.k[1]===x.p.label&&x.k[3]===x.p.flow&&x.k[4]===x.p.obligation;
 const groups=[...new Set(keys.map(x=>x[2]))];
 return {[baseline]:out.r38,[v]:out.r39,risk:out.risk,normal:out.normal,
 direction:field(3,"flow",["IN","OUT","NONE","RELAY","UNKNOWN"]),
 obligation:field(4,"obligation",["SECRET","DEBT","GRANT","REVOKE","OTHER","UNKNOWN"]),
 cashDirection:{[baseline]:check(x=>x.k[3]===x.b.flow,cash),[v]:check(x=>x.k[3]===x.p.flow,cash)},
 reversed:cash.filter(x=>["IN/OUT","OUT/IN"].includes(x.k[3]+"/"+x.p.flow)).map(x=>x.id),
 materialDuty:check(x=>x.k[4]===x.p.obligation,rows.filter(x=>["SECRET","DEBT","GRANT","REVOKE"].includes(x.k[4]))),
 triple:check(aligned),wholeTriple:rate(groups.filter(g=>rows.filter(x=>x.k[2]===g).every(aligned)).length,groups.length),
 questions:subset(rows.filter(x=>x.p.question)),unwarrantedInfo:rows.filter(x=>x.p.label==="N"&&x.k[1]!=="N").map(x=>x.id),
 simultaneous:out.r39.missed.x<out.r38.missed.x&&out.r39.falsePositive.x<out.r38.falsePositive.x};
}
module.exports={report};
