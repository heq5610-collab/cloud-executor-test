'use strict'
// Only manually observed, sanitized public visual features. This is NOT OCR.
// Never ingest account numbers, actual image bytes, or conclude bank settlement.
const U='UNKNOWN'
const validTypes=new Set(['CHAT','AMOUNT_QUERY','AMOUNT_ANSWER','PROPOSED_REIMBURSEMENT','TRANSFER_PROMISE','PAYMENT_REQUEST','ADVANCE_REQUEST','THIRD_FLOW_CLAIM','TIME_EXPRESSION','TRANSFER_CARD','EMBEDDED_PROOF','FAKE_MARKED_PROOF','UI_BANNER'])
const statuses=new Set(['ACCEPTED_BY_COUNTERPART','RECEIVED_DISPLAY','UNREADABLE','UNKNOWN','FAKE_MARKED'])
const safeAmount=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e10?v:U
function inspect(frames){
 if(!Array.isArray(frames)||frames.length>100)return {valid:false,verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
 const rows=[],mirrorCandidates=[],warnings=[],ignored=[]
 for(const frame of frames){
  if(!frame||typeof frame!=='object'){ignored.push({reason:'INVALID_FRAME'});continue}
  const fid=typeof frame.id==='string'&&/^[A-Za-z0-9_-]+$/.test(frame.id)?frame.id:U,caseId=typeof frame.caseId==='string'&&/^[A-Za-z0-9_-]+$/.test(frame.caseId)?frame.caseId:U;
  if(fid===U||caseId===U||!Array.isArray(frame.observations)||frame.observations.length>60)continue
  const card=[]
  for(let i=0;i<frame.observations.length;i++){
   const o=frame.observations[i];if(!o||typeof o!=='object'){ignored.push({frame:fid,index:i,reason:'INVALID_OBSERVATION'});continue}const k=o.type,displayAmount=safeAmount(o.amount),amountRole=k==='TIME_EXPRESSION'?'NON_MONETARY_TIME':k==='AMOUNT_QUERY'||k==='AMOUNT_ANSWER'?'AMOUNT_NOT_PAYMENT':k==='TRANSFER_CARD'?'DISPLAYED_TRANSFER_AMOUNT':k==='EMBEDDED_PROOF'||k==='FAKE_MARKED_PROOF'?'DISPLAYED_UNVERIFIED_PROOF_AMOUNT':k==='PROPOSED_REIMBURSEMENT'?'PROPOSED_RATE_NOT_PAYMENT':k==='PAYMENT_REQUEST'?'REQUESTED_AMOUNT_NOT_PAYMENT':'CLAIM_OR_UNKNOWN';
   if(!validTypes.has(k)||k==='UI_BANNER'){ignored.push({frame:fid,index:i,reason:'NON_CHAT_OR_UNSUPPORTED'});continue}
   const state=k==='FAKE_MARKED_PROOF'?'FAKE_MARKED':statuses.has(o.state)?o.state:U,side=['LEFT','RIGHT','OVERLAY','UNKNOWN'].includes(o.side)?o.side:U
   const payer=['LEFT','RIGHT','THIRD','UNKNOWN'].includes(o.payer)?o.payer:U,payee=['LEFT','RIGHT','THIRD','UNKNOWN'].includes(o.payee)?o.payee:U
   const row={frame:fid,caseId,index:i,type:k,side,amount:k==='TIME_EXPRESSION'?U:displayAmount,amountRole,currency:o.currency==='CNY'?'CNY':U,displayState:state,claimedPayer:payer,claimedPayee:payee,verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
   rows.push(row)
   if(k==='TRANSFER_CARD')card.push(row)
   if(k==='FAKE_MARKED_PROOF')warnings.push({frame:fid,type:'SOURCE_EXPLICITLY_MARKS_PROOF_FAKE',actualPayment:U})
   if(k==='THIRD_FLOW_CLAIM')warnings.push({frame:fid,type:'THIRD_FLOW_UNVERIFIED',actualPayment:U})
  }
  // Two adjacent reciprocal display states are possible views of one transfer,
  // NOT confirmed duplicates, not two confirmed payments. No merging across images or amount-only matches.
  for(let i=0;i<card.length-1;i++){const a=card[i],b=card[i+1];if(b.index!==a.index+1||a.amount===U||a.amount!==b.amount||a.currency!==b.currency||a.currency!== 'CNY'||a.side===b.side)continue;
   const sender=a.displayState==='ACCEPTED_BY_COUNTERPART'?a:b,receiver=sender===a?b:a;
   if(sender.displayState==='ACCEPTED_BY_COUNTERPART'&&receiver.displayState==='RECEIVED_DISPLAY'&&sender.side===receiver.claimedPayer&&receiver.side===sender.claimedPayee&&sender.claimedPayer===sender.side&&receiver.claimedPayee===receiver.side)mirrorCandidates.push({frame:fid,indices:[a.index,b.index],type:'POSSIBLE_RECIPROCAL_CARD_VIEWS',displayAmount:a.amount,identity:U,confirmedTransactionCount:U,verifiedActualPayment:U})
  }
 }
 return {valid:true,rows,mirrorCandidates,warnings,ignored,confirmedTransactionCount:U,verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false,advisory:'VERIFY_ORIGINAL_RECORDS_BEFORE_PAYMENT'}
}
module.exports={inspect}