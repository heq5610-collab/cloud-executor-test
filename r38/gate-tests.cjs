"use strict";
// Artificial flags only. No transaction, identity or key is used.
function test(g){
 const root={sourceKind:"AUTHORITY_RECORD",samePayment:true,event:"PAYMENT_SUCCESS",
 paidOn:"2026-09-29",channel:"VERIFIED",amountBasis:"SINGLE_PAID_AMOUNT",productBound:true,
 role:"DIRECT_MERCHANT",hasMerchantName:true,subMerchantBound:null,contractBound:false,
 agencyMandateBound:false,checkoutHostBound:false,conflict:false};
 const ok=[],test=(name,v)=>{if(!v)throw Error(name);ok.push(name)};
 const probe=p=>g.evaluate({...root,...p});
 test("review separated from acceptance",probe({}).merchant==="REVIEWABLE"&&!probe({}).paymentClearance);
 for(const [k,v] of Object.entries({sourceKind:"COMPLAINT",samePayment:false,event:"REFUND_REQUEST",paidOn:"2026-02-30",channel:"CLAIMED",amountBasis:"CLAIM_TOTAL",productBound:null,role:"PAYMENT_PROVIDER",hasMerchantName:false,conflict:true})){
  test("block "+k,probe({[k]:v}).merchant==="UNKNOWN");
 }
 test("unknown conflict",probe({conflict:null}).merchant==="UNKNOWN");
 test("not future",probe({paidOn:"2026-12-28"}).merchant==="UNKNOWN");
 test("exclude older date",probe({paidOn:"2026-09-28"}).inWindow===false);
 test("include cutoff",probe({paidOn:"2026-12-27"}).inWindow===true);
 test("operator only",probe({role:"STORE_DEVELOPER"}).merchant==="UNKNOWN");
 test("sub-merchant needs binding",probe({role:"SUB_MERCHANT"}).merchant==="UNKNOWN");
 test("sub-merchant bound",probe({role:"SUB_MERCHANT",subMerchantBound:true}).merchant==="REVIEWABLE");
 test("merchant does not imply agent",probe({contractBound:true}).entrustedCollection==="UNKNOWN");
 test("mandate without contract",probe({agencyMandateBound:true}).entrustedCollection==="UNKNOWN");
 test("separate mandate",probe({contractBound:true,agencyMandateBound:true}).entrustedCollection==="REVIEWABLE");
 test("policy host excluded",probe({}).billingHost==="UNKNOWN");
 test("host not merchant",probe({checkoutHostBound:true,role:"PLATFORM"}).billingHost==="UNKNOWN");
 test("bound checkout",probe({checkoutHostBound:true}).billingHost==="REVIEWABLE");
 test("no speculative conclusions",probe({}).fraudVerdict==="UNKNOWN"&&probe({}).ultimateBeneficiary==="UNKNOWN");
 const other={...root,paidOn:"2026-12-27"},pair={distinctTransactions:true,distinctSources:true,sameLegalMerchant:true,sameProduct:true};
 test("two dates",g.recurring(root,other,pair)==="REVIEWABLE");
 test("same day insufficient",g.recurring(root,root,pair)==="UNKNOWN");
 for(const k of Object.keys(pair))test("require "+k,g.recurring(root,other,{...pair,[k]:false})==="UNKNOWN");
 let failed=false;try{probe({orderNumber:"REDACTED"})}catch{failed=true}test("reject extra fields",failed);
 return {type:"synthetic engineering checks only",passed:ok.length,checks:ok};
}
module.exports={test};
