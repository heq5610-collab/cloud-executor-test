'use strict'
// P21.3 transaction linkage. Separate proposition, displayed evidence, matching, actual verification.
// Never match on amount, name or time alone. Does not call payment providers. No P21 model-level fallback.
const U='UNKNOWN', kinds=new Set(['PAYMENT','REFUND','HOLD']), orderTypes=new Set(['PROVIDER','MERCHANT','BANK','REFUND'])
const modeSet=new Set(['TEXT_CLAIM','VISUAL_PUBLIC','VISUAL_AUTHORIZED','TUTORIAL','OCR_UNVERIFIED','DOCUMENT_REPORTED'])
const unknown=x=>typeof x!=='string'||!x.trim()||/^(?:UNKNOWN|未知|未见|未提供|未核实|N\/A|NA|NULL|NONE|[-–—])$/i.test(x.trim())||/[*＊×•●…]|x{3,}|打码|隐藏|遮挡|模糊/i.test(x)
const val=x=>unknown(x)?U:x.trim()
const enumVal=(x,allowed)=>allowed.has(val(x))?val(x):U
// Integer minor units only; grouped digits must be valid. No floating-point arithmetic or amount inference.
function parseAmount(v){
 if(typeof v!=='string'||v.length>50)return {magnitude:U,signed:U,minor:U,sign:U}
 const s=v.normalize('NFKC').trim(),m=s.match(/^([+-])?((?:\d{1,3}(?:,\d{3})+|\d+))(?:\.(\d{1,2}))?$/)
 if(!m)return {magnitude:U,signed:U,minor:U,sign:U}
 const n=m[2].replace(/,/g,'').replace(/^0+(?=\d)/,''),f=(m[3]||'').padEnd(2,'0'),minor=(n+f).replace(/^0+(?=\d)/,'');if(n.length>16)return {magnitude:U,signed:U,minor:U,sign:U}
 return {magnitude:n+'.'+f,signed:(m[1]||'')+n+'.'+f,minor,sign:m[1]==='-'?'NEGATIVE_DISPLAY':m[1]==='+'?'POSITIVE_DISPLAY':'UNSIGNED_DISPLAY'}
}
function key(o,kind){
 if(!o||o.full!==true)return null
 const type=enumVal(o.type,orderTypes),scope=val(o.scope),value=val(o.value)
 if(type===U||scope===U||value===U||value.length>128||scope.length>128)return null
 // No case folding; no deleting separators; do not equate merchant and provider namespace.
 if(!/^[A-Za-z0-9][A-Za-z0-9_.:/-]{1,127}$/.test(value)||!/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/.test(scope))return null
 // REFUND record must carry its own refund or bank transaction reference, never just original purchase.
 if(kind==='REFUND'&&type!=='REFUND'&&type!=='BANK')return null
 return JSON.stringify([type,scope,value])
}
function prep(o,i){
 o=o&&typeof o==='object'?o:{}
 const kind=enumVal(o.kind,kinds),amount=parseAmount(o.amount)
 // row labels are only caller-supplied local labels; omit non-local identifiers; output positional indexes too.
 const id=typeof o.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,24}$/.test(o.id)?o.id:U
 return {i,id,kind,amount,currency:val(o.currency),channel:val(o.channel),payer:val(o.payer),payee:val(o.payee),merchant:val(o.merchant),settlement:val(o.settlement),sourceMode:enumVal(o.sourceMode,modeSet),orderKey:key(o.order,kind),originalKey:key(o.originalOrder,'PAYMENT'),hasOriginal:!!o.originalOrder,splitDeclared:!unknown(o.splitGroup)}
}
function fieldDiff(p,r){
 const missing=[],conflicts=[]
 for(const k of ['kind','currency','channel']){if(p[k]===U||r[k]===U)missing.push(k);else if(p[k]!==r[k])conflicts.push(k)}
 if(p.amount.minor===U||r.amount.minor===U)missing.push('amount')
 else if(p.amount.minor!==r.amount.minor)conflicts.push('amount')
 for(const k of ['payer','payee','merchant','settlement'])if(p[k]!==U&&r[k]!==U&&p[k]!==r[k])conflicts.push(k)
 if(p.kind==='REFUND'&&p.originalKey&&r.originalKey&&p.originalKey!==r.originalKey)conflicts.push('originalOrder')
 return {missing,conflicts}
}
const amountView=a=>({magnitude:a.magnitude,signed:a.signed,sign:a.sign,bankDirection:U})
function publicFields(x){return {kind:x.kind,amount:amountView(x.amount),currency:x.currency,channel:x.channel,sourceMode:x.sourceMode,orderUsable:!!x.orderKey,originalOrderUsable:!!x.originalKey,splitDeclared:x.splitDeclared,rolePresence:{payer:x.payer!==U,payee:x.payee!==U,merchant:x.merchant!==U,settlement:x.settlement!==U}}}
function link(propositions,receipts){
 if(!Array.isArray(propositions)||!Array.isArray(receipts)||propositions.length>200||receipts.length>200)return {schema:'P21.3',status:'INPUT_LIMIT_OR_INVALID',rows:[],verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false}
 const ps=propositions.map(prep),rs=receipts.map(prep),rows=[]
 const rmap=new Map(),pmap=new Map()
 for(const r of rs)if(r.orderKey){if(!rmap.has(r.orderKey))rmap.set(r.orderKey,[]);rmap.get(r.orderKey).push(r)}
 for(const p of ps)if(p.orderKey){if(!pmap.has(p.orderKey))pmap.set(p.orderKey,[]);pmap.get(p.orderKey).push(p)}
 for(const p of ps){
  const matches=p.orderKey?(rmap.get(p.orderKey)||[]):[]
  const out={propositionId:p.id,propositionIndex:p.i,status:'INSUFFICIENT',reason:'NO_USABLE_SCOPED_ORDER',receiptIds:[],receiptIndexes:[],conflicts:[],missing:[],proposition:publicFields(p),receipts:[],associationOnly:true,verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,verifiedContractParty:U,finalFundsRecipient:U,clearance:false}
  if(!p.orderKey){out.reason=p.kind==='REFUND'&&p.hasOriginal?'ORIGINAL_ORDER_NOT_OWN_REFUND_ID':'PROPOSITION_KEY_MISSING_OR_MASKED'}
  else if(matches.length>1){out.status='AMBIGUOUS';out.reason='MULTIPLE_RECEIPTS_SAME_SCOPED_KEY'}
  else if(matches.length===1){
   const r=matches[0],diff=fieldDiff(p,r);out.missing=diff.missing;out.conflicts=diff.conflicts
   if(diff.conflicts.length){out.status='CONFLICT';out.reason='EXPLICIT_FIELD_MISMATCH'}
   else if(diff.missing.length){out.status='INSUFFICIENT';out.reason='CRITICAL_FIELDS_MISSING'}
   else if((pmap.get(p.orderKey)||[]).length>1){out.status='AMBIGUOUS';out.reason='MULTIPLE_PROPOSITIONS_SAME_SCOPED_KEY'}
   else {out.status='LINK_SUPPORTED';out.reason='FULL_SCOPED_KEY_AND_COMPATIBLE_EXPLICIT_FIELDS'}
   out.roleComparison=Object.fromEntries(['payer','payee','merchant','settlement'].map(k=>[k,p[k]===U||r[k]===U?'UNKNOWN_OR_ONE_SIDE_ONLY':p[k]===r[k]?'TEXT_MATCH':'TEXT_CONFLICT']))
  }else if(rs.some(r=>!r.orderKey)){out.status='INSUFFICIENT';out.reason='ONE_OR_MORE_RECEIPT_KEYS_MISSING_OR_MASKED'}
  else if(rs.length){out.status='NO_MATCH';out.reason='NO_COMMON_FULL_SCOPED_KEY'}
  else {out.reason='NO_RECEIPTS'}
  out.receiptIds=matches.map(r=>r.id);out.receiptIndexes=matches.map(r=>r.i);out.receipts=matches.map(publicFields)
  rows.push(out)
 }
 return {schema:'P21.3',status:'ANALYZED',rows,counts:rows.reduce((o,r)=>(o[r.status]=(o[r.status]||0)+1,o),{}),verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false,note:'A link is a documentary field association only, not proof of authenticity, settlement, legality, refund or safety.'}
}
module.exports={link,parseAmount}
