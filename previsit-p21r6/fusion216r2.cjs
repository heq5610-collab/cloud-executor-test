'use strict';
function fuse(events){
 if(!Array.isArray(events)) throw Error('events must be array');
 const rows=[],objects=[],warnings=[],mirrorCandidates=[],seen=new Map(),keys=new Map();
 const known=x=>typeof x==='string'&&x.length>0&&x!=='UNKNOWN';
 const same=(a,b)=>!known(a)||!known(b)||a===b;
 const alloc=new Set(['PROMISE','PAID_CLAIM','PAYMENT_REQUEST','ADVANCE_REQUEST','REFUND_REQUEST','REFUND_ACCEPTED','REFUND_SUCCESS_CLAIM']);
 const requests=new Set(['PAYMENT_REQUEST','ADVANCE_REQUEST']);
 const refunds=new Set(['REFUND_REQUEST','REFUND_ACCEPTED','REFUND_SUCCESS_CLAIM']);
 const row=(e,status,o,reason)=>{const r={id:e.id,status,objectId:o?.id||'UNKNOWN',linkStatus:o?'BOUND':status==='CONFLICT'?'CONFLICT':'UNRESOLVED',reason};rows.push(r);seen.set(e.id,{e,r,o:status==='BOUND'?o:undefined});return r};
 const role=(e,o)=> same(e.payer,o.payer)&&same(e.payee,o.payee);
 const compatible=(e,o)=>role(e,o)&&(!Number.isFinite(e.amount)||!Number.isFinite(o.amount)||e.amount===o.amount)&&same(e.currency,o.currency);
 for(let i=0;i<events.length;i++){
 const e=events[i];if(!e||!known(e.id)||seen.has(e.id)||!known(e.thread))throw Error('invalid/duplicate event at '+i);
 const k=known(e.localKey)?JSON.stringify([e.thread,e.localKey]):null;
 const ref=known(e.ref)?seen.get(e.ref):null,kobj=k?keys.get(k):null;
 let o=ref?.o||kobj;
 const conflict=known(e.ref)&&(!ref||ref.e.thread!==e.thread||!ref.o)||ref?.o&&kobj&&ref.o!==kobj||o&&(!compatible(e,o)||alloc.has(e.type)&&refunds.has(e.type)!==refunds.has(o.kind));
 if(e.source==='POLICY'||e.source==='OFFICIAL_NARRATIVE'){row(e,'OBSERVED',null,'external account, not transaction evidence');continue}
 if(e.source==='CARD'&&e.type==='TRANSFER_CARD'){
 row(e,'OBSERVED',null,'display only');
 const p=events[i-1];
 if(p?.source==='CARD'&&p.type==='TRANSFER_CARD'&&p.thread===e.thread&&known(e.frame)&&e.frame===p.frame&&known(e.side)&&known(p.side)&&e.side!==p.side&&Number.isFinite(e.amount)&&e.amount===p.amount&&known(e.currency)&&e.currency===p.currency&&((e.displayState==='ACCEPTED_BY_COUNTERPART'&&p.displayState==='RECEIVED_DISPLAY')||(p.displayState==='ACCEPTED_BY_COUNTERPART'&&e.displayState==='RECEIVED_DISPLAY'))&&known(e.payer)&&known(e.payee)&&e.payer===p.payer&&e.payee===p.payee&&e.payer!==e.payee&&[e.payer,e.payee].includes('LEFT')&&[e.payer,e.payee].includes('RIGHT')&&[p,e].every(x=>x.side===(x.displayState==='ACCEPTED_BY_COUNTERPART'?x.payer:x.payee))){mirrorCandidates.push({ids:[p.id,e.id],status:'POSSIBLE_MIRROR_ONLY'})}
 continue;
 }
 if(e.source==='PROOF'&&(e.type==='FAKE_PROOF'||e.type==='UNREADABLE_PROOF')){
 if(conflict){row(e,'CONFLICT',null,'proof anchor conflict');continue}
 row(e,'OBSERVED',o,'proof display, not settlement');
 if(e.type==='FAKE_PROOF'&&o&&o.active&&requests.has(o.kind))o.fake.push(e.id);
 continue;
 }
 if(e.source!=='CHAT'){row(e,'OBSERVED',null,'non-chat display only');continue}
 if(conflict){row(e,'CONFLICT',null,'ref/key/amount/currency/role conflict');continue}
 if(!o){
 if(alloc.has(e.type)&&(!['PAID_CLAIM','REFUND_ACCEPTED','REFUND_SUCCESS_CLAIM'].includes(e.type)||known(e.localKey)||known(e.payer)&&known(e.payee))){
 o={id:'T'+(objects.length+1),thread:e.thread,key:e.localKey||'UNKNOWN',kind:e.type,initialKind:e.type,payer:e.payer||'UNKNOWN',payee:e.payee||'UNKNOWN',amount:Number.isFinite(e.amount)?e.amount:'UNKNOWN',currency:e.currency||'UNKNOWN',requester:e.speaker||'UNKNOWN',active:requests.has(e.type),events:[],claims:[],responses:[],private:[],fake:[],dependsOn:'UNKNOWN',requestIndex:i,verifiedActualPayment:'UNKNOWN',verifiedActualRefund:'UNKNOWN',actualMerchant:'UNKNOWN',finalFundsRecipient:'UNKNOWN'};
 if(e.type==='ADVANCE_REQUEST'&&known(e.dependsOn)){
 const dep=seen.get(e.dependsOn);
 if(!dep?.o||dep.e.thread!==e.thread){row(e,'UNRESOLVED',null,'dependency unresolved');continue}
 o.dependsOn=dep.o.id;
 }
 objects.push(o);if(k)keys.set(k,o);
 }else{row(e,'UNRESOLVED',null,'no transaction-specific anchor');continue}
 }
 if((e.type==='NOT_RECEIVED'||e.type==='RECEIVED_CLAIM')&&(!known(o.payee)||e.speaker!==o.payee)){row(e,'CONFLICT',null,'receipt speaker not intended recipient');continue}
 if(e.type==='CANCEL_REQUEST'&&(!o.active||!known(o.requester)||e.speaker!==o.requester)){row(e,'CONFLICT',null,'cancellation speaker not requester');continue}
 if(e.type==='PRIVATE_CONDITION'&&(!o.active||!requests.has(o.kind)||!(e.speaker===o.requester||e.speaker===o.payee))){row(e,'CONFLICT',null,'condition not linked to active requester');continue}
 if((e.type==='PROMISE'||e.type==='PAID_CLAIM')&&known(o.payer)&&known(e.speaker)&&e.speaker!==o.payer){row(e,'CONFLICT',null,'payment claim speaker not payer');continue}
 if(requests.has(e.type)&&!requests.has(o.kind)){
 if(e.type==='ADVANCE_REQUEST'&&known(e.dependsOn)){const dep=seen.get(e.dependsOn);if(!dep?.o||dep.o===o||dep.e.thread!==e.thread){row(e,'UNRESOLVED',null,'dependency unresolved or self');continue}o.dependsOn=dep.o.id}
 o.kind=e.type;o.requester=e.speaker||'UNKNOWN';o.active=true;o.requestIndex=i;
 }
 if(k&&!keys.has(k))keys.set(k,o);
 for(const f of ['payer','payee','currency'])if(!known(o[f])&&known(e[f]))o[f]=e[f];
 if(o.amount==='UNKNOWN'&&Number.isFinite(e.amount))o.amount=e.amount;
 o.events.push(e.id);row(e,'BOUND',o,'explicit object anchor or initial event');
 if(e.type==='PROMISE'||e.type==='PAID_CLAIM')o.claims.push({id:e.id,index:i,type:e.type});
 if(e.type==='NOT_RECEIVED'||e.type==='RECEIVED_CLAIM')o.responses.push({id:e.id,index:i,type:e.type});
 if(e.type==='PRIVATE_CONDITION'&&e.conditional===true&&['PRIVATE_CONTACT','MEETING','RELATIONSHIP'].includes(e.benefit))o.private.push(e.id);
 if(e.type==='CANCEL_REQUEST')o.active=false;
 }
 for(const o of objects){
 if(!o.active)continue;
 if(o.kind==='ADVANCE_REQUEST'&&o.dependsOn!=='UNKNOWN'){
 const inc=objects.find(x=>x.id===o.dependsOn);const last=inc?.responses[inc.responses.length-1];
 if(inc&&inc!==o&&inc.thread===o.thread&&known(inc.payer)&&known(inc.payee)&&known(o.payer)&&known(o.payee)&&known(o.requester)&&inc.payer===o.requester&&inc.payee===o.payer&&inc.claims.some(x=>x.index<last?.index&&x.index<o.requestIndex)&&last?.type==='NOT_RECEIVED')warnings.push({type:'ADVANCE_BEFORE_RECEIPT',objectId:o.id,incomingId:inc.id,evidence:[...inc.claims.map(x=>x.id),last.id,...o.events]});
 }
 if(o.private.length)warnings.push({type:'PRIVATE_BENEFIT_PAYMENT',objectId:o.id,evidence:o.private});
 if(o.fake.length)warnings.push({type:'FAKE_PROOF_LINKED_REQUEST',objectId:o.id,evidence:o.fake});
 }
 return {rows,objects,warnings,mirrorCandidates,advisory:warnings.length?'PAUSE_TO_VERIFY':'CHECK_DETAILS',verifiedActualPayment:'UNKNOWN',verifiedActualRefund:'UNKNOWN',actualMerchant:'UNKNOWN',finalFundsRecipient:'UNKNOWN',clearance:false};
}
if(typeof module!=='undefined')module.exports={fuse};
