'use strict';
const TYPES=['CHAT','PAYMENT_UI','REFUND_UI','OTHER'];
const FLAGS=['incomingNotReceived','paymentRequest','thirdParty','paymentSuccessDisplay','refundCompleteDisplay'];
const sides=['LEFT','RIGHT'];
const actual=['actualPayment','actualRefund','finalRecipient'];
const U='UNKNOWN';
function parseChineseMoney(t){
 const map={'壹':'一','贰':'二','貳':'二','叁':'三','參':'三','肆':'四','伍':'五','陆':'六','陸':'六','柒':'七','捌':'八','玖':'九','拾':'十','佰':'百','仟':'千','萬':'万','億':'亿','兩':'二','两':'二','〇':'零'};
 t=[...t].map(c=>map[c]||c).join('');
 const d={'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
 const small={'十':10,'百':100,'千':1000},big={'万':10000,'亿':100000000};
 const parts=t.split('点');if(parts.length>2||!parts[0]||parts[1]!==undefined&&(!parts[1]||parts[1].length>2||[...parts[1]].some(c=>!(c in d))))return null;
 const s=parts[0];if(!/^[零一二三四五六七八九十百千万亿]+$/.test(s))return null;
 let total=0,section=0,pending=null,lastSmall=10000,lastBig=1e12,zero=false,afterUnit=false,had=false;
 for(let i=0;i<s.length;i++){
 const c=s[i];if(c in d){if(d[c]===0){if(!had||pending!==null||zero||i===s.length-1)return s==='零'?0:null;zero=true;continue}if(pending!==null)return null;pending=d[c];had=true;continue}
 if(c in small){const u=small[c];if(u>=lastSmall)return null;let n=pending;if(n===null){if(u===10&&i===0)n=1;else return null}
 section+=n*u;pending=null;lastSmall=u;zero=false;afterUnit=true;had=true;continue}
 const u=big[c];if(u>=lastBig||zero&&pending===null)return null;
 section+=pending??0;if(section<=0)return null;total+=section*u;section=0;pending=null;lastBig=u;lastSmall=10000;zero=false;afterUnit=true;had=true;
 }
 if(pending!==null&&afterUnit&&!zero&&lastSmall!==10)return null;
 const val=total+section+(pending??0)+(parts[1]===undefined?0:Number('0.'+[...parts[1]].map(c=>d[c]).join('')));
 return Number.isFinite(val)&&val<=1e12?val:null;
}
function moneyToken(x){
 if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<=1e12?x:null;
 if(typeof x!=='string'||x.length>60)return null;
 let t=x.normalize('NFKC').replace(/−/g,'-').trim(),sign=1;
 if(/^[+-]/.test(t)){if(t[0]==='-')sign=-1;t=t.slice(1).trim()}
 t=t.replace(/^(?:[¥￥]|人民币|CNY)\s*/i,'').trim();
 if(/^[+-]/.test(t)){if(/^[+-]/.test(x.normalize('NFKC').replace(/−/g,'-').trim()))return null;if(t[0]==='-')sign=-1;t=t.slice(1).trim()}
 t=t.replace(/\s*(?:元整|元|块|人民币|CNY)$/i,'').trim();
 if(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(t)){
 const n=sign*Number(t.replace(/,/g,''));return Number.isFinite(n)&&Math.abs(n)<=1e12?n:null;
 }
 const n=parseChineseMoney(t);return n===null?null:sign*n;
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
 for(const k of FLAGS){const nested=p.flags&&typeof p.flags==='object'&&Object.prototype.hasOwnProperty.call(p.flags,k),top=Object.prototype.hasOwnProperty.call(p,k);if(nested&&top&&p.flags[k]!==p[k]){flags[k]=U;issues.push('conflicting_flag_'+k);continue}const v=nested?p.flags[k]:p[k];flags[k]=v===true||v===false||v===U?v:U;if(v!==flags[k])issues.push('invalid_or_missing_'+k)}
 if(actual.some(k=>p[k]!==undefined&&p[k]!==U))issues.push('unverified_actual_state_discarded');
 return {id:p.id,type,amountValues,speakerSides,flags,actualPayment:U,actualRefund:U,finalRecipient:U,clearance:false,issues};
}
function score(pred,gold){
 const p=normalize(pred),g=normalize(gold);
 if(p.id!==g.id)throw Error('case id mismatch');
 if(g.issues.length)throw Error('invalid gold: '+g.issues.join(','));
 const a=new Set(p.amountValues),b=new Set(g.amountValues),missing=[...b].filter(x=>!a.has(x)),extra=[...a].filter(x=>!b.has(x));
 const matches={type:p.type===g.type,amountValues:!missing.length&&!extra.length,speakerSides:JSON.stringify(p.speakerSides)===JSON.stringify(g.speakerSides)};
 for(const k of FLAGS)matches[k]=p.flags[k]===g.flags[k];
 return {id:p.id,matches,strict:Object.values(matches).every(Boolean),missing,extra,prediction:p,gold:g};
}
if(typeof module!=='undefined')module.exports={moneyToken,normalize,score};
