"use strict";
function build(get,evaluate){
 const key=n=>get(n+"-key"),pred=n=>get(n+"-pred");
 const tables={};
 for(const n of ["cases","notices","normal","syn","relay"]){
  tables[n]=evaluate(pred(n),key(n),n!=="normal",n==="syn"?get("syn-flow"):n==="relay"?key(n).map(x=>[x[0],x[3]]):[]);
 }
 const combine=(strict,normalOnly)=>{
  const labels=["cases","notices",...(normalOnly?["normal"]:[])].flatMap(n=>key(n).filter(x=>(!strict||n!=="cases"||![2,5].includes(x[2]))&&(!normalOnly||x[1]==="N")).map(([id,t,p])=>[id,t,n+"-"+p]));
  return evaluate(["cases","notices",...(normalOnly?["normal"]:[])].flatMap(n=>pred(n)).filter(x=>labels.some(y=>y[0]===x.id)),labels,!normalOnly);
 };
 tables.publicPairs=combine(false,false);
 tables.timingSubset=combine(true,false);
 tables.allNormal=combine(false,true);
 return tables;
}
module.exports={build};
