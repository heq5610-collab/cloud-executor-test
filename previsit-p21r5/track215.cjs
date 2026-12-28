'use strict'
// P21.4 typed transaction object ledger. A local object is a discourse referent, not a real order.
// All monetary and receipt states are supplied textual claims, not bank verification.
const {parseAmount}=require('../previsit-p21r3/link213.cjs')
const U='UNKNOWN'
const K=new Set(['PAYMENT','REFUND','HOLD'])
const A=new Set(['REQUEST','PROMISE','NOT_RECEIVED','NOT_PAID','PAID_CLAIM','RECEIVED_CLAIM','ADVANCE_REQUEST','ADVANCE_SELF','WAIT_RECEIPT','WAIVE','REFUND_REQUESTED','REFUND_ACCEPTED','REFUND_SUCCESS_CLAIM','CANCEL'])
const R=new Set(['NEW','OTHER','CURRENT','PREVIOUS','EXPLICIT','REPLY','UNKNOWN'])
const labels=x=>typeof x==='string'&&x.trim()&&x.trim().length<=40&&!/^(UNKNOWN|未知|未见|NULL|N\/A)$/i.test(x.trim())&&!/[＊*×•●…]|打码|遮挡/.test(x)?x.trim():U
const idOk=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(x)
const keyOk=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(x)&&!/xxx/i.test(x)
const invariants=()=>({verifiedActualPayment:U,verifiedActualRefund:U,actualMerchant:U,finalFundsRecipient:U,clearance:false})
const row=(ev,status,reason,objectId=U,more={})=>({eventId:idOk(ev?.id)?ev.id:U,turn:Number.isInteger(ev?.turn)?ev.turn:U,objectId,status,reason,...more,...invariants()})
function invalid(events,reason){return {schema:'P21.4',invalidInput:true,invalidReason:reason,rows:Array.isArray(events)&&events.length<=200?events.map(e=>row(e,'REJECTED',reason)):[],objects:[],warnings:[],advisory:'CHECK_ORDER_BEFORE_FIRST_PAYMENT',...invariants()}}
const stateMap={REQUEST:'REQUESTED',PROMISE:'PROMISED',NOT_RECEIVED:'NOT_RECEIVED_CLAIM',NOT_PAID:'NOT_PAID_CLAIM',PAID_CLAIM:'PAID_CLAIM',RECEIVED_CLAIM:'RECEIVED_CLAIM',ADVANCE_REQUEST:'ADVANCE_REQUESTED',ADVANCE_SELF:'ADVANCE_SELF_CLAIM',WAIT_RECEIPT:'WAIT_FOR_RECEIPT',WAIVE:'WAIVED_CLAIM',REFUND_REQUESTED:'REFUND_REQUESTED',REFUND_ACCEPTED:'REFUND_ACCEPTED_NOT_SETTLED',REFUND_SUCCESS_CLAIM:'REFUND_SUCCESS_DISPLAY_CLAIM',CANCEL:'CANCELED_CLAIM'}
function track(events){
 if(!Array.isArray(events)||events.length>200)return invalid(events,'INPUT_LIMIT_OR_INVALID')
 const seen=new Set();let prev=0
 for(const ev of events){if(!ev||typeof ev!=='object'||!idOk(ev.id)||!Number.isInteger(ev.turn)||ev.turn<=0||ev.turn<prev||seen.has(ev.id))return invalid(events,'INVALID_CHRONOLOGY_OR_DUPLICATE_EVENT');seen.add(ev.id);prev=ev.turn}
 const objects=[],byId=new Map(),byKey=new Map(),bound=new Map(),focus=new Map(),rows=[]
 const newObj=(kind,origin,key)=>({objectId:'T'+(objects.length+1),kind,origin,localKey:key||U,amountMagnitude:U,amountMinor:U,currency:U,payer:U,payee:U,onBehalfOf:U,dependsOn:U,originalOf:U,latestClaim:U,receiptState:U,refundState:U,holdState:U,promiseSpeaker:U,incomingClaimEvent:U,incomingClaimSpeaker:U,incomingClaimType:U,advanceRequester:U,activeAdvance:false,nonreceiptEvent:U,promiseEvent:U,advanceEvent:U,claims:[]})
 const hist=(speaker)=>focus.get(speaker)||[]
 const setFocus=(speaker,id,previousLookup,wasNewHist)=>{if(speaker===U)return;const h=hist(speaker);if(previousLookup&&h.length){if(wasNewHist)focus.set(speaker,[h[0],id,...h.slice(1).filter(x=>x!==id)]);return}focus.set(speaker,[id,...h.filter(x=>x!==id)])}
 for(const ev of events){
  const speaker=labels(ev.speaker),kind=ev.kind,action=ev.action,rt=ev.ref?.type
  if(!K.has(kind)||!A.has(action)||!R.has(rt)){rows.push(row(ev,'REJECTED','UNSUPPORTED_KIND_ACTION_OR_REFERENCE'));continue}
  if(action.startsWith('REFUND_')&&kind!=='REFUND'||action.startsWith('ADVANCE_')&&kind!=='PAYMENT'){rows.push(row(ev,'CONFLICT','ACTION_KIND_CONFLICT'));continue}
  let obj=null,make=false,origin=U,key=null,previousLookup=rt==='PREVIOUS',h=hist(speaker)
  if(rt==='NEW'||rt==='OTHER'){make=true;origin=rt}
  else if(rt==='EXPLICIT'){if(!keyOk(ev.ref.key)){rows.push(row(ev,'UNRESOLVED','MISSING_OR_MASKED_LOCAL_KEY'));continue}key=ev.ref.key;obj=byKey.get(key)||null;if(!obj){make=true;origin='EXPLICIT'}}
  else if(rt==='REPLY'){obj=bound.get(ev.ref.eventId)||null;if(!obj){rows.push(row(ev,'UNRESOLVED','NO_EARLIER_BOUND_REPLY_EVENT'));continue}}
  else if(rt==='CURRENT'){obj=speaker!==U&&h.length?byId.get(h[0]):null;if(!obj){rows.push(row(ev,'UNRESOLVED','NO_SPEAKER_CURRENT_OBJECT'));continue}}
  else if(rt==='PREVIOUS'){if(speaker===U){rows.push(row(ev,'UNRESOLVED','UNKNOWN_SPEAKER_PREVIOUS'));continue}obj=h.length>1?byId.get(h[1]):null;if(!obj){make=true;origin='HISTORICAL_PLACEHOLDER'}}
  else {rows.push(row(ev,'UNRESOLVED','REFERENCE_UNKNOWN_NO_AMOUNT_MATCH'));continue}
  const candidate=obj||newObj(kind,origin,key)
  if(candidate.kind!==kind){rows.push(row(ev,'CONFLICT','REFERENCE_KIND_MISMATCH',U,{candidateObjectId:candidate.objectId}));continue}
  const parsed=parseAmount(ev.amount),fields={currency:labels(ev.currency),payer:labels(ev.payer),payee:labels(ev.payee),onBehalfOf:labels(ev.onBehalfOf)}
  let conflicts=[]
  if(candidate.amountMinor!==U&&parsed.minor!==U&&candidate.amountMinor!==parsed.minor)conflicts.push('amount')
  for(const [k,v] of Object.entries(fields))if(candidate[k]!==U&&v!==U&&candidate[k]!==v)conflicts.push(k)
  const dep=ev.dependsOn!==undefined?bound.get(ev.dependsOn):null,orig=ev.originalOf!==undefined?bound.get(ev.originalOf):null
  if(ev.dependsOn!==undefined&&(!dep||dep===candidate||dep.kind!=='PAYMENT'))conflicts.push('dependsOn')
  else if(dep&&candidate.dependsOn!==U&&candidate.dependsOn!==dep.objectId)conflicts.push('dependsOn')
  if(ev.originalOf!==undefined&&(!orig||orig===candidate||orig.kind!=='PAYMENT'||kind!=='REFUND'))conflicts.push('originalOf')
  else if(orig&&candidate.originalOf!==U&&candidate.originalOf!==orig.objectId)conflicts.push('originalOf')
  if(conflicts.length){rows.push(row(ev,'CONFLICT','EXPLICIT_OBJECT_FIELD_OR_RELATION_CONFLICT',U,{candidateObjectId:obj?obj.objectId:U,conflicts}));continue}
  if(make&&objects.length>=200){rows.push(row(ev,'REJECTED','OBJECT_LIMIT'));continue}
  if(make){obj=candidate;objects.push(obj);byId.set(obj.objectId,obj);if(key)byKey.set(key,obj)}
  if(obj.amountMinor===U&&parsed.minor!==U){obj.amountMinor=parsed.minor;obj.amountMagnitude=parsed.magnitude}
  for(const [k,v] of Object.entries(fields))if(obj[k]===U&&v!==U)obj[k]=v
  if(dep)obj.dependsOn=dep.objectId
  if(orig)obj.originalOf=orig.objectId
  obj.latestClaim=stateMap[action]
  if(action==='PROMISE'){obj.promiseSpeaker=speaker;obj.promiseEvent=ev.id}
  if(['PROMISE','PAID_CLAIM'].includes(action)&&obj.payer!==U&&speaker===obj.payer){obj.incomingClaimSpeaker=speaker;obj.incomingClaimEvent=ev.id;obj.incomingClaimType=action}
  if(['NOT_PAID','CANCEL'].includes(action)&&obj.payer!==U&&speaker===obj.payer){obj.incomingClaimSpeaker=U;obj.incomingClaimEvent=U;obj.incomingClaimType=U}
  // Receipt state is attributed only to the known receiving participant. Other claims remain in chronology.
  if(['NOT_RECEIVED','RECEIVED_CLAIM'].includes(action)&&obj.payee!==U&&speaker===obj.payee){obj.receiptState=stateMap[action];obj.nonreceiptEvent=action==='NOT_RECEIVED'?ev.id:U}
  if(kind==='REFUND'&&['REFUND_REQUESTED','REFUND_ACCEPTED','REFUND_SUCCESS_CLAIM'].includes(action))obj.refundState=stateMap[action]
  if(kind==='REFUND'&&action==='NOT_RECEIVED'&&obj.payee!==U&&speaker===obj.payee)obj.refundState='NOT_RECEIVED_CLAIM'
  if(kind==='REFUND'&&action==='RECEIVED_CLAIM'&&obj.payee!==U&&speaker===obj.payee)obj.refundState='RECEIVED_CLAIM'
  if(kind==='HOLD')obj.holdState=action==='CANCEL'?'HOLD_RELEASE_CLAIM':'HOLD_NOT_PAYMENT'
  if(action==='ADVANCE_REQUEST'){obj.activeAdvance=true;obj.advanceRequester=speaker;obj.advanceEvent=ev.id}
  if(['WAIVE','CANCEL','WAIT_RECEIPT'].includes(action)&&obj.advanceRequester!==U&&obj.advanceRequester===speaker)obj.activeAdvance=false
  obj.claims.push({eventId:ev.id,turn:ev.turn,speaker,action,state:stateMap[action],amountSigned:parsed.signed,receiptState:obj.receiptState,activeAdvance:obj.activeAdvance})
  setFocus(speaker,obj.objectId,previousLookup,make)
  bound.set(ev.id,obj)
  rows.push(row(ev,'BOUND','EXPLICIT_OR_SPEAKER_SCOPED_REFERENCE',obj.objectId,{claimState:stateMap[action],receiptState:obj.receiptState,refundState:obj.refundState,activeAdvance:obj.activeAdvance,dependsOn:obj.dependsOn,originalOf:obj.originalOf}))
 }
 const warnings=[]
 for(const out of objects){
  if(!out.activeAdvance||out.kind!=='PAYMENT'||out.dependsOn===U||out.advanceRequester===U)continue
  const inc=byId.get(out.dependsOn)
  if(!inc||inc===out||inc.kind!=='PAYMENT'||inc.incomingClaimSpeaker!==out.advanceRequester||inc.receiptState!=='NOT_RECEIVED_CLAIM'||inc.payee===U||inc.payer===U||out.payer===U||out.payee===U||inc.payer!==inc.incomingClaimSpeaker||inc.payee!==out.payer||out.payer===out.payee||out.payee===inc.payer)continue
  // Nonreceipt must occur after the sender's promise or payment claim in supplied order. No timestamp guessing.
  const outgoing=out.claims.find(x=>x.eventId===out.advanceEvent),incoming=inc.claims.find(x=>x.eventId===inc.incomingClaimEvent);if(!outgoing||!incoming||outgoing.turn<incoming.turn)continue
  const pi=inc.claims.findIndex(x=>x.eventId===inc.incomingClaimEvent),ni=inc.claims.findIndex(x=>x.eventId===inc.nonreceiptEvent);if(pi<0||ni<=pi)continue
  warnings.push({type:'ADVANCE_BEFORE_EXPECTED_RECEIPT',incomingObject:inc.objectId,outgoingObject:out.objectId,anchors:[inc.incomingClaimEvent,inc.nonreceiptEvent,out.advanceEvent],certainty:'TEXT_CLAIMS_ONLY',...invariants()})
 }
 const exported=objects.map(({localKey,amountMinor,...o})=>({...o,...invariants()}))
 return {schema:'P21.4',invalidInput:false,rows,objects:exported,warnings,advisory:warnings.length?'PAUSE_AND_VERIFY':'CHECK_ORDER_BEFORE_FIRST_PAYMENT',...invariants()}
}
module.exports={track}
