'use strict'
// Local supplemental advance-before-receipt warning; not a fraud classifier or bank verification.
// R3 and the frozen P21.3 evidence gate remain unchanged.
const {review}=require('./review213.cjs')
const {parseInput}=require('../previsit-p21/p211.cjs')
const U='UNKNOWN'
const promise=/(?:我|这边|我们).{0,18}(?:给你|向你|转给你|打给你).{0,15}(?:转|付|打|汇|款|钱)|(?:我|我们).{0,20}(?:转|打|汇).{0,8}(?:给你|到你|向你)/
const third=/(?:转|付|汇|打款|支付)(?:给|到|向|至)?(?:第三人|第三方|他人|别人|另外(?:一)?个(?:人|账户)|另一个(?:人|账户)|指定(?:的)?账户|指定收款方|他|她)(?:[，。；、\s]|$|那里|账户|钱|款)/
const notReceived=/(?:还没|尚未|没有|未|没|还未).{0,12}(?:到账|收到|入账)|(?:款|钱|资金).{0,10}(?:还没|未|没有|没).{0,6}(?:到账|收到|到)/
const advance=/(?:先|提前|现在|马上).{0,12}(?:垫付|代垫|垫钱|垫款|帮忙垫|替我垫|替我转|帮我转|替我付)/
const waiver=/(?:不用|无需|不必|不要|不需要|不要求|别).{0,15}(?:垫|转|付)|(?:等|待).{0,18}(?:到账|收到|入账).{0,12}(?:再|才)(?:转|付|汇|帮|办理)?/
const resolved=/(?:已经|刚刚|确实|确认|现在).{0,8}(?:到账|收到|入账)|(?:款|钱|资金).{0,6}(?:到账了|收到了|已到账)/
const question=t=>/[?？]\s*$/.test(t)
function supplement(turns){
 if(!Array.isArray(turns)||turns.length>120)return []
 let t;try{t=parseInput(turns,'turns').filter(x=>x.role==='ASSERTION'&&x.speaker!==U)}catch(e){return []}
 const alerts=[]
 for(let i=0;i<t.length;i++){
  const a=t[i],s=a.text
  if(question(s)||waiver.test(s)||!promise.test(s)||!third.test(s))continue
  // Require an explicit nonreceipt statement from the other participant and an advance demand from the original requestor.
  for(let j=i+1;j<Math.min(i+5,t.length);j++){
   const b=t[j];if(b.speaker===a.speaker||question(b.text)||!notReceived.test(b.text))continue
   for(let k=j+1;k<Math.min(j+4,t.length);k++){
    const c=t[k];if(c.speaker!==a.speaker||question(c.text)||!advance.test(c.text)||waiver.test(c.text))continue
    if(t.slice(i+1,k).some(x=>x.speaker===a.speaker&&waiver.test(x.text)||x.speaker===b.speaker&&resolved.test(x.text)&&!notReceived.test(x.text)))continue
    if(t.slice(k+1,Math.min(k+4,t.length)).some(x=>x.speaker===a.speaker&&waiver.test(x.text)||x.speaker===b.speaker&&resolved.test(x.text)&&!notReceived.test(x.text)))continue
    alerts.push({type:'EXPLICIT_ADVANCE_BEFORE_EXPECTED_RECEIPT',anchors:{promiseAndThirdParty:a.turn,nonreceipt:b.turn,advanceRequest:c.turn},certainty:'TEXT_PROPOSITION_ONLY',verifiedActualPayment:U,cleared:false})
   }
  }
 }
 return alerts
}
function reviewR1(input){
 const out=review(input),alerts=supplement(input?.turns)
 if(!alerts.length)return {...out,transactionWarnings:[]}
 return {...out,transactionWarnings:alerts,advisory:'PAUSE_AND_VERIFY',notice:'对方要求你先垫付转给第三人，预期入账尚未确认。先暂停付款，从本人独立打开的官方支付账单核对是否到账，不要凭转账截图代垫。',verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
}
module.exports={review:reviewR1,supplement}
