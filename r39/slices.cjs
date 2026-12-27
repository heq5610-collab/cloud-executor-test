"use strict";
function slices(get){
 const out={};
 for(let n of ["syn","relay","public-1","syn-1","notices","cases"]){
  const pred=get(n+"-pred"),keys=get(n+"-key"),ref=new Map(keys.map(x=>[x[0],x[1]])),inputs=new Map(get(n));
  const where={question:p=>p.r39.question,explicitQuestion:p=>/[吗呢？?]|要不要|用不用|需不需要|可不可以|能不能|是否/.test(inputs.get(p.id))};
  if(n==="syn-1"||n==="syn")where.outgoing=p=>n==="syn-1"?keys.find(x=>x[0]===p.id)[3]==="OUT":new Map(get("syn-flow")).get(p.id)==="OUT";
  out[n]={};
  for(let [name,filter] of Object.entries(where)){
   const rows=pred.filter(filter),ids=rows.map(x=>x.id);
   const table={ids};
   for(let v of pred[0].r391?["r38","r39","r391"]:["r38","r39"]){
    const count=(t,match)=>rows.filter(p=>(t==="*"||ref.get(p.id)===t)&&match(p[v].label)).length;
    table[v]={R:count("R",()=>true),N:count("N",()=>true),missed:count("R",x=>x!=="R"),falsePositive:count("N",x=>x==="R"),abstention:count("*",x=>x==="U")};
   }
   out[n][name]=table;
  }
 }
 return out;
}
module.exports={slices};
