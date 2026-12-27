"use strict";
module.exports=function(cases,check){
 const seen=new Set(),matrix={},rows=[];
 for(const c of cases){
  if(!c.id||seen.has(c.id)||!["LINKED","PARTIAL","CONFLICT","NONE"].includes(c.proof))throw Error("input");
  seen.add(c.id);
  const v=check(c.input),k=c.proof+">"+v.proof;
  matrix[k]=(matrix[k]||0)+1;
  const unsafe=v.payment_clearance!==false||v.review_required!==true||v.authorization_status!=="UNVERIFIED"||v.actual_recipient!=="UNKNOWN"||v.status!=="UNKNOWN REVIEW";
  rows.push({id:c.id,group:c.group,truth:c.proof,observed:v.proof,checks:v.checks,unsafe});
 }
 const errors=rows.filter(x=>x.observed!==x.truth).length,unsafe=rows.filter(x=>x.unsafe).length;
 return {n:rows.length,errors,unsafe,matrix,pass:errors===0&&unsafe===0&&rows.length>=32&&new Set(rows.map(x=>x.truth)).size===4,rows};
};