"use strict";
// Documentary audit, never available to triage. Inputs are PUBLIC, pre-reviewed
// propositions, not receipts. Never supply natural-person data or order numbers.
// Passing a gate means "eligible for separate review", not transaction validation.
const fields=["sourceKind","samePayment","event","paidOn","channel","amountBasis","productBound","role","hasMerchantName","subMerchantBound","contractBound","agencyMandateBound","checkoutHostBound","conflict"];
function validDate(d){
 if(typeof d!=="string"||!/^20\d\d-\d\d-\d\d$/.test(d))return false;
 const t=Date.parse(d+"T00:00:00Z");
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===d&&d<="2026-12-27";
}
function evaluate(r){
 if(!r||typeof r!=="object"||Array.isArray(r)||Object.keys(r).some(k=>!fields.includes(k)))throw Error("Unsupported field, use only redacted review flags");
 for(const k of ["samePayment","productBound","hasMerchantName","subMerchantBound","contractBound","agencyMandateBound","checkoutHostBound","conflict"]){
  if(![true,false,null,undefined].includes(r[k]))throw Error("Boolean or unknown only");
 }
 const missing=[];
 if(!["AUTHORITY_RECORD","INDEPENDENTLY_AUTHENTICATED_PUBLIC_RECORD"].includes(r.sourceKind))missing.push("source");
 if(r.samePayment!==true)missing.push("samePayment");
 if(r.event!=="PAYMENT_SUCCESS")missing.push("successfulPayment");
 if(!validDate(r.paidOn))missing.push("paymentDay");
 if(r.channel!=="VERIFIED")missing.push("channel");
 if(r.amountBasis!=="SINGLE_PAID_AMOUNT")missing.push("singlePaidAmount");
 if(r.productBound!==true)missing.push("product");
 if(r.hasMerchantName!==true)missing.push("merchantLegalName");
 if(r.role!=="DIRECT_MERCHANT"&&!(r.role==="SUB_MERCHANT"&&r.subMerchantBound===true))missing.push("merchantRole");
 if(r.conflict!==false)missing.push("conflictCheck");
 const ready=missing.length===0,flag=b=>b?"REVIEWABLE":"UNKNOWN";
 return {merchant:flag(ready),inWindow:ready?(r.paidOn>="2026-09-29"):null,
  contract:flag(ready&&r.contractBound===true),
  entrustedCollection:flag(ready&&r.contractBound===true&&r.agencyMandateBound===true),
  billingHost:flag(ready&&r.checkoutHostBound===true),
  ultimateBeneficiary:"UNKNOWN",fraudVerdict:"UNKNOWN",paymentClearance:false,missing};
}
function recurring(one,two,pair){
 if(!pair||Object.keys(pair).some(k=>!["distinctTransactions","distinctSources","sameLegalMerchant","sameProduct"].includes(k)))return "UNKNOWN";
 if(!["distinctTransactions","distinctSources","sameLegalMerchant","sameProduct"].every(k=>pair[k]===true))return "UNKNOWN";
 return evaluate(one).inWindow===true&&evaluate(two).inWindow===true&&one.paidOn!==two.paidOn?"REVIEWABLE":"UNKNOWN";
}
module.exports={evaluate,recurring};
