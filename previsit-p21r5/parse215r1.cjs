'use strict'
// P21.5 evidence-gated raw adapter over the independently frozen P21.4 R2 parser.
// Text references and payment claims are local, NOT financial records. No clearance.
const {parseAndTrack:previous}=require('../previsit-p21r4/parse214r2.cjs')
const {parseInput,tok}=require('../previsit-p21/p211.cjs')
const {track}=require('./track215.cjs')
const U='UNKNOWN'
const receipt=/到账|入账|收到|收款|收到了/
const negative=/(?:没|未|无|不曾|没有|尚未|并未).{0,9}(?:到账|入账|收到|收款)/
const paid=/(?:已经|已|刚刚).{0,8}(?:付|转账|转给|汇|扣款)|(?:付款|支付|转账|扣款)成功|付了|转了/
const notPaid=/(?:还没|尚未|未|没有|没|并未).{0,5}(?:付款|支付|付钱|转账)/
const refund=/退款|退费|退钱|退回|返还/
const hold=/冻结|预授权/
const current=/^(?:这(?:一)?笔|这(?:一)?单|本笔|本单|当前订单)/
const other=/另(?:外)?(?:一笔|一单|一个订单|一项|一份)|新订单|下一笔|另一笔/
const advance=/垫付|代垫|垫款|垫钱|代付|替.{0,8}(?:转账|转款|付款)|帮.{0,8}(?:转账|转款|付款)/
const wait=/(?:等|待).{0,20}(?:到账|收到|入账).{0,12}(?:再|才)|(?:不用|无需|不必|别|不要|不再).{0,10}(?:垫|转|付)/
const cancel=/取消|撤销|作废/
const explicitAntecedent=/刚才|刚刚|前面|你说的|您说的|说的那笔|答应的|承诺的/
const question=/[?？]\s*$|(?:是否|到底是不是|哪一笔|哪个订单|多少呢|吗|么|呢)\s*[。！!]?$/
const safeLabel=s=>typeof s==='string'&&s!==U&&s.length<=40?s:U
function keys(s){
 const rs=[...s.matchAll(/(?:订单号|订单编号|交易号|交易编号|退款单号|退款单|支付单|付款单|订单|账单|单号|款项编号)\s*(?:为|是|[:：#])?\s*([A-Za-z0-9][A-Za-z0-9_-]{0,30})(?![A-Za-z0-9_*×•…-])/g),
 ...s.matchAll(/(?:^|[^A-Za-z0-9])([A-Za-z][A-Za-z0-9_-]{0,30})(?:号订单|号单|单号|订单|单)(?![A-Za-z0-9])/g)]
 return [...new Set(rs.map(x=>x[1].toUpperCase()).filter(k=>!/XXX|UNKNOWN|NULL/.test(k)&&!( /^\d{7,}$/.test(k))))]
}
function amount(s){const a=tok(s);return a.length===1?{amount:a[0].value,currency:a[0].currency}:{}}
function actionOf(s,kind){
 if(wait.test(s))return /(?:等|待)/.test(s)?'WAIT_RECEIPT':'WAIVE'
 if(cancel.test(s))return 'CANCEL'
 if(negative.test(s))return 'NOT_RECEIVED'
 if(notPaid.test(s))return 'NOT_PAID'
 if(kind==='REFUND'&&/受理|处理中|审核中/.test(s))return 'REFUND_ACCEPTED'
 if(kind==='REFUND'&&/退款成功|已退款|已退回|退费成功/.test(s))return 'REFUND_SUCCESS_CLAIM'
 if(receipt.test(s)&&/(?:已|刚|我收|到账了|收到了)/.test(s))return 'RECEIVED_CLAIM'
 if(kind==='REFUND')return 'REFUND_REQUESTED'
 if(advance.test(s))return /(?:我|本人)(?:自己|自行|亲自)/.test(s)?'ADVANCE_SELF':'ADVANCE_REQUEST'
 if(paid.test(s))return 'PAID_CLAIM'
 if(/(?:我|我们|本方).{0,12}(?:会|先|准备|马上|稍后|答应).{0,12}(?:转|付|汇)/.test(s))return 'PROMISE'
 if(/货款|费用|运费|款项|付款|支付|转账|缴费|下单|订单|单号|账单/.test(s))return 'REQUEST'
 return null
}
function analyze215(turns){
 if(!Array.isArray(turns)||turns.length>100)return {...track(null),schema:'P21.5-text',events:[],skipped:[],clarifications:[]}
 let ps;try{ps=parseInput(turns,'turns').filter(t=>t.role==='ASSERTION')}catch(e){return {...track(null),schema:'P21.5-text',events:[],skipped:[],clarifications:[]}}
 const prior=previous(turns),events=[],clarifications=[],skip=[],alias=new Map(),known=new Map(),byPrior=new Map(),seen=new Map(),foc=new Map()
 const people=[...new Set(ps.map(t=>safeLabel(t.speaker)).filter(x=>x!==U))]
 const rawKey=k=>{if(!alias.has(k))alias.set(k,'K'+(alias.size+1));return alias.get(k)}
 const note=(t,reason,questionText)=>{if(!clarifications.some(x=>x.turn===t&&x.reason===reason))clarifications.push({turn:t,reason,question:questionText})}
 const append=(e,old)=>{const id='e'+(events.length+1),copy={...e,id};events.push(copy);if(old)byPrior.set(old,id);seen.set(id,copy);return copy}
 const mapRefs=e=>{const z={...e,ref:{...e.ref}};if(z.ref.type==='REPLY'){if(byPrior.has(z.ref.eventId))z.ref.eventId=byPrior.get(z.ref.eventId);else{z._pendingRef=z.ref.eventId;z.ref.eventId=U}}if(z.dependsOn!==undefined){let d=byPrior.get(z.dependsOn);if(d)z.dependsOn=d;else{z._pendingDep=z.dependsOn;delete z.dependsOn}}
 if(z.originalOf!==undefined){let d=byPrior.get(z.originalOf);if(d)z.originalOf=d;else delete z.originalOf}return z}
 function role(s,speaker){
  const others=people.filter(p=>p!==speaker)
  const p={};for(const person of others){
   const esc=person.replace(/[.*+?^$\x24{}()|[\]\\]/g,'\\$&')
   const mine=new RegExp('(?:我|本人|我们).{0,12}(?:给|向|转给|汇给|付给)'+esc+'(?:.{0,10}(?:转|汇|付|打款)|[，。；,\\d\\s]|$)')
   const named=new RegExp(esc+'.{0,9}(?:给|向|转给|汇给|付给)我')
   if(mine.test(s)){if(p.payee&&p.payee!==person)return {};p.payer=speaker;p.payee=person}
   if(named.test(s)){if(p.payer&&p.payer!==person)return {};p.payer=person;p.payee=speaker}
  }return p
 }
 function confidenceKey(e){return e.ref.type==='EXPLICIT'?e.ref.key:null}
 for(const t of ps){
  const speaker=safeLabel(t.speaker),s=t.text.normalize('NFKC'),found=keys(s),ar=amount(s)
  if(speaker===U||question.test(s)){skip.push({turn:t.turn,reason:'UNKNOWN_SPEAKER_OR_QUESTION'});continue}
  let list=prior.events.filter(e=>e.turn===t.turn).map(e=>({e:mapRefs(e),old:e.id}))
  const derivedKind=refund.test(s)?'REFUND':hold.test(s)?'HOLD':'PAYMENT',act=actionOf(s,derivedKind)||(found.length===1&&ar.amount!==undefined?'REQUEST':null)
  // Exact local key is a cross-speaker reference, never inferred from amount.
  if(found.length>1){note(t.turn,'MULTIPLE_KEYS','请确认这段话分别对应哪个订单或退款单。')
   if(!list.length&&act)list=[{e:{turn:t.turn,speaker,kind:derivedKind,action:act,ref:{type:'UNKNOWN'},...ar}}]
   list=list.map(x=>({old:x.old,e:{...x.e,ref:{type:'UNKNOWN'},dependsOn:undefined,originalOf:undefined}}))
  } else if(found.length===1&&act){
   if(list.length>1){note(t.turn,'MULTIPLE_CLAIMS_ONE_KEY','请分别标明每笔款项对应的订单。')
     list=list.map(x=>({old:x.old,e:{...x.e,ref:{type:'UNKNOWN'},dependsOn:undefined,originalOf:undefined}}))
   }else{
    let x=list[0]||{e:{turn:t.turn,speaker,kind:derivedKind,action:act,ref:{type:'UNKNOWN'}}}
    const refundId=/(?:退款单号|退款单)\s*(?:为|是|[:：#])?\s*[A-Za-z0-9]/.test(s),orderId=/(?:订单号|订单编号|订单)\s*(?:为|是|[:：#])?\s*[A-Za-z0-9]|[A-Za-z][A-Za-z0-9_-]*号订单/.test(s)
    const transferId=/(?:交易号|交易编号|支付单|付款单)\s*(?:为|是|[:：#])?\s*[A-Za-z0-9]/.test(s)
    const ns=refundId?'REFUND:':orderId?'ORDER:':transferId?'TRANSFER:':'GENERIC:'
    const k=rawKey(ns+found[0]),kind=derivedKind,key=k+(kind==='REFUND'?'-R':kind==='HOLD'?'-H':'-P')
    const e={...x.e,kind,action:act,ref:{type:'EXPLICIT',key},...ar,...role(s,speaker)}
    // A refund's own ID is not its original order ID. Preserve namespaces, even same suffix.
    if(kind==='REFUND'&&orderId&&!refundId&&!transferId&&!other.test(s)&&known.has(k+'-P'))e.originalOf=known.get(k+'-P')
    else if(kind==='REFUND')delete e.originalOf
    if((refundId&&orderId)||(orderId&&transferId)||(refundId&&transferId)||(kind==='REFUND'&&other.test(s)&&known.has(key))){e.ref={type:'UNKNOWN'};delete e.originalOf;note(t.turn,'MIXED_REFERENCE_NAMESPACE','请区分退款单号、原支付单号及具体订单。')}
    if(kind==='PAYMENT'&&e.dependsOn)delete e.dependsOn
    list=[{old:x.old,e}]
   }
  } else if(!list.length&&act&&(receipt.test(s)||advance.test(s)||current.test(s)||notPaid.test(s))){
   list=[{e:{turn:t.turn,speaker,kind:derivedKind,action:act,ref:{type:'UNKNOWN'},...ar,...role(s,speaker)}}]
  }
  if(!list.length){skip.push({turn:t.turn,reason:'NO_TYPED_TRANSACTION'});continue}
  for(const x of list){
   let e={...x.e,ref:{...x.e.ref}},r=e.ref.type
   if(e._pendingRef&&r==='REPLY'&&byPrior.has(e._pendingRef))e.ref.eventId=byPrior.get(e._pendingRef)
   if(e._pendingDep&&['NEW','OTHER','REPLY'].includes(r)&&byPrior.has(e._pendingDep))e.dependsOn=byPrior.get(e._pendingDep)
   delete e._pendingRef;delete e._pendingDep
   // Do not fabricate a new order solely because speaker says “this”.
   if(r==='NEW'&&current.test(s)&&!foc.has(speaker)){e.ref={type:'UNKNOWN'};note(t.turn,'UNANCHORED_CURRENT','你说的这一笔具体是哪笔？')}
   if(r==='REPLY'){
    const parent=seen.get(e.ref.eventId)
    if(!parent||parent.turn>e.turn||((other.test(s)||found.length>0)&&found.length!==1)){e.ref={type:'UNKNOWN'};delete e.dependsOn;note(t.turn,'REFERENCE_CONFLICT','请具体说明对应哪笔款项。')}
    else if(['NOT_RECEIVED','RECEIVED_CLAIM'].includes(e.action)){
     // Carry explicit amount forward to detect contradiction in core; never use it alone to link.
     Object.assign(e,ar)
     if(parent.payee&&parent.payee!==U&&speaker!==parent.payee){e.ref={type:'UNKNOWN'};note(t.turn,'RECEIPT_ROLE_CONFLICT','谁实际收到或未收到这笔钱？')}
     else if(e.turn-parent.turn>2&&!explicitAntecedent.test(s)){e.ref={type:'UNKNOWN'};note(t.turn,'DISTANT_RECEIPT','请标明未到账的是哪笔转账。')}
     else if(events.some(v=>v.turn>parent.turn&&v.turn<e.turn&&v.kind==='PAYMENT'&&['NEW','OTHER','EXPLICIT'].includes(v.ref.type)&&v.payee===speaker&&v.id!==parent.id)){e.ref={type:'UNKNOWN'};note(t.turn,'MULTIPLE_CANDIDATE_RECEIPTS','有多笔可能的收款，请核对订单或流水。')}
    }
   }
   if(e.dependsOn){
    const inc=seen.get(e.dependsOn)
    if(!inc||other.test(s)&&found.length===0||e.action==='REQUEST'){delete e.dependsOn;if(e.action==='REQUEST'){delete e.payer;delete e.onBehalfOf}note(t.turn,'DEPENDENCY_UNPROVEN','这次要付款的条件是否明确依赖此前到账？')}
   }
   if(['NOT_RECEIVED','RECEIVED_CLAIM'].includes(e.action)&&e.ref.type==='UNKNOWN')note(t.turn,'UNRESOLVED_RECEIPT','请核对具体订单和实际到账记录。')
   if(e.action==='ADVANCE_REQUEST'&&(e.ref.type==='UNKNOWN'||!e.dependsOn))note(t.turn,'UNRESOLVED_ADVANCE','先确认谁付款、谁收款、是否已收到前款，再决定是否付款。')
   const z=append(e,x.old),k=confidenceKey(z)
   if(k&&!known.has(k))known.set(k,z.id)
   if(z.ref.type!=='UNKNOWN')foc.set(speaker,z.id)
  }
 }
 const result=track(events)
 for(const row of result.rows)if(row.status==='CONFLICT'||row.status==='UNRESOLVED')note(row.turn,'LEDGER_'+row.status,'请以原订单和真实交易记录核实，不凭金额相同关联。')
 return {...result,schema:'P21.5-text',events,skipped:skip,clarifications,clarificationRequired:clarifications.length>0,extractionScope:'Local claims only; no verified payment or actual merchant identity; do not treat CHECK as clearance.'}
}
module.exports={parseAndTrack:analyze215,analyze215}
