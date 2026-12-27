"use strict";
// Synthetic prototypes only. Character n-gram cosine nearest centroid.
const labels=["SELECTED","OFFERED","UNCERTAIN","NONE"];
const templates=[["当前订单付款方式:Q","本笔已选Q","本次使用Q","☑Q","Q(已选)","本单指定Q","支付渠道:Q","selectedmethod:Q","currentpayment:Q","Q[checked]","checkoutviaQ","本单请走Q"],["本单可选Q","支持Q","可用付款方式:Q","□Q","可改选Q","提供Q选项","请选择Q","acceptedmethods:Q","available:Q","chooseQ","options:Q"],["方式无法确定","支付方式:未知","Q选中状态不明","Q待确认","支付方式冲突","Q?","paymentunclear","unknownmethod","Q或其他待核实"],["不支持Q","禁止使用Q","广告展示Q","历史使用Q","上次支付:Q","Q教程","previousmethod:Q","Qunavailable","Qnotaccepted","Q优惠宣传"]];
const provider=/微信支付|支付宝|微信|云闪付|银联|对公银行转账|银行转账|银行汇款|银行卡|信用卡|借记卡|扫码支付|数字人民币|applepay|googlepay|paypal|wechatpay|alipay|unionpay|appstore内购|googleplaybilling|banktransfer|creditcard|debitcard|visa|mastercard/giu;
function vec(s){let v=new Map;for(let n of [1,2,3])for(let i=0;i<=s.length-n;i++){let k=s.slice(i,i+n);v.set(k,(v.get(k)||0)+1)}return unit(v)}
function unit(v){let d=Math.hypot(...v.values())||1;for(let [k,t] of v)v.set(k,t/d);return v}
const centers=templates.map(ts=>{let v=new Map;for(let t of ts)for(let [k,x] of vec(t))v.set(k,(v.get(k)||0)+x);return unit(v)});
function predict(s){let v=vec(s),a=centers.map((c,i)=>[i,[...v].reduce((z,[k,x])=>z+x*(c.get(k)||0),0)]).sort((x,y)=>y[1]-x[1]);return a[0][1]>=.28&&a[0][1]-a[1][1]>=.09?labels[a[0][0]]:"UNCERTAIN"}
module.exports=function(raw,b){
 let text=raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,""),relation=b.relation_state;
 if(/上期|前期|他单|别单|他笔|上一单|旧单|不同订单|另一单|其他交易|previousorder|otherorder|priororder|历史收款|往期收款/.test(text))relation="UNKNOWN";
 let parts=text.replace(/(微信|支付|银行|apple|google|wechat|union)\n(?=支付|宝|卡|转账|pay)/g,"$1").replace(/(方式|渠道|已选|method|payment)[:=]?\n(?=\S)/g,"$1:").split(/[\n;|。]|,(?=同时|本单|当前|现用|本次)/u);
 let chosen=new Set,off=false,doubt=false,stat=[],denied=new Set;
 for(let x of parts){
 let ids=x.match(provider)||[];if(!ids.length||x.length>135)continue;
 if(/历史|前次|上期|上笔|上次|他单|另一单|广告|推广|宣传|优惠|示例|教程|过往|新闻|previous|advert|example|收款主体|合同主体|账号|密码|口令/.test(x))continue;
 let q=x.replace(provider,"Q");stat.push(predict(q));
 if(/不支持|不可用|不提供|禁止|不能用|不接受|notaccepted|unavailable|disabled/.test(x)){ids.forEach(i=>denied.add(i));continue}
 if(/冲突|不明|模糊|无法|未知|待确认|不确定|未确认|疑似|矛盾|取消|[?]|unclear|unknown|pending/.test(x)){doubt=true;continue}
 let mark=q.match(/(?:☑|✓|✔|✅|●|\[x\]|\(x\)|已勾选|已选择|已选中|已选|选定|selected)[:\]】=]*Q|Q[(〔【\[]?(?:已选择|已选中|已选|已勾选|选定|selected|checked)/gu);
 let option=/支持|可选|备选|可用|提供|允许|可改选|未选择|未选中|未勾选|选项|请选择|available|accepted|options|choose|□|☐/.test(x);
 if(mark?.length===1&&!/未选中|未选择|未勾选|notselected|unselected/.test(x)&&ids.length===1)chosen.add(ids[0]);
 else if(option)off=true;
 else if(ids.length===1&&/(?:支付方式|付款方式|支付渠道|付款渠道|支付工具|付款工具|交易方式|结算方式|本单|当次|本次|此单|本笔|当前|现用|请走|指定|使用|checkout|current|selected|paymentmethod|payvia)/.test(x))chosen.add(ids[0]);
 else if(mark?.length)doubt=true;
 }
 let conflict=doubt||chosen.size>1||[...chosen].some(i=>denied.has(i));
 let rule=conflict?"UNCERTAIN":chosen.size?"SELECTED":off?"OFFERED":b.channel_state;
 let ml=labels.find(k=>stat.includes(k))||"NONE";
 let hybrid=rule;
 if(!conflict&&["NONE","UNCERTAIN"].includes(rule)&&ml==="OFFERED"&&!denied.size)hybrid=ml;
 function pack(c){return Object.freeze({...b,relation_state:relation,channel_state:c})}
 return {rule:pack(rule),ml:pack(ml),hybrid:pack(hybrid)}
};