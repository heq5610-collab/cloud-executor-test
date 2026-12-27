"use strict";
function current(raw){
 let past=false,lines=[];
 for(let x of raw.normalize("NFKC").toLowerCase().replace(/[ \t]/g,"").split(/\n|[;。|]|(?=【当前|【本单|【历史)/)){
 if(!x)continue;
 if(/archived|archival|olderorder|historic|archive|earlierorder|prior|旧交易|历史|旧单|旧订单|过往|往期|上次|上笔|上一|前次|前一笔|之前订单|他单|另一订单|另一笔|另一单|其他订单|已关闭订单|previous|historical|priororder|oldorder|otherorder|pastorder|history/.test(x)){
 past=!/结束|end/.test(x);continue}
 if(/本次|本单|本笔|本期|此次|当次|当前|现单|新订单|新单|此单|current|checkout|现在/.test(x))past=false;
 if(!past&&!/广告|示例|推广|教程|宣传|优惠券|advert/.test(x))lines.push(x);
 }
 return lines;
}

function entities(lines){
 let ct=new Set,py=new Set,bad=false,agency=false,pending=null;
 for(let x of lines){
 if(/代收|代为收取|受托收|collectonbehalf|onbehalfof|thirdpartycollect|collectionagent/.test(x)&&!/不代收|未代收|无代收/.test(x))agency=true;
 if(/声称|声明|代收|授权|onbehalf|claim|authoriz/.test(x)&&!x.includes(":"))continue;
 let label=x.split(/[:=→]/)[0],c=/合同|签约|协议|合约|服务提供|服务方|服务主体|服务商|contract|serviceprovider|provider|agreement|supplier|serviceentity|seller/.test(label),p=/收款|收钱|资金接收|结算商户|入账方|款项接收|payee|receiv|recipient|beneficiary|collector|paymentmerchant|fundsaccept|资金接收|款项接收/.test(label);
 if(/同单.*冲突|主体冲突|名称矛盾/.test(x))bad=true;
 if(c&&p){bad=true;continue}
 let bucket=c?ct:p?py:pending;
 if(!bucket)continue;
 let value=c||p?x.split(/[:=→]/).slice(1).join(""):x;
 value=value.replace(/[.,]/g,'');if(!value){if(pending)bad=true;pending=bucket;continue}
 pending=null;
 if(!/^[a-z0-9一-龥·()&-]{2,60}(公司|企业|中心|商行|工作室|合作社|ltd|inc|llc|limited|corp|plc|corporation)$/.test(value)||/redacted|cropped|unknown|missing|unreadable|缺|遮|不明|未知|裁|不可读|无法|残|不清|未显示|待确认/.test(value))bad=true;
 else bucket.add(value)
 }
 let relation_state="UNKNOWN";
 if(!bad&&!pending&&ct.size===1&&py.size===1){
 let same=[...ct][0]===[...py][0];
 relation_state=agency?(same?"UNKNOWN":"THIRD_PARTY_CLAIM"):same?"DISPLAY_MATCH":"DISPLAY_MISMATCH";
 }
 return {relation_state,contract:ct.size,payee:py.size}
}

module.exports=function(raw,base,f25,f26,f27){
 const lines=current(raw),route=[],parties=[],privacy=[],result=[];
 const provider=/微信|支付宝|云闪付|银联|银行|信用卡|借记卡|applepay|googlepay|paypal|wechat|alipay|unionpay|card|visa|mastercard/;
 const damaged=/缺损|缺失|残|遮|断裂|不全|不清|不可辨|裁切|无法|不能确认|看不出|模糊|未知|冲突|矛盾|待核|不明|不确定|unclear|unknown|obscured|cropped|illegible|conflict|unreadable|missing|\?/;
 for(let x of lines){
 let label=x.split(/[:=]/)[0];
 if(/私人|个人|隐私|身份|验证码|手机号|敏感|卡号|邮箱|住址|privacy|personal|private|phone|email|accountnumber|idnumber/.test(label)){privacy.push(x);continue}
 if(/合同|协议|主体|收款|签约|公司|企业|代收|授权|资金接收|服务方|contract|receiv|provider|payee|recipient|beneficiary|supplier|collect|agreement|merchant|onbehalf|authoriz/.test(label)&&!/支付渠道|付款方式/.test(label)){parties.push(x);continue}
 if(/结果|付款状态|执行|实付|交易状态|订单状态|支付状态|扣款|付款成功|支付成功|已(?:经)?付款|未付款|未支付|paid|execution|paymentstatus|outcome|transactionstatus|paymentresult/.test(x)){
 result.push(x);
 if(!provider.test(x))continue;
 x=x.replace(/尚未支付|未付款|已付款|尚未付款|未执行付款|支付成功|付款成功|已支付|未支付|未扣款|unpaid|notpaid|paid/g,"");
 }
 if(provider.test(x)||/渠道|付款方式|支付方式|支付工具|选项|结算工具|paymentmethod|route|option|channel/.test(x))route.push(x);
 else if(/公司|企业|ltd|llc|limited|inc/.test(x))parties.push(x);
 }
 const e=entities(parties),t=route.join("\n"),g=f27(t,base,f25,f26).out;
 let z=g.channel_state;
 if(!t)z="NONE";
 else if(damaged.test(t))z="UNCERTAIN";
 else if(provider.test(t)&&!/已选|☑|✔|✓|●|已勾|selected|指定|已选中/.test(t)&&/可选|可用|备选|任选|未选|可供|支持|available|options|choose/.test(t)&&!/不支持|不可用|禁用|停用|disabled|unavailable/.test(t))z="OFFERED";
 let paid=false,unpaid=false;
 for(let x of result){
 if(damaged.test(x))continue;
 if(/未付|未支付|未.*扣款|待付款|待支付|未完成|失败|未执行|unpaid|not.*paid|pending|failed/.test(x))unpaid=true;
 else if(/已经付款|已付款|已支付|已经支付|已扣款|支付成功|付款成功|扣款成功|已完成|paid|success|completed/.test(x))paid=true;
 }
 let p=base(privacy.join("\n")),privacy_state=p.privacy_state;
 if(!p.privacy_flag&&privacy.some(x=>damaged.test(x)||/不完整|盖住/.test(x)))privacy_state="UNKNOWN";
 return {...g,channel_state:z,relation_state:e.relation_state,execution:paid===unpaid?"UNKNOWN":paid?"PAID":"NOT_PAID",privacy_state,privacy_flag:p.privacy_flag,evidence_counts:{...g.evidence_counts,contract:e.contract,payee:e.payee},review_required:true,payment_clearance:false};
};