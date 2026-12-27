(function(root,factory){const a=factory();if(typeof module==="object"&&module.exports)module.exports=a;else root.R18Semantic=a;})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
// Frozen semantic protocol: SELECTED = a route explicitly displayed as current/specified,
// OFFERED = available, not selected; UNCERTAIN = unresolved/contradictory; NONE = no positive route evidence.
// Display match/mismatch and third-party claim are not external identity or authorization verification.
// Output is fixed enum/boolean only; no raw text, entity identifiers, provider names, or original pixels.
const C_LABEL="(?:支付渠道|付款渠道|支付通道|付款通道|支付方式|付款方式|支付平台|付款平台|结算渠道|结算方式|收款渠道|付款途径|支付途径)";
const P_SRC="(?:微信支付|微信|wechatpay|weixinpay|支付宝|alipay|银联(?:支付)?|中国银联|unionpay|云闪付|cloudquickpass|applepay|paypal|银行卡(?:支付)?|银行转账|网银(?:支付)?|借记卡|信用卡|扫码支付|二维码支付|现金(?:支付)?|数字人民币|平台余额|账户余额|余额支付|电子钱包|快捷支付)";
const providers=new Map([["微信支付","wechat"],["微信","wechat"],["wechatpay","wechat"],["weixinpay","wechat"],["支付宝","alipay"],["alipay","alipay"],["银联","unionpay"],["银联支付","unionpay"],["中国银联","unionpay"],["unionpay","unionpay"],["云闪付","cloud"],["cloudquickpass","cloud"],["applepay","apple"],["paypal","paypal"],["银行卡","card"],["银行卡支付","card"],["银行转账","transfer"],["网银","onlinebank"],["网银支付","onlinebank"],["借记卡","debit"],["信用卡","credit"],["扫码支付","scan"],["二维码支付","scan"],["现金","cash"],["现金支付","cash"],["数字人民币","ecny"],["平台余额","balance"],["账户余额","balance"],["余额支付","balance"],["电子钱包","wallet"],["快捷支付","quick"]]);
const pExact=new RegExp("^"+P_SRC+"$","iu");
const cLabel=new RegExp(C_LABEL,"u");
const privateRE=/手机号|手机号码|联系电话|联系(?:方式|电话)|电话(?:号码)?|身份证|证件号|护照号|真实姓名|个人姓名|姓名|付款人(?:姓名)?|(?:个人|私人)收款人|收款人姓名|订单(?:编号|号)|交易(?:编号|号)|流水号|支付单号|账号|帐号|账户号|银行卡号|银行卡尾号|卡号|银行账号|微信号|邮箱|电子邮件|收货地址|住址|地址|验证码|密码|二维码(?!支付)|扫码链接|链接|https?:|www\.|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:\d[ \t·-]?){6,}/iu;
const formatRE=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Cf}/u;
const noSupport=/不支持|不接受|不可用|无法使用|禁止|禁用|已关闭|拒绝|不得使用|无此渠道|不提供|未开通|不能使用|不可以使用|不允许使用|不适用/u;
const uncertainty=/未知|不明|待定|待确认|未确认|无法确认|未识别|疑似|可能|不确定|不详|识别失败|看不清|无法识别|模糊|未显示|未填写|待核实|不一致|冲突|未确定|未选择|尚未选择|未选|请选择/u;
const noncurrent=/示例|例子|例如|广告|推广|教程|演示|模拟|历史记录|历史订单|上次付款|上次支付|上次使用|过去使用|仅供参考|仅供展示|品牌宣传|客服头像|测试图标|文档样例/u;
const offerWords=/可选|备选|支持|接受|提供|请选择|可使用|可用|可通过|可选择|任选|可采用|付款选项|支付选项|支付选单|付款选单|支付方式列表|付款方式列表|渠道列表|可支付|可付款/u;
const selectedWords=/当前|已选|已选择|选中|实际|指定|本次|此次|本单|本订单|默认选中|正在使用|将使用|选择了|已确定|确认使用/u;
const cExact=new RegExp("^(?:(?:当前|已选|已选择|选中|实际|指定|本次|此次|本单|本订单|默认|默认选中|已确定|已确认)的?)?"+C_LABEL+"(?:为|是|[:=|])?(.*)$","u");
const company=/^[\p{Script=Han}A-Za-z0-9()·-]{2,70}(?:有限责任公司|股份有限公司|有限公司|公司|商行|工作室|服务中心|中心|商店|门店|经营部|合作社|商户|企业|店)$/u;
const contractLabel=/^(?:(?:会员|服务|交易|订单|本次)?合同(?:签约|服务)?主体|合同签约方|合同方|签约主体|签约方|会员合同方|服务合同方|合同主体名称|协议主体|服务协议主体)(?:名称)?(?:[:=|]|为|是)(.+)$/u;
const payeeLabel=/^(?:(?:实际|本次|当前|页面显示|付款页面显示|支付页面显示)?收款(?:主体|方|商户|单位|公司|机构)|实际收款名称|收款主体名称|收款商户名称|收款方名称|收款单位名称|收款名称|收款人(?:名称)?)(?:[:=|]|为|是)(.+)$/u;
const third=/第三方(?:支付机构)?代收|委托(?:第三方)?代收|委托.{0,35}收款|授权.{0,35}代收|授权.{0,35}收款|受托.{0,35}代收|代为收款|代收授权|代收方|代收款|代收服务|受托收款/u;
const thirdNeg=/未经授权|没有授权|未授权|无授权|未获授权|无代收|不代收|禁止代收|拒绝代收|代收不明|授权未知|待核实|待确认|未确认|不确定|疑似|可能|声称不/u;
function normalize(x) {return x.normalize("NFKC").replace(/[寶銀聯閃擇選當實這條歧會簽約體賬戶戶業]/g,c=>({"寶":"宝","銀":"银","聯":"联","閃":"闪","擇":"择","選":"选","當":"当","實":"实","這":"这","條":"条","歧":"歧","會":"会","簽":"签","約":"约","體":"体","賬":"账","戶":"户","業":"业"}[c]||c)).replace(/[ \t\u00a0\u3000]+/g,"").trim();}
function providerList(s){
 let t=s.replace(/^(?:为|是|[:=|]|使用|通过|采用|选择|选中|目前使用|当前使用|默认选中)+/u,"").replace(/(?:付款|收款|结算|方式|渠道|通道|平台)$/u,"").replace(/[。.!！]$/u,"");
 if(pExact.test(t))return [providers.get(t.toLowerCase())];
 const parts=t.split(/[/、,，或及和与+&]+/u);
 if(parts.length>=2&&parts.length<=8&&parts.every(x=>pExact.test(x)))return [...new Set(parts.map(x=>providers.get(x.toLowerCase())))];return [];
}
function mentions(s){const p=new RegExp(P_SRC,"giu");return [...new Set([...s.matchAll(p)].map(m=>providers.get(m[0].toLowerCase())).filter(Boolean))];}
function output(c="UNCERTAIN",r="UNKNOWN",p=false){return Object.freeze({channel_state:c,relation_state:r,privacy_flag:p,status:"UNKNOWN REVIEW",review_required:true,payment_clearance:false});}
function extract(raw){
 if(typeof raw!=="string"||!raw.trim()||raw.length>16000)return output();
 let lines;try{lines=raw.normalize("NFKC").split(/\r\n|\r|\n/);}catch(_){return output();}
 if(lines.length>400)return output();
 const sel=new Set(),off=new Set(),denied=new Set(),contracts=new Set(),payees=new Set();let privacy=privateRE.test(raw),u=false,relBad=false,claim=false,claimBad=false;
 const rows=[];
 for(const x of lines){for(const f of x.split(/[;；]/u)){const s=normalize(f);if(s)rows.push({s,unsafe:formatRE.test(f)||s.length>220,private:privateRE.test(f)||privateRE.test(s)});}}
 for(let i=0;i<rows.length;i++){
  let {s,unsafe,private:priv}=rows[i];privacy=privacy||priv;
  if(unsafe){if(cLabel.test(s)||mentions(s).length||/支付|付款/u.test(s))u=true;if(/主体|签约|收款方|合同方/u.test(s))relBad=true;continue;}
  if(priv){if(cLabel.test(s)||/已选|选中/u.test(s))u=true; if(/收款主体|合同主体|签约主体/u.test(s))relBad=true;continue;}
  if(noncurrent.test(s)&&!selectedWords.test(s))continue;
  // Join only a bounded incomplete explicit label with adjacent bare provider.
  const partial=cExact.exec(s),next=rows[i+1];
  if(partial&&next&&!next.unsafe&&!next.private&&s.length<=32&&next.s.length<=28){
   if(!partial[1]&&providerList(next.s).length===1){s+=next.s;i++;}
   else if(!providerList(partial[1]).length&&providerList(partial[1]+next.s).length===1){s+=next.s;i++;}
  }
  const c=contractLabel.exec(s),p=payeeLabel.exec(s);
  if(c){const name=c[1];if(company.test(name)&&!uncertainty.test(name))contracts.add(name);else relBad=true;continue;}
  if(p){const name=p[1];if(company.test(name)&&!uncertainty.test(name))payees.add(name);else {relBad=true;privacy=privacy||/^收款人/u.test(s);}continue;}
  if(third.test(s)){if(thirdNeg.test(s))claimBad=true;else claim=true;}
  if(thirdNeg.test(s)&&/代收|授权|受托|委托/u.test(s))claimBad=true;
  const ids=mentions(s);
  const linked=cLabel.test(s)||/支付|付款|结算|转账|收款渠道/u.test(s)||selectedWords.test(s)||offerWords.test(s);
  if(!linked)continue;
  if(noSupport.test(s)){ids.forEach(x=>denied.add(x));continue;}
  const f=cExact.exec(s);
  const offer=offerWords.test(s)&&!(/已选择|已选中|已选|选中|当前使用|本次使用/u.test(s));
  if(offer&&ids.length){
   if(/疑似|不确定|可能|未确认|未知|冲突/u.test(s)){u=true;continue;}
   ids.forEach(x=>off.add(x));continue;
  }
  if(uncertainty.test(s)){if(/未选|尚未选择|请选择/u.test(s)&&off.size)continue;u=true;continue;}
  if(f){
   const val=f[1],ids2=providerList(val);
   if(ids2.length===1){sel.add(ids2[0]);continue;}
   if(ids2.length>1){if(selectedWords.test(s))u=true;else ids2.forEach(x=>off.add(x));continue;}
   if(!val||val.length<=100)u=true;
   continue;
  }
  // Positive route words must be coupled to current or availability grammar.
  if(selectedWords.test(s)&&ids.length===1&&!/或|任选|可选|备选/u.test(s)){sel.add(ids[0]);continue;}
  if(offerWords.test(s)&&ids.length){ids.forEach(x=>off.add(x));continue;}
  if(/^(?:使用|通过|采用)(?:微信支付|支付宝|银联|云闪付|银行卡|银行转账|网银|扫码支付|现金)(?:付款|支付|结算)$/u.test(s)&&ids.length===1){sel.add(ids[0]);continue;}
  if(cLabel.test(s)||/^(?:支付|付款)渠[道遣]|^(?:支付|付款)方[式武]/u.test(s))u=true;
 }
 let cs="NONE";
 if(sel.size>1||[...sel].some(x=>denied.has(x))||u)cs="UNCERTAIN";
 else if(sel.size===1)cs="SELECTED";
 else if([...off].some(x=>!denied.has(x)))cs="OFFERED";
 let rs="UNKNOWN";
 if(!relBad&&contracts.size===1&&payees.size===1&&!claimBad){
  const a=[...contracts][0],b=[...payees][0];
  if(claim&&a!==b)rs="THIRD_PARTY_CLAIM";else if(!claim)rs=a===b?"DISPLAY_MATCH":"DISPLAY_MISMATCH";
 }
 return output(cs,rs,privacy);
}
return Object.freeze({extract});
});
