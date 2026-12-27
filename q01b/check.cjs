"use strict";
// This layer consumes reviewed flags only. It does not parse images or query a payment service.
// A reviewer must bind each proposition to one transaction before using it here.
// No identifiers, hostnames, names, text excerpts, order numbers or personal records.
const base = require("../r38/gate.cjs");
const types = {
  source: ["PUBLIC_AUTHORITY","AUTHENTICATED_PUBLIC","PROMO","CLAIM"],
  event: ["CHARGE","AUTHORIZATION","REFUND","REWARD","QUOTE","MEMBERSHIP","PENDING"],
  status: ["SUCCESS","FAILED","PENDING"],
  direction: ["PAYER_OUT","PAYER_IN","NO_MOVEMENT"],
  amount: ["POSITIVE_PAYER_TOTAL","ORDER_TOTAL","NET_AFTER_REFUND","ZERO","QUOTE"],
  binding: ["UNIQUE_PROVIDER_EVENT","UNIQUE_MERCHANT_ORDER","SAME_AMOUNT_DAY","MULTIPLE","TEXT_ONLY"],
  name: ["PAYEE_LEGAL_NAME","DISPLAY_ONLY","AGREEMENT_PARTY","INVOICE_ISSUER","REFUND_SENDER"],
  role: ["DIRECT","SUB","PROCESSOR","AGENT","TECH_PROVIDER","BRAND","UNRESOLVED"],
  channelVerified: null, productVerified: null, subMerchantVerified: null,
  conflict: null, channelScopeVerified: null, merchantScopeVerified: null,
  contractLinked: null, collectionMandateLinked: null, checkoutLinked: null
};
function evaluate(input) {
  if(!input || Object.getPrototypeOf(input)!==Object.prototype)throw Error("Object required");
  const r=Object.create(null);
  for(const [key,v] of Object.entries(input)){
    if(key==="paidOn"){
      if(typeof v!=="string"||!/^20\d\d-\d\d-\d\d$/.test(v))throw Error("Expected calendar day");
    }else{
      if(!Object.hasOwn(types,key))throw Error("Unsupported field");
      const spec=types[key];
      if(spec===null ? typeof v!=="boolean" : !spec.includes(v))throw Error("Unsupported flag");
    }
    r[key]=v;
  }
  const unique=r.channelScopeVerified===true && (r.binding==="UNIQUE_PROVIDER_EVENT" ||
    (r.binding==="UNIQUE_MERCHANT_ORDER" && r.merchantScopeVerified===true));
  const debit=r.event==="CHARGE" && r.status==="SUCCESS" && r.direction==="PAYER_OUT";
  const record={
    sourceKind:r.source==="PUBLIC_AUTHORITY"?"AUTHORITY_RECORD":
        r.source==="AUTHENTICATED_PUBLIC"?"INDEPENDENTLY_AUTHENTICATED_PUBLIC_RECORD":null,
    samePayment:unique, event:debit?"PAYMENT_SUCCESS":null,
    paidOn:r.paidOn, channel:r.channelVerified?"VERIFIED":null,
    amountBasis:r.amount==="POSITIVE_PAYER_TOTAL"?"SINGLE_PAID_AMOUNT":null,
    productBound:r.productVerified,
    role:r.role==="SUB"?"SUB_MERCHANT":r.role==="DIRECT"?"DIRECT_MERCHANT":null,
    hasMerchantName:r.name==="PAYEE_LEGAL_NAME", subMerchantBound:r.subMerchantVerified,
    contractBound:r.contractLinked, agencyMandateBound:r.collectionMandateLinked,
    checkoutHostBound:r.checkoutLinked, conflict:r.conflict
  };
  const checked=base.evaluate(record);
  return {...checked,operator:"UNKNOWN", recurringDebit:"UNKNOWN",safety:"UNKNOWN"};
}
module.exports={evaluate};
