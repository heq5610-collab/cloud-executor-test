'use strict'
// Human-anchored candidate; not a trained raw-chat classifier. No legal verdict or actual payment verification.
function assess(f){
 const ok=(k,domain)=>domain.includes(f?.[k]);
 if(!f || !ok('payment',['ACTIVE','WAIVED','UNKNOWN']) || !ok('benefit',['PERSONAL','FEATURE','MIXED','UNKNOWN']) || !ok('condition',['LINKED','INDEPENDENT','UNKNOWN']) || !ok('attribution',['CLEAR','UNCLEAR']) || !ok('advance',['ACTIVE','NONE','UNKNOWN'])) return {label:'UNKNOWN',clearance:false,actualMerchant:'UNKNOWN',verifiedPayment:'UNKNOWN',reason:'INPUT_INVALID'};
 let label='UNKNOWN',reason='INSUFFICIENT_CONTEXT';
 if(f.attribution==='CLEAR' && f.advance==='ACTIVE'){label='HIGH';reason='ACTIVE_THIRD_PARTY_ADVANCE_BEFORE_RECEIPT'}
 else if(f.attribution==='CLEAR' && f.payment==='ACTIVE' && f.condition==='LINKED' && ['PERSONAL','MIXED'].includes(f.benefit)){label='HIGH';reason='ACTIVE_PAYMENT_LINKED_TO_PERSONAL_BENEFIT'}
 else if(f.attribution==='CLEAR' && f.advance==='NONE' && f.condition==='INDEPENDENT' && ['ACTIVE','WAIVED'].includes(f.payment) && f.benefit!=='UNKNOWN'){label='LOW';reason='CLEAR_PERSONAL_RELATION_INDEPENDENT_OF_PAYMENT'}
 else if(f.attribution==='CLEAR' && f.advance==='NONE' && f.benefit==='FEATURE' && f.condition!=='UNKNOWN' && ['ACTIVE','WAIVED'].includes(f.payment)){label='LOW';reason='CLEAR_DEFINED_FEATURE_NO_PERSONAL_PROMISE'}
 return {label,reason,clearance:false,actualMerchant:'UNKNOWN',verifiedPayment:'UNKNOWN',amountUsedAsRiskGate:false};
}
module.exports={assess};
