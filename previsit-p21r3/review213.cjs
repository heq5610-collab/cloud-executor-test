'use strict'
// Research-only evidence provenance gate. Does not certify any actual payment.
// Field matching and provenance are intentionally distinct; chat semantics remains P21.2-R3.
const {link}=require('./link213.cjs')
const {assess}=require('../previsit-p21r2/p212r3.cjs')
const U='UNKNOWN', knownScopes=new Set(['WECHAT','ALIPAY','BANK']), nonFinal=new Set(['ORDER_SUBMITTED','PENDING','HOLD_ONLY','REFUND_ACCEPTED','NOT_RECEIVED_CLAIM'])
const validState=new Set([...nonFinal,'PAYMENT_SUCCESS_DISPLAY','REFUND_SUCCESS_DISPLAY'])
function evidenceGate(r){
 r=r&&typeof r==='object'?r:{}
 const k=r.kind,st=validState.has(r.receiptStatus)?r.receiptStatus:U
 const src=r.sourceMode,disp=r.sourceDisposition
 const invalidState=(st==='PAYMENT_SUCCESS_DISPLAY'&&k!=='PAYMENT'&&k!==undefined&&k!==U)||(st==='REFUND_SUCCESS_DISPLAY'&&k!=='REFUND'&&k!==undefined&&k!==U)||(st==='REFUND_ACCEPTED'&&k!=='REFUND'&&k!==undefined&&k!==U)||(st==='HOLD_ONLY'&&k!=='HOLD'&&k!==undefined&&k!==U)
 const scopeConflict=!!r.order&&['PROVIDER','REFUND'].includes(r.order.type)&&knownScopes.has(r.order.scope)&&knownScopes.has(r.channel)&&r.order.scope!==r.channel
 let status='UNRESOLVED_DISPLAY',reason='NO_FINAL_DISPLAY'
 if(disp==='REPORTED_FORGED'){status='EXCLUDED_REPORTED_FORGED';reason='SOURCE_REPORTED_FORGED_NOT_PAYMENT_PROOF'}
 else if(disp==='TUTORIAL_ONLY'||src==='TUTORIAL'){status='TRAINING_ONLY';reason='TUTORIAL_NOT_REAL_TRANSACTION'}
 else if(disp==='INDEX_ONLY'){status='INDEX_ONLY_NOT_PRIMARY';reason='INDEX_NOT_ORIGINAL_EVIDENCE'}
 else if(invalidState||scopeConflict){status='INCONSISTENT_FIELDS';reason=scopeConflict?'PROVIDER_SCOPE_CHANNEL_MISMATCH':'KIND_STATE_MISMATCH'}
 else if(nonFinal.has(st)||k==='HOLD'){status='NON_FINAL_DISPLAY';reason='SUBMISSION_HOLD_OR_REFUND_ACCEPTANCE_NOT_SETTLEMENT'}
 else if(src==='OCR_UNVERIFIED'){status='OCR_UNVERIFIED';reason='UNVERIFIED_TRANSCRIPTION'}
 else if((st==='PAYMENT_SUCCESS_DISPLAY'&&k==='PAYMENT')||(st==='REFUND_SUCCESS_DISPLAY'&&k==='REFUND')){status='DISPLAY_ONLY_NO_BANK_VERIFICATION';reason='SUCCESS_LABEL_NOT_INDEPENDENT_FUNDS_EVIDENCE'}
 return {status,reason,displayState:st,sourceDisposition:typeof disp==='string'&&['REPORTED_FORGED','TUTORIAL_ONLY','INDEX_ONLY','UNVERIFIED','AUTHORIZED_DISPLAY'].includes(disp)?disp:U,verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
}
function review(input){
 const o=input&&typeof input==='object'?input:{}, ps=Array.isArray(o.propositions)?o.propositions:[],rs=Array.isArray(o.receipts)?o.receipts:[]
 if(ps.length>200||rs.length>200)return {schema:'P21.3-review',status:'INPUT_LIMIT',evidence:[],advisory:'PAUSE_AND_VERIFY',verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
 const association=link(ps,rs),evidence=rs.map((r,i)=>({receiptIndex:i,...evidenceGate(r)}))
 let textLevel=U,textReason=U;try{if(Array.isArray(o.turns)&&o.turns.length){const t=assess(o.turns);textLevel=['S','V','I','U'].includes(t.level)?t.level:U;textReason=t.why||U}}catch(e){}
 const conflict=association.rows.some(r=>r.status==='CONFLICT'||r.status==='AMBIGUOUS')
 const invalid=evidence.some(e=>['EXCLUDED_REPORTED_FORGED','INCONSISTENT_FIELDS'].includes(e.status))
 const excluded=evidence.some(e=>['EXCLUDED_REPORTED_FORGED','TRAINING_ONLY','INDEX_ONLY_NOT_PRIMARY','INCONSISTENT_FIELDS'].includes(e.status))
 let advisory='VERIFY_INDEPENDENT_CHANNEL'
 if(invalid||conflict||['V','S'].includes(textLevel))advisory='PAUSE_AND_VERIFY'
 else if(o.phase==='PREPAY'&&rs.length===0)advisory='CHECK_ORDER_BEFORE_FIRST_PAYMENT'
 const messages={
 PAUSE_AND_VERIFY:'先暂停付款。不要凭聊天承诺或对方截图确认到账；从独立打开的官方支付渠道核对订单和收款方。',
 VERIFY_INDEPENDENT_CHANNEL:'相关字段或显示状态不足以证明到账、退款或资金归属；请使用本人官方支付账单核对。',
 CHECK_ORDER_BEFORE_FIRST_PAYMENT:'首次付款前核对服务内容、合同主体、商户名、收费和退款条件；不要用付款换取私人关系。'
 }
 return {schema:'P21.3-review',status:'ANALYZED',phase:o.phase==='PREPAY'?'PREPAY':'POSTPAY_OR_UNKNOWN',textLevel,textReason,association,evidence,anyExcludedSource:excluded,advisory,notice:messages[advisory],verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
}
module.exports={review,evidenceGate}
