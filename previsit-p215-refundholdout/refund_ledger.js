// Structured confirmed-credit ledger, isolated engineering prototype.
// IDs must come from verified evidence. Never derive order identity from amount.
function aggregateRefunds(targetOrder, rows){
 if(!targetOrder)return {status:"UNKNOWN",totalFen:null,count:0,reason:"NO_TARGET_ID"};
 const seen=new Map(); let pending=0, conflict=false;
 for(const r of rows){
   if(r.originalOrderId!==targetOrder)continue;
   if(!r.refundId||r.verified!==true||r.creditObserved!==true||!Number.isSafeInteger(r.amountFen)||r.amountFen<=0){pending++;continue;}
   if(seen.has(r.refundId)&&seen.get(r.refundId)!==r.amountFen){conflict=true;continue;}
   seen.set(r.refundId,r.amountFen);
 }
 if(conflict)return {status:"CONFLICT",totalFen:null,count:seen.size,pending};
 if(!seen.size)return {status:"UNKNOWN",totalFen:null,count:0,pending};
 const totalFen=[...seen.values()].reduce((a,b)=>a+b,0);
 if(!Number.isSafeInteger(totalFen))return {status:"CONFLICT",totalFen:null,count:seen.size,pending};
 return {status:"CREDIT_OBSERVED",totalFen,count:seen.size,pending};
}
