(function(root,factory){const a=factory();if(typeof module==="object"&&module.exports)module.exports=a;else root.R17Parser=a;})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
const CHANNEL_LABELS=["支付渠道","付款渠道","支付通道","付款通道","支付方式","付款方式","支付平台"];
const MERCHANT_LABELS=["商户名称","商家名称","商户名","商户"];
const CONTRACT_LABELS=["合同主体","合同签约主体","签约主体","合同方","服务合同主体"];
const PROVIDERS=new Map([
 ["微信支付","wechat"],["微信","wechat"],["wechatpay","wechat"],["weixinpay","wechat"],
 ["支付宝","alipay"],["alipay","alipay"],["银联","unionpay"],["中国银联","unionpay"],["unionpay","unionpay"],["云闪付","cloudquickpass"],["cloudquickpass","cloudquickpass"],
 ["applepay","applepay"],["paypal","paypal"]
]);
const LOOKALIKES=new Set(["徽信支付","微倌支付","微信支村","微信支忖","微信支什","支忖宝","支付宵","银联支村","银聨","銀联","支付渠道人"]);
const PRIVATE=/手机(?:号码|号)?|联系(?:电话|方式)|电话|身份证|证件号|订单(?:号|编号)|交易(?:号|编号)|支付单号|流水号|收款人|付款人|真实姓名|姓名|账号|帐号|账户|银行卡号|银行卡|卡号|银行账号|微信号|手机号|邮箱|电子邮件|收货地址|住址|地址|验证码|密码|二维码|扫码链接|链接|https?:|www\.|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:\d[ \t·-]?){6,}/iu;
const UNSAFE=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Cf}/u;
const DISQUAL=/不支持|不接受|不可以|禁止|拒绝|非(?:微信|支付宝|银联)|仅供|广告|推广|示例|例如|例子|可选|备选|或(?:者)?(?:微信|支付宝|银联)|模拟(?:支付|渠道)|条款|说明|客服|待定|未确认|未知|疑似|可能|不明|无法|非真实/u;
const CHANNEL_WORD=/支付渠道|付款渠道|支付通道|付款通道|支付方式|付款方式|支付平台|微信支付|支付宝|银联|云闪付|wechat\s*pay|alipay|unionpay|apple\s*pay|paypal/iu;
const CORPORATE=/^[\p{Script=Han}A-Za-z0-9()·]{2,52}(?:有限责任公司|股份有限公司|有限公司)$/u;
const compact=s=>s.replace(/[ \t\u00a0\u3000]+/g,"");
function labeled(s,labels){
 for(const label of labels){
  if(!s.startsWith(label))continue;
  const tail=s.slice(label.length).replace(/^[:=|·—–-]/u,"");
  if(!tail)return {label,value:""};
  return {label,value:tail};
 }
 return null;
}
function safeField(s){
 const c=labeled(s,CHANNEL_LABELS);
 if(c){const v=c.value.toLowerCase();if(PROVIDERS.has(v))return {role:"channel",key:PROVIDERS.get(v),known:true};return {role:"channel",known:false,hint:LOOKALIKES.has(c.value)};}
 const m=labeled(s,MERCHANT_LABELS);if(m)return CORPORATE.test(m.value)?{role:"merchant",key:m.value,known:true}:{role:"merchant",known:false};
 const k=labeled(s,CONTRACT_LABELS);if(k)return CORPORATE.test(k.value)?{role:"contract",key:k.value,known:true}:{role:"contract",known:false};
 return null;
}
function extract(raw){
 const out={roles:{merchant:0,contract:0,channel:0},private:0,unknown:0,channel_hints:0,status:"UNKNOWN REVIEW",payment_clearance:false};
 if(typeof raw!=="string"||!raw.trim()||raw.length>16000){out.unknown=1;return out;}
 const sets={merchant:new Set(),contract:new Set(),channel:new Set()},pSeen=new Set(),unknown=new Set(),hintSeen=new Set();
 let lines;try{lines=raw.normalize("NFKC").split(/\r\n|\r|\n/);}catch(_){out.unknown=1;return out;}
 if(lines.length>400){out.unknown=1;return out;}
 const rows=lines.map(x=>{
  const s=compact(x.trim());
  if(!s)return {s:"",blocked:true};
  const p=PRIVATE.test(x)||PRIVATE.test(s);
  if(p){pSeen.add(s);unknown.add("private");}
  if(UNSAFE.test(x)||s.length>220){unknown.add("unsafe_or_long");return {s:"",blocked:true};}
  if(DISQUAL.test(s)){unknown.add("qualifier");return {s:"",blocked:true};}
  if(p)return {s:"",blocked:true};
  return {s,blocked:false};
 });
 function apply(f,s){
  if(!f)return false;
  if(f.known){sets[f.role].add(f.key);return true;}
  unknown.add("unresolved_"+f.role);
  if(f.hint){hintSeen.add(s);unknown.add("channel_ocr_hint");}
  return true;
 }
 for(let i=0;i<rows.length;i++){
  const row=rows[i];if(row.blocked)continue;
  const s=row.s;
  // Only exact bounded adjacent channel continuations; never cross blocked/empty/private rows.
  const x=rows[i+1];
  if(x&&!x.blocked&&s.length<=20&&x.s.length<=24){
   const combined=s+x.s, f=safeField(combined), single=safeField(s);
   const leftChannel=CHANNEL_LABELS.some(k=>s===k||s===k+":"||s.startsWith(k+":" )||s.startsWith(k));
   const splitLabel=CHANNEL_LABELS.some(k=>k.startsWith(s)&&s.length>=2&&s.length<k.length);
   const rightContinuation=PROVIDERS.has(x.s.toLowerCase())||/^(?:支付|支[付忖村]|渠道[:=]?(?:微信支付|支付宝|银联|云闪付))$/u.test(x.s);
   if((leftChannel||splitLabel)&&rightContinuation&&f?.role==="channel"&&f.known&&(!single?.known||single.key===f.key)){
     apply(f,combined);unknown.add("bounded_line_join");i++;continue;
   }
  }
  // A semicolon-delimited line is parsed only when the entire original row was non-private/non-qualified.
  const parts=s.split(/[;；]/u);
  for(const part of parts){
   if(!part)continue;
   const f=safeField(part);
   if(apply(f,part))continue;
   if(CHANNEL_WORD.test(part)||LOOKALIKES.has(part)){unknown.add("unbound_channel");if(LOOKALIKES.has(part))hintSeen.add(part);}
   else if(/商户|合同主体|签约主体/u.test(part))unknown.add("unbound_role");
  }
 }
 if(sets.channel.size>1){unknown.add("conflicting_channel");for(const x of sets.channel)hintSeen.add("conflict:"+x);sets.channel.clear();}
 if(sets.merchant.size>1)unknown.add("conflicting_merchant");
 if(sets.contract.size>1)unknown.add("conflicting_contract");
 if(sets.channel.size===0)unknown.add("channel_missing");
 if(sets.merchant.size===0)unknown.add("merchant_missing");
 if(sets.contract.size===0)unknown.add("contract_missing");
 out.roles={merchant:sets.merchant.size,contract:sets.contract.size,channel:sets.channel.size};
 out.private=pSeen.size;out.unknown=unknown.size;out.channel_hints=hintSeen.size;
 return out;
}
function summarize(r){return ["R17 / UNKNOWN REVIEW","MERCHANT CANDIDATES: "+r.roles.merchant,"CONTRACT CANDIDATES: "+r.roles.contract,"CHANNEL CANDIDATES: "+r.roles.channel,"CHANNEL HINTS: "+r.channel_hints,"PRIVATE / OTHER FLAGS: "+r.private,"UNKNOWN FLAGS: "+r.unknown,"NO PAYMENT CLEARANCE"];}
return Object.freeze({extract,summarize});
});