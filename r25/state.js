"use strict";
// Input is pre-redacted synthetic OCR. Internal option labels for audit only.
const aliases={wechat:"微信支付|微信|wechatpay|wechat",alipay:"支付宝|alipay",unionpay:"银联云闪付|云闪付|银联|unionpay",applepay:"applepay|苹果支付",googlepay:"googlepay|谷歌支付",paypal:"paypal",card:"银行卡|信用卡|借记卡|creditcard|debitcard|visa|mastercard|bankcard|card",other:"银行转账|数字人民币|银行汇款|扫码支付|banktransfer"};
const re=new RegExp(Object.values(aliases).join("|"),"g");
function classify(t){
 let found=new Set;
 if(/冲突|矛盾|conflict/.test(t))return "CONFLICT";
 if(/不明|未知|待定|无法|待核|待确认|模糊|未确定|不确定|疑似|未确认|unknown|unclear|pending|\?/.test(t))return "UNKNOWN";
 for(let [k,r] of [
 ["DISABLED",/未启用|不可选|不可用|不支持|禁用|停用|关闭|灰显|暂停|不提供|不能|不可使用|失效|禁止|维护|暂缺|unavailable|disabled|notavailable|notsupported|notaccepted/],
 ["UNSELECTED",/未被?勾选|未选择?|未选中|未勾|未打勾|取消勾选|取消选择|未开启选择|□|☐|○|◯|\[\]|\(\)|notselected|unselected|unchecked/],
 ["SELECTED",/已选中?|已勾选?|已选择|已确定|选定|选中|当前选择|当前使用|本次使用|指定|改选为|切换至|✓|✔|☑|✅|●|\[x\]|\(x\)|selected|checked/],
 ["AVAILABLE",/可用|可选|支持|提供|允许|备选|请选择|available|accepted|options|choose/]
 ])t=t.replace(new RegExp(r.source,"g"),()=>{found.add(k);return ""});
 return merge([...found]);
}
function merge(a){
 let u=[...new Set(a)];
 if(u.length<=1)return u[0]||"UNKNOWN";
 if(u.includes("CONFLICT")||u.includes("DISABLED")&&u.some(x=>!["UNKNOWN","DISABLED"].includes(x))||u.includes("SELECTED")&&u.includes("UNSELECTED"))return "CONFLICT";
 if(u.includes("UNKNOWN"))return "UNKNOWN";
 return u.find(x=>x!=="AVAILABLE")||"AVAILABLE";
}
module.exports=function(raw,b,audit=false){
 let s=raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,"").replace(/(微信|支付|apple|google|union|wechat|银行)\n(?=支付|宝|卡|pay)/g,"$1");
 let options={},past=false,foreign=false,head="",ambiguous=false;
 for(let line of s.split(/[\n;。|,、]|(?=当前订单|本次订单|本单|现已|改为)/)){
 if(!line)continue;
 if(/历史|往期|旧单|旧订单|上笔|上次|上一单|上期|前次|前一单|他单|另一单|其他订单|已取消订单|已完成订单|已退款|支付成功|已结清|previous|pastorder|priororder|oldorder|otherorder|history|refunded/.test(line)){
 foreign=true;past=true;head="";continue}
 if(/本单|当前|本次|本笔|新单|当前订单|本订单|收银台|待支付|current|checkout|现已|改为/.test(line)){past=false;head=""}
 if(past||/广告|推荐奖励|推广|示例|宣传|教程|优惠|合同主体|收款主体|账号|advert|example/.test(line))continue;
 let m=[...line.matchAll(re)];
 if(!m.length){if(/支付方式|渠道|付款方式|options|method/.test(line)){head=line;if(/未知|不明|待定|\?/.test(line))ambiguous=true}continue}
 let prefix=line.slice(0,m[0].index),multi=m.length>1;
 let pre=multi&&/([□☐○●☑✓✔✅]|\[x?\]|已选|禁用|未选|可用)[:=]?$/.test(prefix);
 for(let i=0;i<m.length;i++){
 let p=m[i],key=Object.keys(aliases).find(k=>aliases[k].split("|").includes(p[0]));
 let left=line.slice(i?m[i-1].index+m[i-1][0].length:0,p.index);
 let right=line.slice(p.index+p[0].length,m[i+1]?.index);
 let t=!multi?left+right:pre?left:right;
 let v=classify(t);
 if(v==="UNKNOWN"&&!/[a-z一-龥?]/.test(t))v=classify(prefix+head);
 if(v==="UNKNOWN"&&!multi&&/^(本单|当前|本次|本笔)?(支付方式|付款方式|支付渠道|付款渠道|paymentmethod)[:=]?$/.test(left)&&!right)v="SELECTED";
 if(/现已|改为|最终更新|更新为|最新状态|切换至/.test(line))delete options[key];
 options[key]=merge([options[key],v].filter(Boolean));
 }
 }
 let states=Object.values(options),n=states.filter(x=>x==="SELECTED").length;
 let channel_state=ambiguous||n>1||states.some(x=>["CONFLICT","UNKNOWN"].includes(x))?"UNCERTAIN":n?"SELECTED":states.some(x=>["AVAILABLE","UNSELECTED"].includes(x))?"OFFERED":"NONE";
 let out={...b,channel_state,relation_state:foreign?"UNKNOWN":b.relation_state,evidence_counts:{...b.evidence_counts,route:states.length},payment_clearance:false,review_required:true};
 return audit?{out,options}:out;
};