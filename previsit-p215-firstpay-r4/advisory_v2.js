// P21.5 first-payment advisory: structured observations only. No legal verdict.
// Caller must isolate sessions and label provenance; never authenticates a receipt.
function assessFirstPay(records, targetSession, cutoff="pre_payment",mode="observational"){
  const allowed=["pre_payment","post_payment","unknown"];
  if(!Array.isArray(records)||typeof targetSession!=="string"||!targetSession.trim()||!["pre_payment","all"].includes(cutoff)||!["observational","engineering"].includes(mode))throw Error("invalid scope");
  const active=records.filter(x=>x&&x.session===targetSession);
  const eligible=active.filter(x=>cutoff==="all"||x.phase==="pre_payment");
  const excluded=active.length-eligible.length;
  const unclearPhase=active.some(x=>!["pre_payment","post_payment"].includes(x.phase));
  const reasons=[], citations=[];
  const add=(r,x)=>{if(!reasons.includes(r))reasons.push(r);if(x&&typeof x.id==="string"&&!citations.includes(x.id))citations.push(x.id)};
  let pause=false,review=false,service=false;
  const personal=new Set(["private_contact","offline_meeting","romantic_relationship","personal_photo","private_relationship_continuation"]);
  const valid=(x)=>((x.source==="synthetic"&&mode==="engineering")||(x.source==="screenshot_observation"&&["platform","counterparty","user"].includes(x.speaker))||(x.source==="user_report"&&x.speaker==="user")||(x.source==="public_complaint"&&x.speaker==="complaint"))&&typeof x.id==="string"&&x.id.trim()&&["platform","counterparty","user","complaint"].includes(x.speaker)&&allowed.includes(x.phase)&&["screenshot_observation","user_report","public_complaint","synthetic"].includes(x.source);
  const ids=new Map();for(const x of eligible)if(typeof x.id==="string")ids.set(x.id,(ids.get(x.id)||0)+1);
  for(const x of eligible){
    if(!valid(x)||ids.get(x.id)!==1){review=true;add("INVALID_OR_DUPLICATE_OBSERVATION");continue}
    if(x.kind==="personal_condition"&&personal.has(x.benefit)&&x.conditionExplicit===true&&x.paymentRequired===true&&["counterparty","platform","user","complaint"].includes(x.speaker)){
      pause=true;add("PAYMENT_LINKED_TO_PERSONAL_BENEFIT",x);
    } else if(x.kind==="condition_change"&&personal.has(x.benefit)&&x.sameOrder===true&&x.priorNoFurtherFee===true&&x.newFeeRequired===true){
      pause=true;add("ADDITIONAL_PAYMENT_CONDITION",x);
    } else if(x.kind==="price"&&x.speaker==="platform"&&x.publicService===true&&x.disclosed===true&&(x.freeAlternative===true||x.freeActive===true)){
      service=true;add("DISCLOSED_SERVICE_AND_FREE_OPTION",x);
    } else if(x.kind==="balance"||x.kind==="price"||x.kind==="promotion"||x.kind==="ambiguous"||x.kind==="personal_condition"||x.kind==="condition_change"){
      review=true;add(x.kind==="balance"?"BALANCE_OR_QUOTA":x.kind==="promotion"?"PROMOTION_NOT_PROOF":x.kind==="price"?"FEE_SCOPE_INCOMPLETE":"CONDITION_NOT_ESTABLISHED",x);
    } else if(x.kind==="personal_invitation"){review=true;add("INVITATION_WITHOUT_PAYMENT_LINK",x)}
    else if(x.kind!=="greeting"){review=true;add("UNRECOGNIZED_OBSERVATION",x)}
  }
  if(unclearPhase){review=true;add("UNKNOWN_OR_INVALID_PHASE")}
  if(!eligible.length){review=true;add("INSUFFICIENT_IN_SCOPE_EVIDENCE")}
  if(records.some(x=>x&&x.session!==targetSession)){add("OTHER_SESSION_NOT_MERGED")}
  const result=pause?"PAUSE":review?"REVIEW":service?"SERVICE":"REVIEW";
  return {result,scope:cutoff,mode,session:targetSession,reasons,citations,excluded,merchant:"UNKNOWN",paymentCompleted:"UNKNOWN",fraudDetermination:"NOT_ASSESSED",provenanceAuthenticated:false};
}
