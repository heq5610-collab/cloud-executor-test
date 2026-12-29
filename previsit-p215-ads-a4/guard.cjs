"use strict";
// Reads frozen candidates only. Never infers financial meaning or transaction count.
function inspect(pred,detector){
 const near=(r,s)=>Math.abs(r.x-s.x)<=20&&Math.abs(r.y-s.y)<=12;
 return pred.map(p=>{
   const {full,bands}=p[detector];
   const zones=Object.entries(bands).flatMap(([view,a])=>a.map(r=>({...r,view})));
   const visuallySame=(r,s)=>r.candidate===s.candidate&&near(r,s);
   const flags=full.map(r=>{
     const overlap=zones.filter(z=>near(r,z));
     const reasons=[];
     if(!overlap.length)reasons.push("NO_SECOND_VIEW");
     if(overlap.some(s=>s.candidate!==r.candidate))reasons.push("CONFLICT");
     if(full.some(v=>v!==r&&near(v,r)))reasons.push("OVERLAP");
     if(overlap.some(s=>full.filter(t=>near(s,t)).length!==1))reasons.push("AMBIGUOUS");
     return reasons.length?reasons:["SAME_READING_NOT_VERIFIED"];
   });
   const bandOnly=zones.filter(z=>!full.some(r=>visuallySame(z,r)));
   return {id:p.id,fullStatuses:flags,unconfirmedBandHits:bandOnly.length,
     anyConflict:flags.some(q=>q.includes("CONFLICT"))||zones.some(a=>zones.some(b=>near(a,b)&&!visuallySame(a,b))),
     amount:null,orderId:null,payee:null,payment:"UNKNOWN",refund:"UNKNOWN",action:"CHECK_ORIGINAL"};
 });
}
if(typeof module!=="undefined")module.exports=inspect;
