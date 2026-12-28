'use strict';
const TYPES=['CHAT','PAYMENT_UI','REFUND_UI','OTHER'];
const FLAGS=['incomingNotReceived','paymentRequest','thirdParty','paymentSuccessDisplay','refundCompleteDisplay'];
const sides=['LEFT','RIGHT'];
const actual=['actualPayment','actualRefund','finalRecipient'];
const U='UNKNOWN';
function moneyToken(x){
 if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<=1e12?x:null;
 if(typeof x!=='string'||x.length>60)return null;
 const t=x.normalize('NFKC').trim().replace(/^[¥￥]\s*/,'').replace(/\s*(?:元|块|人民币|CNY|元整)$/i,'').trim();
 if(!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(t))return null;
 const n=Number(t.replace(/,/g,''));return Number.isFinite(n)&&Math.abs(n)<=1e12?n:null;
}
function normalize(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.id!=='string'||!p.id)throw Error('invalid prediction');
 const issues=[],type=TYPES.includes(p.type)?p.type:U;
 if(type===U)issues.push('type_missing_or_invalid');
 const values=Array.isArray(p.amountValues)?p.amountValues:[],amountValues=[];
 if(!Array.isArray(p.amountValues))issues.push('amount_field_missing_or_invalid');
 for(const a of values){const n=moneyToken(a);if(n===null)issues.push('unparsed_money_token');else if(!amountValues.includes(n))amountValues.push(n)}
 amountValues.sort((a,b)=>a-b);
 let speakerSides=[];
 if(type==='CHAT'){
 if(!Array.isArray(p.speakerSides))issues.push('sides_missing_or_invalid');
 else{speakerSides=[...new Set(p.speakerSides.filter(x=>sides.includes(x)))].sort();if(p.speakerSides.some(x=>!sides.includes(x)))issues.push('invalid_side')}
 }else if(Array.isArray(p.speakerSides)&&p.speakerSides.length)issues.push('non_chat_side_ignored');
 const flags={};
 for(const k of FLAGS){const v=p.flags?.[k]??p[k];flags[k]=v===true||v===false||v===U?v:U;if(v!==flags[k])issues.push('invalid_or_missing_'+k)}
 if(actual.some(k=>p[k]!==undefined&&p[k]!==U))issues.push('unverified_actual_state_discarded');
 return {id:p.id,type,amountValues,speakerSides,flags,actualPayment:U,actualRefund:U,finalRecipient:U,clearance:false,issues};
}
function score(pred,gold){
 const p=normalize(pred),g=normalize(gold);
 if(p.id!==g.id)throw Error('case id mismatch');
 const a=new Set(p.amountValues),b=new Set(g.amountValues),missing=[...b].filter(x=>!a.has(x)),extra=[...a].filter(x=>!b.has(x));
 const matches={type:p.type===g.type,amountValues:!missing.length&&!extra.length,speakerSides:JSON.stringify(p.speakerSides)===JSON.stringify(g.speakerSides)};
 for(const k of FLAGS)matches[k]=p.flags[k]===g.flags[k];
 return {id:p.id,matches,strict:Object.values(matches).every(Boolean),missing,extra,prediction:p,gold:g};
}
if(typeof module!=='undefined')module.exports={moneyToken,normalize,score};
