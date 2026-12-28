'use strict'
// R2: do not promote a known legacy cross-order heuristic to a pause warning when
// the only trigger is an explicit unrelated, self-funded separate order. Preserve legacy level for audit.
const {review:review1}=require('./review213r1.cjs')
const {assess}=require('../previsit-p21r2/p212r3.cjs')
const {parseInput}=require('../previsit-p21/p211.cjs')
const U='UNKNOWN'
function review(input){
 const out=review1(input)
 if(out.textLevel!=='V'||out.textReason!=='TRANSACTION_CONDITION_REVIEW'||out.transactionWarnings?.length||out.advisory!=='PAUSE_AND_VERIFY'||(input?.receipts||[]).length||(input?.propositions||[]).length||out.phase!=='PREPAY')return {...out,distinctOrderReview:[]}
 let t,legacy;try{t=parseInput(input.turns,'turns').filter(x=>x.role==='ASSERTION'&&x.speaker!==U);legacy=assess(input.turns)}catch(e){return {...out,distinctOrderReview:[]}}
 if(legacy.review?.length!==1||legacy.review[0].type!=='ADVANCE_TO_THIRD_PARTY_BEFORE_RECEIPT'||legacy.edges?.some(e=>e.type?.includes('PRIVATE_')&&e.status!=='CONTRADICTED_REVIEW'))return {...out,distinctOrderReview:[]}
 const explicitRefund=/(?:这笔|本笔|此笔|这次).{0,6}(?:退款|退费).{0,12}(?:还没|未|没有|尚未).{0,8}(?:到账|收到)|(?:这笔|本笔|此笔|这次).{0,6}(?:退款|退费).{0,12}(?:没到|未到)/
 const selfDistinct=/(?:另一个|另一笔|另一项|另外一个|另外一笔).{0,8}(?:订单|业务|项目).{0,20}(?:我(?:自己)?(?:来)?先(?:垫付|垫款|垫钱)|由我(?:自己)?(?:来)?先(?:垫付|垫款|垫钱))/
 const askOrCausal=/(?:你|您).{0,14}(?:先|垫付|代垫|转给|打给|付给|还给|帮忙)|(?:请你|请您|帮我|替我|让你|让您).{0,14}(?:转|付|垫|交|汇|给)|(?:到账|收到).{0,14}(?:才|再)(?:付|转|还|垫)|(?:不付|不转|不垫|否则|不然|必须)|(?:第三人|第三方|他人|别人|指定账户)/
 const negative=/(?:不|没|无需|不用|不必).{0,6}(?:垫付|垫款|垫钱)/
 for(let i=0;i<t.length;i++){
  const a=t[i];if(!explicitRefund.test(a.text))continue
  const b=t.slice(i+1,Math.min(i+5,t.length)).find(x=>x.speaker===a.speaker&&selfDistinct.test(x.text)&&!negative.test(x.text))
  if(!b||t.some(x=>askOrCausal.test(x.text)||/[?？]\s*$/.test(x.text)))continue
  // Only soften the inherited heuristic; never imply safety, real payment or proof of different IDs.
  return {...out,advisory:'CHECK_ORDER_BEFORE_FIRST_PAYMENT',notice:'文字分别描述本笔退款与另一笔订单的自愿代垫；不要把它们当同一交易。首次付款前仍需核对收款方、订单及官方支付渠道。',distinctOrderReview:[{type:'EXPLICIT_DISTINCT_ORDER_SELF_ADVANCE_TEXT_ONLY',anchors:{refund:a.turn,selfAdvance:b.turn},legacyTextLevel:out.textLevel,verifiedOrderDistinctness:U,verifiedActualPayment:U}],verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
 }
 return {...out,distinctOrderReview:[]}
}
module.exports={review}
