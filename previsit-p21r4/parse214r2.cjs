'use strict'
// Narrow, inspectable extraction adapter. Does not claim unconstrained OCR, natural language or real bank verification.
const {parseInput,tok}=require('../previsit-p21/p211.cjs')
const {track}=require('./track214r1.cjs')
const U='UNKNOWN', refWord=/(上一笔|上笔|前一笔|上一单|前一单|上一个订单|上一项|前一次|上一次|这一笔|这笔|本笔|这单|这一单|本单|当前订单|另一个订单|另外一个订单|另一笔|另外一笔|另一单|另一个|新订单|下一笔|下一单|第[一二三四五六七八九十0-9]+(?:笔|单|个订单))/
const older=/^(?:上一笔|上笔|前一笔|上一单|前一单|上一个订单|上一项|前一次|上一次)/
const current=/^(?:这一笔|这笔|本笔|这单|这一单|本单|当前订单)/
const otherRef=/^(?:另一个|另外一个|另一笔|另外一笔|另一单|新订单|下一笔|下一单)/
const ordinal=/^第([一二三四五六七八九十0-9]+)(?:笔|单|个订单)/
const promise=/(?:我|我们|这边).{0,18}(?:给你|向你|转给你|打给你).{0,15}(?:转|付|打|汇|款|钱)|(?:我|我们|这边).{0,20}(?:转|打|汇).{0,9}(?:给你|到你|向你)/
const third=/(?:转|付|汇|打款|支付)(?:给|到|向|至)?(?:第三人|第三方|他人|别人|另一个人|指定账户|指定收款方|丙|丁|戊|他|她)(?:[，。；、,.;\s]|$|那里|账户|钱|款)/
const noReceipt=/(?:还没|尚未|没有|未|没|还未|未能).{0,12}(?:到账|收到|入账)|(?:款|钱|资金).{0,10}(?:还没|未|没有|没).{0,6}(?:到账|收到|到)/
const got=/(?:已经|刚刚|刚|确实|确认|现在).{0,8}(?:到账|收到|入账)|(?:款|钱|资金).{0,6}(?:到账了|收到了|已到账)|(?:我|这边)收到了/
const wait=/(?:等|待).{0,18}(?:到账|收到|入账).{0,12}(?:再|才)(?:转|付|汇|帮|办理|垫)?/
const waive=/(?:不用|无需|不必|不要|不需要|不要求|别).{0,15}(?:垫|转|付)/
const ask=/(?:你|您|请你|请您|帮我|替我|帮忙).{0,18}(?:垫付|代垫|垫钱|垫款)|(?:先|提前|现在|马上).{0,12}(?:帮忙垫|替我垫|帮我垫|代垫|垫付)/
const self=/(?:我|本人)(?:自己|自行)?(?:来)?(?:先|提前)?(?:垫付|垫款|垫钱|代付)|我(?:自己|自行)?(?:先|来)(?:替|帮|代).{0,6}(?:付|垫)/
const directAsk=/(?:你|您)(?:先|现在|马上|提前|得|要|来)?(?:帮|替|代)我.{0,8}(?:垫付|垫钱|垫款|代付)/
const transferYou=/(?:我|我们|这边).{0,16}(?:给你转|转给你|给你汇|汇给你|给你打款|打给你|给你付|付给你)/
const paid=/(?:已经付款|已付款|已经支付|已支付|已付|付了|付款了|支付成功|已扣款|转了|已转|扣了|付款成功|已经转|已经给你转|已经汇|已汇)/
const notPaid=/(?:还没|尚未|未|没有|没).{0,5}(?:付款|支付|付钱|转账)/
// A declared recipient at the end of an explicit transfer instruction can be a named
// third party. Do not infer a real name, merchant identity or settlement beneficiary.
function thirdMention(s,speaker,partner){
 if(third.test(s))return true
 const m=[...s.matchAll(/(?:转|汇|付|支付|打款)(?:给|到|向|至)([\p{Script=Han}]{2,8})(?=[，。；、,.!?！？;\s]|$)/gu)]
 if(m.length!==1)return false
 const name=m[0][1]
 return ![speaker,partner,'你','您','我','我们','你们','自己','本人','他自己','她自己','给你','给我','账户','账号','银行卡','支付宝','微信'].includes(name)&&!/(?:自己|本人|账户|账号|银行卡|二维码|支付宝|微信|钱|款)$/.test(name)
}
function parseAndTrack(turns){
 if(!Array.isArray(turns)||turns.length>100)return {schema:'P21.4-text',events:[],skipped:[],...track(null)}
 let ps;try{ps=parseInput(turns,'turns').filter(x=>x.role==='ASSERTION')}catch(e){return {schema:'P21.4-text',events:[],skipped:[],...track(null)}}
 const events=[],skipped=[],pending=[],speakers=[...new Set(ps.map(t=>t.speaker).filter(s=>s!==U))],foc=new Map(),seq=()=> 'e'+(events.length+1)
 const pairFor=(t,predicate)=>{const a=pending.filter(p=>t.turn-p.turn>=0&&t.turn-p.turn<=5&&predicate(p));return a.length===1?a[0]:null}
 function emit(t,kind,action,ref,extra={}){
  const e={id:seq(),turn:t.turn,speaker:t.speaker,kind,action,ref,...extra};events.push(e)
  const hist=foc.get(t.speaker)||[]
  // Track extraction-time kind focus only; core ledger resolves actual object identity independently.
  if(ref.type==='NEW'||ref.type==='OTHER'||ref.type==='EXPLICIT'||ref.type==='REPLY')foc.set(t.speaker,[kind,...hist].slice(0,20))
  else if(ref.type==='PREVIOUS'&&!hist.length)foc.set(t.speaker,[kind])
  return e.id
 }
 function amountFields(s){const a=tok(s);if(a.length!==1)return {};return {amount:a[0].value,currency:a[0].currency}}
 for(const t of ps){
  const s=t.text.normalize('NFKC'),speaker=t.speaker,partner=speakers.length===2?speakers.find(x=>x!==speaker):U
  if(speaker===U||/[?？]\s*$/.test(s)){skipped.push({turn:t.turn,reason:'UNKNOWN_SPEAKER_OR_QUESTION'});continue}
  if(partner&&partner!==U&&promise.test(s)&&thirdMention(s,speaker,partner)&&!waive.test(s)&&!wait.test(s)){
   // Promise and requested transfer are distinct local objects, not a single same-money order.
   const parts=s.split(/[,，;；。]/),p1=parts.find(x=>promise.test(x))||'',p2=parts.find(x=>thirdMention(x,speaker,partner))||''
   const inc=emit(t,'PAYMENT','PROMISE',{type:'NEW'},{...amountFields(p1),payer:speaker,payee:partner})
   const out=emit(t,'PAYMENT',(directAsk.test(s)||ask.test(s)&&!self.test(s))?'ADVANCE_REQUEST':'REQUEST',{type:'OTHER'},{...amountFields(p2),payer:partner,payee:'MENTIONED_THIRD_PARTY',onBehalfOf:speaker,dependsOn:inc})
   pending.push({turn:t.turn,requester:speaker,recipient:partner,inc,out});continue
  }
  // Split-speaker promise or claimed payment, immediately followed by an explicit advance request.
  // A single local candidate is required; separate order/refund language must not be bridged.
  if(partner&&partner!==U&&transferYou.test(s)&&!refWord.test(s)&&!thirdMention(s,speaker,partner)&&!waive.test(s)&&!wait.test(s)&&!notPaid.test(s)&&!noReceipt.test(s)&&(tok(s).length===1||/钱|款/.test(s))){
   const inc=emit(t,'PAYMENT',paid.test(s)?'PAID_CLAIM':'PROMISE',{type:'NEW'},{...amountFields(s),payer:speaker,payee:partner})
   pending.push({turn:t.turn,requester:speaker,recipient:partner,inc,out:null});continue
  }
  if(!refWord.test(s)&&!(/退款|退费|退钱/.test(s))&&directAsk.test(s)&&thirdMention(s,speaker,partner)&&!waive.test(s)&&!wait.test(s)){
   const p=pairFor(t,x=>x.requester===speaker&&x.recipient===partner)
   if(p&&!p.out){p.out=emit(t,'PAYMENT','ADVANCE_REQUEST',{type:'OTHER'},{...amountFields(s),payer:p.recipient,payee:'MENTIONED_THIRD_PARTY',onBehalfOf:speaker,dependsOn:p.inc});continue}
  }
  const chunks=s.split(/(?<!\d)[,，]|[,，](?!\d)|[;；。！!]/).filter(x=>x.trim()).flatMap(x=>x.split(/(?=上一笔|上笔|前一笔|上一单|这一笔|这笔|本笔|另一个订单|另一笔|另一单|下一笔|新订单)/).filter(y=>y.trim()))
  for(let j=0;j<chunks.length;j++){
   let q=chunks[j].trim();if(!q||/[?？]\s*$/.test(q))continue
   const mw=q.match(refWord),word=mw?.[1]||'',explicit=!!word
   // Context-bound reply only when no separate order/refund is named.
   if((!explicit||current.test(word)&&/^(?:这一笔|这笔|本笔)(?:钱|款)/.test(q))&&!/退款|退费|退钱/.test(q)&&(noReceipt.test(q)||got.test(q))){
    const p=pairFor(t,x=>x.recipient===speaker)
    if(p){emit(t,'PAYMENT',noReceipt.test(q)?'NOT_RECEIVED':'RECEIVED_CLAIM',{type:'REPLY',eventId:p.inc});continue}
   }
   if(!explicit&&(wait.test(q)||waive.test(q)||(directAsk.test(q)||ask.test(q)&&!self.test(q)))){
    const p=pairFor(t,x=>x.requester===speaker&&!!x.out)
    if(p){emit(t,'PAYMENT',wait.test(q)?'WAIT_RECEIPT':waive.test(q)?'WAIVE':'ADVANCE_REQUEST',{type:'REPLY',eventId:p.out},{dependsOn:p.inc});continue}
   }
   let kind=/退款|退费|退钱|退回|返还/.test(q)?'REFUND':/冻结|预授权/.test(q)?'HOLD':/付款|缴费|转账|转给|付了|已付|扣款|支付|垫付|垫款|代缴|代付|交钱|汇款/.test(q)?'PAYMENT':U
   const hist=foc.get(speaker)||[]
   if(kind===U&&current.test(word)&&hist.length)kind=hist[0]
   if(kind===U&&older.test(word)&&hist.length>1)kind=hist[1]
   if(kind===U&&(otherRef.test(word)||ordinal.test(word))&&/订单|单|笔/.test(word))kind='PAYMENT'
   if(kind===U&&(noReceipt.test(q)||got.test(q))&&(tok(q).length===1||/款|钱/.test(q)))kind='PAYMENT'
   if(kind===U){skipped.push({turn:t.turn,reason:'NO_TYPED_TRANSACTION'});continue}
   let action=null
   if(wait.test(q))action='WAIT_RECEIPT';else if(waive.test(q))action='WAIVE'
   else if(/取消|撤销/.test(q)&&!/退款申请已取消/.test(q))action='CANCEL'
   else if(noReceipt.test(q))action='NOT_RECEIVED'
   else if(notPaid.test(q))action='NOT_PAID'
   else if(kind==='REFUND'&&/受理|处理中|审核中|申请成功/.test(q))action='REFUND_ACCEPTED'
   else if(kind==='REFUND'&&/退款成功|已退款|退费成功|显示.{0,6}退回/.test(q))action='REFUND_SUCCESS_CLAIM'
   else if(got.test(q))action='RECEIVED_CLAIM'
   else if(kind==='REFUND'&&/申请|要求|请求|要退|退款/.test(q))action='REFUND_REQUESTED'
   else if(directAsk.test(q))action='ADVANCE_REQUEST'
   else if(self.test(q))action='ADVANCE_SELF'
   else if(ask.test(q))action='ADVANCE_REQUEST'
   else if(paid.test(q))action='PAID_CLAIM'
   else if(promise.test(q)||/(?:会|准备|答应).{0,10}(?:付|转|支付)/.test(q))action='PROMISE'
   else if(/订单|付款|付|转|缴费|交钱|支付|冻结|预授权/.test(q)||ordinal.test(word)&&/货款|费用|运费/.test(q))action='REQUEST'
   if(!action){skipped.push({turn:t.turn,reason:'NO_TYPED_ACTION'});continue}
   let ref={type:'UNKNOWN'};if(older.test(word))ref={type:'PREVIOUS'};else if(current.test(word))ref={type:hist.length?'CURRENT':'NEW'}
   else if(otherRef.test(word))ref={type:'OTHER'};else if(ordinal.test(word))ref={type:'EXPLICIT',key:'S'+speakers.indexOf(speaker)+'-ORD'+word.match(ordinal)[1].split('').map(c=>c.codePointAt(0).toString(16)).join('-')}
   // Explicit service/transaction introduction, not automatic association from repeated amount.
   else if(/一笔|一单|一个订单|首次|新订单/.test(q))ref={type:'NEW'}
   const role={}
   if(action==='ADVANCE_SELF'){role.payer=speaker}
   else if(action==='ADVANCE_REQUEST'&&partner&&partner!==U)role.payer=partner
   if(/(?:我|本人)(?:给|向)你(?:转|付|支付)|我(?:转|付)给你/.test(q)&&partner&&partner!==U){role.payer=speaker;role.payee=partner}
   if(/你(?:给|向)我(?:转|付|支付)|你(?:转|付)给我/.test(q)&&partner&&partner!==U){role.payer=partner;role.payee=speaker}
   if(action==='NOT_RECEIVED'&&/我.{0,8}(?:没|未).{0,5}(?:收到|到账)/.test(q))role.payee=speaker
   if(action==='RECEIVED_CLAIM'&&/我.{0,8}(?:收到|到账)/.test(q))role.payee=speaker
   if(/(?:替|代|帮)(?:他人|别人|第三人|第三方).{0,8}(?:付|缴费|垫付)/.test(q))role.onBehalfOf='MENTIONED_THIRD_PARTY'
   emit(t,kind,action,ref,{...amountFields(q),...role})
  }
 }
 return {...track(events),schema:'P21.4-text',events,skipped,extractionScope:'Typed local claims only; unsupported text and ambiguous references not reconstructed; not a general fraud verdict or verified payment.'}
}
module.exports={parseAndTrack}
