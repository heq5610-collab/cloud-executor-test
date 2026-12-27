"use strict";
// Input is pre-redacted synthetic OCR. Internal option labels for audit only.
const aliases={wechat:"微信支付|微信|wechatpay|wechat",alipay:"支付宝|alipay",unionpay:"银联云闪付|云闪付|银联|unionpay",applepay:"applepay|苹果支付",googlepay:"googlepay|谷歌支付",paypal:"paypal",card:"银行卡|信用卡|借记卡|creditcard|debitcard|visa|mastercard|bankcard|card",other:"银行转账|数字人民币|银行汇款|扫码支付|banktransfer"};
const re=new RegExp(Object.values(aliases).join("|"),"g");
function classify(t){
 let found=new Set;
 if(/冲突|矛盾|conflict/.test(t))return "CONFLICT";
 if(/遮挡|遮盖|缺失|看不清|不清|难辨|残缺|不可辨|无法|不明|未知|待定|无法|待核|待确认|模糊|未确定|不确定|疑似|未确认|unknown|unclear|pending|\?/.test(t))return "UNKNOWN";
 for(let [k,r] of [
 ["DISABLED",/未开放|不允许|不可点击|已下架|未启用|不可选|不可用|不支持|禁用|停用|关闭|灰显|暂停|不提供|不能|不可使用|失效|禁止|维护|暂缺|unavailable|disabled|notavailable|notsupported|notaccepted/],
 ["UNSELECTED",/未被?勾选|未选择?|未选中|未勾|未打勾|取消勾选|取消选择|未开启选择|□|☐|○|◯|\[\]|\(\)|notselected|unselected|unchecked/],
 ["SELECTED",/当前选择|选用|勾选了|默认选中|已选中?|已勾选?|已选择|已确定|选定|选中|当前选择|当前使用|本次使用|指定|改选为|切换至|✓|✔|☑|✅|●|\[x\]|\(x\)|selected|checked/],
 ["AVAILABLE",/可以用|备选项|包括|供选择|可供|任选|可用|可选|支持|提供|允许|备选|请选择|available|accepted|options|choose/]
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

function current(raw){
 let past=false,lines=[];
 for(let x of raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,"").split(/\n|[;。|]|(?=【当前|【本单|【历史)/)){
 if(!x)continue;
 if(/历史|旧单|旧订单|过往|往期|上次|上笔|上一|前次|前一笔|之前订单|他单|另一|其他订单|已关闭订单|previous|historical|priororder|oldorder|otherorder|pastorder|history/.test(x)){
 past=!/结束|end/.test(x);continue}
 if(/本次|本单|本笔|本期|此次|当次|当前|现单|新订单|新单|此单|current|checkout|现在/.test(x))past=false;
 if(!past&&!/广告|示例|推广|教程|宣传|优惠券|advert/.test(x))lines.push(x);
 }
 return lines;
}
module.exports=function(raw,b,audit=false){
 let lines=current(raw),s=lines.join("\n"),options={},contract=new Set,payee=new Set,head="",doubt=false;
 let negative=/未(?:实际|执行|完成|发起|确认|成功|进行|提交|发生|曾|真实|正式)?(?:支付|付款|扣款)|待支付|待付款|尚未付|未付清|未扣费|支付失败|付款失败|未付款|notpaid|unpaid|pendingpayment/;
 let positive=/已付款|已支付|已扣款|支付成功|付款成功|扣款成功|已完成付款|已完成支付|paymentsuccessful|paymentcompleted|status:paid/;
 let execution=negative.test(s)===positive.test(s)?"UNKNOWN":negative.test(s)?"NOT_PAID":"PAID";
 for(let line of lines){
 let role=/合同|签约|协议|服务提供|服务方|服务主体|contract|服务商|运营主体/.test(line),recv=/收款|收钱|收单商户|结算商户|payee|收款人|入账方/.test(line);
 if(role||recv){
 let name=line.split(/[:=→]/).pop().replace(/^[【\[]|[】\]]$/g,"");
 if(name!==line&&!/待核|未知|未显示|缺失|遮|不明|未提供|无法|未披露|隐藏|暂无|不可见|未见|未列|未展示|未填写|未载|不详|漏失|^无$|unknown|[?*□]/.test(name)&&name.length>=2&&name.length<65&&role!==recv)(role?contract:payee).add(name);
 continue}
 if(/卡号|手机|隐私|身份证|账号|密码|个人信息|验证码/.test(line))continue;
 line=line.replace(new RegExp(negative.source+"|"+positive.source,"g"),"").replace(/\(\)/g,"");
 if(!line.match(re)){
 if(/方式|渠道|选项|工具|options|methods/.test(line)){head=line;if(/不明|未知|遮|无法|缺失/.test(line))doubt=true}
 continue}
 let group=line.split(/[,、/或与及+]|(?=[☑☐□○●✓✔✅])/).filter(Boolean);
 let common=/可用|可选|支持|包括|任选|备选|选项|请选择|available|options/.test(group[0])&&!/不支持|不可|禁用/.test(group[0])?"AVAILABLE":classify(head);
 for(let part of group){
 let list=[...part.matchAll(re)];
 if(!list.length){if(classify(part)!=="UNKNOWN")common=classify(part);continue}
 for(let i=0;i<list.length;i++){
 let p=list[i],key=Object.keys(aliases).find(k=>aliases[k].split("|").includes(p[0]));
 let left=i?"":part.slice(0,p.index),right=part.slice(p.index+p[0].length,list[i+1]?.index);
 let t=left+right,v=classify(t);
 if(v==="UNKNOWN"&&!/未知|待定|遮|不清|模糊|不明|待确认|不确定|无法|残缺|疑似|unknown|\?/.test(t)){
 if(common!=="UNKNOWN")v=common;
 else if(list.length===1&&/付款方式|支付方式|支付渠道|付款渠道|本单使用|结算工具|支付工具|当前.*支付|本次.*支付|当前.*使用|paymentmethod|本单采用/.test(t+head))v="SELECTED";
 }
 if(/现已|最新状态|切换至|改为/.test(part))delete options[key];
 options[key]=merge([options[key],v].filter(Boolean))
 }}
 head="";
 }
 let a=Object.values(options),n=a.filter(x=>x==="SELECTED").length;
 let channel_state=doubt||n>1||a.some(x=>["CONFLICT","UNKNOWN"].includes(x))?"UNCERTAIN":n?"SELECTED":a.some(x=>["AVAILABLE","UNSELECTED"].includes(x))?"OFFERED":"NONE";
 let relation_state=contract.size===1&&payee.size===1&&!/代收|受托|第三方|不同订单/.test(s)?([...contract][0]===[...payee][0]?"DISPLAY_MATCH":"DISPLAY_MISMATCH"):"UNKNOWN";
 let out={...b,execution,relation_state,channel_state,evidence_counts:{contract:contract.size,payee:payee.size,route:a.length},payment_clearance:false,review_required:true};
 if(/隐私|个人资料|个人信息|敏感|个□/.test(raw)&&/遮|不清|无法|残缺|不全|不明|未知/.test(raw)&&!b.privacy_flag)out.privacy_state="UNKNOWN";
 return audit?{out,options}:out;
};