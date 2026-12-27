"use strict";
// Input is pre-redacted synthetic OCR. Internal option labels for audit only.
const aliases={wechat:"微信支付|微信|wechatpay|wechat",alipay:"支付宝|alipay",unionpay:"银联云闪付|云闪付|银联|unionpay",applepay:"applepay|苹果支付",googlepay:"googlepay|谷歌支付",paypal:"paypal",card:"银行卡|信用卡|借记卡|creditcard|debitcard|visa|mastercard|bankcard|card",other:"银行转账|数字人民币|银行汇款|扫码支付|banktransfer"};
const re=new RegExp(Object.values(aliases).join("|"),"g");
function classify(t){
 let found=new Set;
 if(/冲突|矛盾|conflict/.test(t))return "CONFLICT";
 if(/断裂|不完整|缺字|遮挡|遮盖|缺失|看不清|不清|难辨|残缺|不可辨|无法|不明|未知|待定|无法|待核|待确认|模糊|未确定|不确定|疑似|未确认|unknown|unclear|pending|\?/.test(t))return "UNKNOWN";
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
 if(/archive|earlierorder|prior|旧交易|历史|旧单|旧订单|过往|往期|上次|上笔|上一|前次|前一笔|之前订单|他单|另一订单|另一笔|另一单|其他订单|已关闭订单|previous|historical|priororder|oldorder|otherorder|pastorder|history/.test(x)){
 past=!/结束|end/.test(x);continue}
 if(/本次|本单|本笔|本期|此次|当次|当前|现单|新订单|新单|此单|current|checkout|现在/.test(x))past=false;
 if(!past&&!/广告|示例|推广|教程|宣传|优惠券|advert/.test(x))lines.push(x);
 }
 return lines;
}

function entities(lines){
 let ct=new Set,py=new Set,bad=false,agency=false,pending=null;
 for(let x of lines){
 if(/代收|代为收取|受托收|collectonbehalf/.test(x)&&!/不代收|未代收|无代收/.test(x))agency=true;
 let label=x.split(/[:=→]/)[0],c=/合同|签约|协议|合约|服务提供|服务方|服务主体|服务商|contract/.test(label),p=/收款|收钱|资金接收|结算商户|入账方|款项接收|payee/.test(label);
 if(/同单.*冲突|主体冲突|名称矛盾/.test(x))bad=true;
 if(c&&p){bad=true;continue}
 let bucket=c?ct:p?py:pending;
 if(!bucket)continue;
 let value=c||p?x.split(/[:=→]/).slice(1).join(""):x;
 if(!value){if(pending)bad=true;pending=bucket;continue}
 pending=null;
 if(!/^[a-z0-9一-龥·()&-]{2,60}(公司|企业|中心|商行|工作室|合作社|ltd|inc|llc)$/.test(value)||/缺|遮|不明|未知|裁|不可读|无法|残|不清|未显示|待确认/.test(value))bad=true;
 else bucket.add(value)
 }
 let relation_state="UNKNOWN";
 if(!bad&&!pending&&ct.size===1&&py.size===1){
 let same=[...ct][0]===[...py][0];
 relation_state=agency?(same?"UNKNOWN":"THIRD_PARTY_CLAIM"):same?"DISPLAY_MATCH":"DISPLAY_MISMATCH";
 }
 return {relation_state,contract:ct.size,payee:py.size}
}
module.exports=function(raw,base,f25,f26){
 let original=base(raw),lines=current(raw),s=lines.join("\n"),isolated=base(s),e=entities(lines);
 let clean=lines.filter(x=>!/合同|收款|签约|协议|隐私|卡号|个人|手机|验证码|账号|身份证/.test(x)).map(x=>x.replace(/未执行付款|未付款|未支付|尚未付|待付款|支付成功|已付款|已支付|付款成功/g,"")).join("\n");
 let a=f25(clean,isolated,true),b=f26(clean,isolated,true),opts={...a.options,...b.options};
 let states=Object.values(opts),z=isolated.channel_state;
 let conflict=states.includes("CONFLICT")||states.filter(v=>v==="SELECTED").length>1||/矛盾|冲突|无法判断|无法辨|遮挡|遮盖|断裂|不明|未知|残缺|看不清|不确定|unclear|unknown/.test(clean);
 if(conflict)z="UNCERTAIN";
 else if(states.length&&states.every(v=>v==="DISABLED"))z="NONE";
 else if(states.includes("SELECTED"))z="SELECTED";
 else if(states.some(v=>["AVAILABLE","UNSELECTED"].includes(v))&&!/已选|已勾|☑|✓|●/.test(clean))z="OFFERED";
 else if(z==="SELECTED"&&/禁用|不支持|不可用|停用|disabled|unavailable/.test(clean))z="UNCERTAIN";
 let execution=f26(s,isolated).execution;
 if(/notbeenpaid|尚未扣款|尚未付款/.test(s)&&execution==="UNKNOWN")execution="NOT_PAID";
 let out={...isolated,channel_state:z,relation_state:e.relation_state,execution,privacy_flag:original.privacy_flag,privacy_state:original.privacy_state,evidence_counts:{contract:e.contract,payee:e.payee,route:states.length},payment_clearance:false,review_required:true};
 return {original,isolated,guard:{...isolated,channel_state:z},out};
};