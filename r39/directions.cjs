"use strict";
// Supplemental, post-classification, independent text annotations, not ground truth.
function directions(get,keys){
 const classes={S:"SECRET",T:"RELAY",O:"OUT",I:"IN",N:"NONE",U:"UNKNOWN"};
 const counts=()=>({all:0,agreed:0,A:0,B:0,both:0,moneyAgreed:0,moneyCorrect:0,reversed:[],disputed:[],unknownOnAgreement:[]});
 const totals=counts(),sets={},items=[];
 for(const n of ["cases","notices","normal","public-1"]){
  let rows=get(n),pred=get(n+"-pred"),[a,b]=keys[n],stats=sets[n]=counts();
  if(a.length!==rows.length||b.length!==a.length)throw Error("size");
  rows.forEach(([id],i)=>{
   let A=classes[a[i]],B=classes[b[i]],p=pred.find(x=>x.id===id),f=p.r39.flow;
   if(!A||!B)throw Error("annotation");
   items.push([n,id,A,B,f,p.r391?.flow||null]);
   for(const c of [totals,stats]){
    c.all++;c.A+=Number(A===f);c.B+=Number(B===f);
    if(A!==B){c.disputed.push(id);continue}
    c.agreed++;c.both+=Number(f===A);
    if(f==="UNKNOWN"&&A!==f)c.unknownOnAgreement.push(id);
    if(["IN","OUT","RELAY"].includes(A)){
     c.moneyAgreed++;c.moneyCorrect+=Number(A===f);
     if(A==="IN"&&f==="OUT"||A==="OUT"&&f==="IN")c.reversed.push(id);
    }
   }
  });
 }
 return {totals,sets,items};
}
module.exports={directions};
