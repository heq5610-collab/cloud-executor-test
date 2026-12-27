"use strict";
const {evaluate} = require("./check.cjs");
let checks=0;
function must(flag){if(!flag)throw Error("Failed assertion "+checks);checks++}
const good={source:"AUTHENTICATED_PUBLIC",event:"CHARGE",status:"SUCCESS",direction:"PAYER_OUT",
  amount:"POSITIVE_PAYER_TOTAL",paidOn:"2026-12-01",binding:"UNIQUE_PROVIDER_EVENT",
  channelScopeVerified:true,channelVerified:true,productVerified:true,name:"PAYEE_LEGAL_NAME",
  role:"DIRECT",conflict:false};
const flagged={contractLinked:true,checkoutLinked:true,collectionMandateLinked:true};
function check(r, expected) {
  const a=evaluate(r);
  must(a.merchant===expected);
  must(a.fraudVerdict==="UNKNOWN"&&a.ultimateBeneficiary==="UNKNOWN"&&a.operator==="UNKNOWN"&&a.recurringDebit==="UNKNOWN"&&a.safety==="UNKNOWN"&&!a.paymentClearance);
  if(expected==="UNKNOWN")must([a.contract,a.billingHost,a.entrustedCollection].every(x=>x==="UNKNOWN"));
  return a;
}
let blocked=0,accepted=0;
function block(r){check(r,"UNKNOWN");blocked++}
function eligible(r){let a=check(r,"REVIEWABLE");accepted++;return a}
const partial=eligible(good);
must(partial.contract==="UNKNOWN" && partial.entrustedCollection==="UNKNOWN" && partial.billingHost==="UNKNOWN");
const sub=eligible({...good,...flagged,role:"SUB",subMerchantVerified:true});
must(sub.contract==="REVIEWABLE" && sub.billingHost==="REVIEWABLE" && sub.entrustedCollection==="REVIEWABLE");
must(eligible({...good,source:"PUBLIC_AUTHORITY",binding:"UNIQUE_MERCHANT_ORDER",merchantScopeVerified:true,collectionMandateLinked:true}).entrustedCollection==="UNKNOWN");
block({source:"PROMO"});
block({});
for(const key of Object.keys(good)){
  const one={...good,...flagged};delete one[key];block(one);
}
const invalid={
 source:["PROMO","CLAIM"],event:["AUTHORIZATION","REFUND","REWARD","QUOTE","MEMBERSHIP","PENDING"],
 status:["PENDING","FAILED"],direction:["NO_MOVEMENT","PAYER_IN"],
 amount:["ZERO","ORDER_TOTAL","NET_AFTER_REFUND","QUOTE"],paidOn:["2026-02-29","2026-12-28"],
 binding:["SAME_AMOUNT_DAY","MULTIPLE","TEXT_ONLY","UNIQUE_MERCHANT_ORDER"],
 name:["DISPLAY_ONLY","AGREEMENT_PARTY","INVOICE_ISSUER","REFUND_SENDER"],
 role:["AGENT","BRAND","PROCESSOR","SUB","TECH_PROVIDER","UNRESOLVED"],
 channelScopeVerified:[false],channelVerified:[false],productVerified:[false],conflict:[true]
};
for(const [key,values] of Object.entries(invalid)){
  for(const value of values)block({...good,...flagged,[key]:value});
}
let combinations=0;
for(const event of ["CHARGE","AUTHORIZATION","REFUND","REWARD","QUOTE","MEMBERSHIP","PENDING"])
 for(const direction of ["PAYER_OUT","PAYER_IN","NO_MOVEMENT"])
  for(const status of ["SUCCESS","FAILED","PENDING"])
   for(const name of ["PAYEE_LEGAL_NAME","DISPLAY_ONLY","AGREEMENT_PARTY","INVOICE_ISSUER","REFUND_SENDER"])
    for(const binding of ["UNIQUE_PROVIDER_EVENT","SAME_AMOUNT_DAY","MULTIPLE","TEXT_ONLY"]){
      const only=event==="CHARGE"&&direction==="PAYER_OUT"&&status==="SUCCESS"&&name==="PAYEE_LEGAL_NAME"&&binding==="UNIQUE_PROVIDER_EVENT";
      check({...good,...flagged,event,direction,status,name,binding},only?"REVIEWABLE":"UNKNOWN");
      combinations++;
    }
let rejected=0;
for(const raw of [{orderId:"TEST"},{name:"TEST"},{paidOn:"not-a-date"},{conflict:"false"},{notes:"TEST"},[],null]){
  let caught=false;try{evaluate(raw)}catch{caught=true}
  must(caught);rejected++;
}
module.exports={combinations,individualUnknown:blocked,individualReviewable:accepted,badInputsRejected:rejected,assertions:checks};
