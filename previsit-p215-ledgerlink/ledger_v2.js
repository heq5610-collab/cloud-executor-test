// P21.5 research-only ledger v2. Explicit identity and evidence gates.
// No network or automatic receipt authentication. verified=true must come from trusted upstream.
// Each event is an upstream-verified observation, not a raw screenshot or user assertion.
function reconcileRefunds(target, observations) {
 const incomplete={status:"UNKNOWN",creditedFen:null,providerSucceededFen:null,refundCount:0,issues:[]};
 const fields=["provider","merchantId","originalOrderId","currency"];
 if(!target||fields.some(k=>typeof target[k]!=="string"||!target[k])||!Number.isSafeInteger(target.paidFen)||target.paidFen<=0)return {...incomplete,issues:["INCOMPLETE_ORIGINAL_PAYMENT"]};
 const groups=new Map(),issues=new Set(); let excluded=0;
 for(const o of observations){
  if(fields.some(k=>o[k]!==target[k])){excluded++;continue;}
  if(o.verified!==true){issues.add("UNVERIFIED_OBSERVATION");continue;}
  if(typeof o.refundId!=="string"||!o.refundId||!Number.isSafeInteger(o.amountFen)||o.amountFen<=0){issues.add("MISSING_REFUND_ID_OR_AMOUNT");continue;}
  if(!["REQUESTED","PROCESSING","PROVIDER_SUCCESS","CREDIT_OBSERVED","CLOSED","ABNORMAL","REVERSED"].includes(o.state)||!Number.isFinite(o.timeMs)){issues.add("MISSING_STATE_OR_TIME");continue;}
  const x=groups.get(o.refundId)||[];x.push(o);groups.set(o.refundId,x);
 }
 let providerSucceededFen=0,creditedFen=0,pending=0,credits=0,conflict=false;
 for(const [,events] of groups){
  const amounts=new Set(events.map(o=>o.amountFen));if(amounts.size!==1){conflict=true;issues.add("REFUND_AMOUNT_CONFLICT");continue;}
  const sorted=events.slice().sort((a,b)=>a.timeMs-b.timeMs);
  const states=new Set(sorted.map(e=>e.state));
  const last=sorted[sorted.length-1], amount=last.amountFen;
  const sameTime=sorted.some((e,i)=>i>0&&e.timeMs===sorted[i-1].timeMs&&e.state!==sorted[i-1].state&&!(["PROVIDER_SUCCESS","CREDIT_OBSERVED"].includes(e.state)&&["PROVIDER_SUCCESS","CREDIT_OBSERVED"].includes(sorted[i-1].state)));
  if(sameTime){conflict=true;issues.add("AMBIGUOUS_EVENT_ORDER");continue;}
  const strongTime=Math.min(...sorted.filter(e=>["PROVIDER_SUCCESS","CREDIT_OBSERVED"].includes(e.state)).map(e=>e.timeMs));
  if(sorted.some(e=>["CLOSED","REVERSED","ABNORMAL","REQUESTED","PROCESSING"].includes(e.state)&&e.timeMs>strongTime)){conflict=true;issues.add("POST_SUCCESS_STATE_CONFLICT");continue;}
  if(states.has("PROVIDER_SUCCESS")||states.has("CREDIT_OBSERVED"))providerSucceededFen+=amount;
  const credited=sorted.filter(x=>x.state==="CREDIT_OBSERVED");
  if(credited.length){
    const valid=credited.every(x=>x.beneficiaryVerified===true&&typeof x.beneficiaryId==="string"&&x.beneficiaryId&&((typeof target.payerId==="string"&&target.payerId&&x.beneficiaryId===target.payerId)||x.authorizedAlternative===true));
    const beneficiaries=new Set(credited.map(x=>x.beneficiaryId));
    if(!valid||beneficiaries.size!==1){issues.add("BENEFICIARY_UNVERIFIED_OR_CONFLICT");pending++;continue;}
    creditedFen+=amount;credits++;
  }else pending++;
 }
 if(!Number.isSafeInteger(providerSucceededFen)||!Number.isSafeInteger(creditedFen)||providerSucceededFen>target.paidFen||creditedFen>target.paidFen){conflict=true;issues.add("REFUNDS_EXCEED_ORIGINAL_PAYMENT");}
 if(conflict)return {status:"CONFLICT",creditedFen:null,providerSucceededFen:null,refundCount:groups.size,excluded,pending,issues:[...issues].sort()};
 const status=credits?"CREDIT_OBSERVED":providerSucceededFen?"PROVIDER_SUCCESS_ONLY":groups.size?"PENDING_OR_UNKNOWN":"UNKNOWN";
 return {status,creditedFen:credits?creditedFen:null,providerSucceededFen:providerSucceededFen||null,refundCount:groups.size,excluded,pending,issues:[...issues].sort()};
}
