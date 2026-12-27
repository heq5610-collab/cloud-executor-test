"use strict";
// R23 output is the upper bound on positive evidence. Never promote an abstention.
module.exports=function veto(raw,b){
 if(typeof raw!=="string"||raw.length>16000)return b;
 const t=raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,"");
 const provider=/微信支付|支付宝|微信|云闪付|银联|银行转账|银行汇款|银行卡|信用卡|借记卡|扫码支付|数字人民币|applepay|googlepay|paypal|wechatpay|alipay|unionpay|appstore|googleplay|banktransfer|creditcard|debitcard|visa|mastercard/gu;
 const other=/异单|他单|另一单|其他订单|另一笔|前一笔|上期|上笔|前单|上单|旧单|旧订单|已归档|上次|历史订单|往期|otherorder|previousorder|archived|differentorder|priororder/;
 const ad=/广告|推广|优惠|宣传|示例|教程|新闻|演示|海报|营销|仅供展示|图标展示|非收银|不是付款页|promotion|advert|example|tutorial|notacheckout|banner|sponsored|demo/;
 const no=/不走|不使用|不用|不选|不支持|不提供|不允许|不接受|不能|不可|禁止|停用|禁用|已关闭|未开通|未启用|已取消|已撤销|已排除|非本单|并未选择|并非本次|未采用|拒绝|donot|notusing|notavailable|notaccepted|notsupported|unavailable|disabled|excluded|cannotuse/;
 const doubt=/不清楚|不确定|未确认|无法|不明|模糊|不详|难辨|待确认|待定|未知|遮挡|冲突|矛盾|重叠|是否|unclear|unknown|conflict|ambiguous|unconfirmed|[?]/;
 const chosen=/已选|选中|已勾|选定|确认选择|指定|使用|selected|checked|☑|✓|\[x\]/;
 let rel=b.relation_state,channel=b.channel_state,discard=false,uncertain=false,eligible=0,selected=new Set(),denied=new Set(),routes=new Set();
 for(let line of t.split(/[\n;|。]|,(?=但|而|本次|本单|当前|现用|此次|现在|实际|however|current|instead)/u)){
  if(other.test(line)&&/款|合同|协议|交易|主体|商户|payee|recipient|contract|代收/.test(line))rel="UNKNOWN";
  let ids=line.match(provider)||[];
  if(other.test(line)||ad.test(line)){if(ids.length)discard=true;continue}
  if(/支付|渠道|方式|选中|选择|勾选|付款|checkout|payment|method/.test(line)&&doubt.test(line))uncertain=true;
  if(!ids.length)continue;
  if(no.test(line)){discard=true;ids.forEach(i=>denied.add(i));continue}
  if(doubt.test(line)){uncertain=true;continue}
  if(/未选|未勾|notselected|unchecked/.test(line)&&ids.length===1){discard=true;continue}
  if(ids.length>1&&/只能|仅能|互斥|同时选|唯一|二者|onlyone/.test(line))uncertain=true;
  if(chosen.test(line)&&ids.length===1)selected.add(ids[0]);
  if(ids.length>1&&(line.match(/已选|已勾|选定|确认选择|selected|☑|✓/g)||[]).length>1)uncertain=true;
  ids.forEach(i=>routes.add(i));eligible++;
 }
 if(selected.size>1||[...routes].some(i=>denied.has(i)))uncertain=true;
 if(["OFFERED","SELECTED"].includes(channel)){
   if(uncertain)channel="UNCERTAIN";else if(discard&&!eligible)channel="NONE";
 }
 return Object.freeze({...b,channel_state:channel,relation_state:rel,evidence_counts:Object.freeze({...b.evidence_counts,route:["SELECTED","OFFERED"].includes(channel)?routes.size:0})});
};