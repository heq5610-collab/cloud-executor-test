(function(root,factory){const a=factory();if(typeof module==="object"&&module.exports)module.exports=a;else root.R19Conflict=a;})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
// Frozen semantics: evidence displayed on a page only, never external identity, transaction, or authority proof.
const channelLabel="(?:支付渠道|付款渠道|支付通道|付款通道|支付方式|付款方式|支付平台|付款平台|结算渠道|结算方式|付款途径|支付途径|收款渠道|paymentmethod(?:s|\\(s\\))?|paymentchannel|paymentoption(?:s)?|checkoutmethod)";
const cLabel=new RegExp(channelLabel,"iu");
const routes=[
 ["微信支付","wechat"],["微信","wechat"],["wechatpay","wechat"],["wechat","wechat"],["weixinpay","wechat"],
 ["支付宝","alipay"],["alipay","alipay"],["银联支付","unionpay"],["中国银联","unionpay"],["银联","unionpay"],["unionpay","unionpay"],["云闪付","cloud"],["cloudquickpass","cloud"],
 ["applepay","apple"],["paypal","paypal"],["银行卡支付","card"],["银行卡","card"],["银行卡快捷支付","card"],["银行转账","transfer"],["转账","transfer"],["banktransfer","transfer"],["网银支付","onlinebank"],["网银","onlinebank"],["借记卡","debit"],["信用卡","credit"],["扫码支付","scan"],["二维码支付","scan"],["现金支付","cash"],["现金","cash"],["数字人民币","ecny"],["平台余额","balance"],["账户余额","balance"],["余额支付","balance"],["电子钱包","wallet"],["快捷支付","quick"],["googleplaybilling","googleplay"],["googleplay","googleplay"],["appstorebilling","appstore"],["appstore","appstore"],["visa","visa"],["mastercard","mastercard"],["bankcard","card"],["card","card"],["creditcard","credit"],["debitcard","debit"]
];
const routeMap=new Map(routes),rp=routes.map(x=>x[0]).sort((a,b)=>b.length-a.length).map(x=>/[a-z]/i.test(x)?'(?<![a-z0-9])'+x+'(?![a-z0-9])':x).join("|");
const routeRE=new RegExp(rp,"giu");
const norm=x=>x.normalize("NFKC").replace(/[寶銀聯閃擇選當實這條會簽約體賬戶業為與後僅額轉帳認現開關幣掃碼權託無個顯錄]/g,c=>({"寶":"宝","銀":"银","聯":"联","閃":"闪","擇":"择","選":"选","當":"当","實":"实","這":"这","條":"条","會":"会","簽":"签","約":"约","體":"体","賬":"账","戶":"户","業":"业","為":"为","與":"与","後":"后","僅":"仅","額":"额","轉":"转","帳":"账","認":"认","現":"现","開":"开","關":"关","幣":"币","掃":"扫","碼":"码","權":"权","託":"托","無":"无","個":"个","顯":"显","錄":"录"}[c]||c)).replace(/[ \t\u00a0\u3000]+/g,"").trim().toLowerCase();
const badFormat=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Cf}/u;
const privacyLabel="(?:手机(?:号码|号)?|手机号|电话号码|联系电话|联系方式|电话|身份证(?:号|号码)?|证件(?:编号|号|号码)|护照(?:号|号码)|真实姓名|个人姓名|姓名|付款人(?:姓名)?|个人收款人|私人收款人|收款人姓名|收件人姓名|收件人|订单(?:编号|号|流水号)|交易(?:编号|号|口令|密码|流水号)|流水号|支付单号|账号|帐号|账户(?:名|名称|编号|号)|银行卡(?:号|尾号|后四位)|卡号|银行账号|账户密码|微信号|邮箱|电子邮件|收货地址|住址|地址|验证码|登录密码|密码|支付密码|二维码(?!支付)|扫码链接|链接|account(?:name|number|id)|transaction(?:id|code|pin)|phone(?:number)?|email|password|otp|cardnumber|orderid)";
const privacyField=new RegExp(privacyLabel+"(?:[:=]|为|是)(?:[^\\n;；|]+)?","iu");
const privCue=new RegExp(privacyLabel,"iu");
const privValue=/(?:\d[ \t·-]?){7,}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|https?:\/\/|www\./iu;
const privacyUnknown=/隐私(?:字段|信息|内容)?(?:不明|未知|缺失|待核实|无法识别|识别失败|不确定)|(?:账号|账户|姓名|证件|联系方式|个人信息)(?:字段)?(?:字迹不清|标签不清|疑似|无法辨识|不明|未显示|可能存在)|(?:部分|局部|下方|右侧|上方)(?:内容|字段|文字)(?:裁切|截断|未显示|看不清|模糊)|截图(?:裁切|截断|不完整)|privacy(?:unknown|unclear)|redactedfield(?:unknown|unreadable)/iu;
const deny=/不支持|不接受|不可(?:用|通过|使用)|不能(?:使用|通过|支付|付款)|无法使用|无法通过|不提供|未开通|不允许|禁止|禁用|关闭该|拒绝|无此渠道|并非|不是.{0,24}(?:方式|渠道|选项)|不用于|未用于|不适用|不作为|仅用于.{0,15}(?:宣传|广告|优惠)|not(?:available|supported|accepted|used|a(?:payment|checkout))|unsupported|unavailable|disabled|cannot(?:pay|use)/iu;
const context=/广告|宣传|推广|优惠图标|优惠海报|教程|示例|例子|演示|样例|历史(?:订单|记录|支付|付款|渠道)?|上(?:一笔|次)(?:订单|支付|付款|使用)?|曾经|过去|仅供(?:参考|展示)|仅展示品牌|logo展示|客服头像|测试图标|not(?:current|actual)|history|historical|previous(?:payment|method|order)?|advertis|example|demo|promotion/iu;
const uncertain=/未知|不明|待定|待确认|未确认|无法确认|未识别|疑似|可能|不确定|不详|识别失败|看不清|无法识别|模糊|字迹重叠|字迹不清|图标不清|未显示|未填写|待核实|未确定|冲突|不一致|unclear|unknown|pending|unconfirmed|uncertain|ambiguous|notconfirmed|tbd|[?？]/iu;
const offered=/可选|备选|候选|支持|接受|提供|请选择|可使用|可用|可通过|可选择|任选|可采用|付款选项|支付选项|选单|方式列表|渠道列表|可支付|可付款|available|supported|optional|options?|choose|selectone|unselected|notselected|未勾选|未选(?!中)|未选中/iu;
const selected=/^((?:本次|此次|当前|实际|指定|本单|本订单|已选(?:中|择)?|已勾选|已确认|选中|选择了|默认选中|确认使用|正在使用|将使用|selected|chosen|current|selectedmethod|selectedpaymentmethod)(?:的)?)/iu;
const selectionMark=/^(?:☑|✓|✔|✅|\[x\]|\[√\]|已选(?:中|择)?[:=]?|已勾选[:=]?)/iu;
const optionMark=/^(?:□|☐|○|\[\s*\]|未选(?:中)?[:=]?|未勾选[:=]?)/iu;
const currentBlock=new RegExp("^(?:(?:本次|此次|当前|实际|指定|本单|本订单|已选(?:中|择)?|已勾选|已确认|选中|默认选中|确认使用|正在使用|selected|chosen|current)(?:的)?){0,3}"+channelLabel+"(?:[:=]|为|是)(.*)$","iu");
const relationRole="(?:(?:会员|服务|交易|订单|本次)?合同(?:签约|服务)?主体(?:名称)?|合同(?:签约|服务|提供)方|合同方|合同甲方(?:\\(服务提供者\\))?|签约(?:主体|方|公司|单位|机构)(?:名称)?|(?:会员|服务)合同方|协议(?:主体|签约(?:方|公司|主体)|服务方)|服务协议主体|合同主体名称|服务提供者|contract(?:party|entity|provider)|contracting(?:party|company)|(?:另一处|另一个|另处|其他|另一|第二|另|页面显示|付款页面显示|支付页面显示|实际|本次|当前)?收款(?:主体|方|商户|单位|公司|机构|人)(?:名称)?|实际收款名称|收款名称|payee(?:name|entity)?|recipient(?:company|entity|name)?|collecting(?:company|entity|party))";
const roleAny=new RegExp(relationRole,"iu");
const roleField=new RegExp("^("+relationRole+")(?:[:=]|为|是)(.*)$","iu");
const isPayee=/收款|payee|recipient|collecting/iu;
const entity=/^[\p{Script=Han}a-z0-9()·-]{2,90}(?:有限责任公司|股份有限公司|有限公司|公司|商行|工作室|中心|商店|门店|经营部|合作社|商户|企业|店|ltd\.?|limited|inc\.?|llc|corp\.?)$/iu;
const relationConflict=/名称关系无法确认|同名别称.{0,25}(?:未解释|未核实|不明)|别名.{0,25}(?:无法确认|未确认|不明|未核实|未说明)|主体(?:关系)?(?:不明|冲突|不确定|未知|待核实|无法确认)|收款(?:主体|方|人)(?:不明|未知|待定|冲突)|另一处.{0,20}(?:不清|不明|看不清)|(?:关系|身份|名称)(?:存疑|无法判断)|alias(?:unverified|unknown|unresolved)/iu;
const claimRE=/第三方(?:支付机构)?代收|(?:委托|受托|授权).{0,45}(?:收款|代收)|代为收款|代收授权|代收(?:方|款|服务|机构)|(?:声明|声称|宣称|注明|写明|说明|标注)(?:[:=])?.{0,18}代收|(?:代收|收款).{0,20}(?:受托|委托|代为)|collectiononbehalf|collect(?:s|ing)?onbehalfof|authorizedcollection|thirdpartycollection/iu;
const noClaim=/没有第三方代收说明|未见代收说明|无(?:第三方)?代收(?:说明|安排|关系)|不存在代收|不涉及代收|不代收|禁止代收|明确否认代收|no(?:thirdparty)?collection|notcollectingonbehalf/iu;
const claimUnknown=/是否.{0,8}代收.{0,8}(?:未确认|未知|不明|待定|待核实)|(?:可能|疑似|待确认|尚不确定).{0,15}代收|代收关系(?:未知|不明|待确认|不确定)|未经授权|没有授权|未授权|无授权|未获授权|授权已撤销|授权冲突|授权(?:不明|存疑)|(?:未确认|未知|不明)是否(?:代收|授权)/iu;
const cleanVal=x=>x.replace(/^[=:]+|[。.!！]+$/gu,"").replace(/(?:\(已选(?:中)?\)|\(选中\)|\(已勾选\)|\(默认选中\)|\(未选(?:中)?\)|\(可选\)|\(备选\))$/gu,"");
function idsExact(x){
 let v=cleanVal(x).replace(/^(?:使用|采用|通过|选择|为|是)[:=]?/u,"").replace(/(?:作为付款方式|作为支付方式|进行付款|完成付款|付款|结算)$/u,"");
 if(routeMap.has(v))return [routeMap.get(v)];
 const a=v.split(/[/、,，或及和与+&]+|(?:or)(?=[a-z])/u).filter(Boolean);
 if(a.length>1&&a.length<=10&&a.every(x=>routeMap.has(cleanVal(x))))return [...new Set(a.map(x=>routeMap.get(cleanVal(x))))];
 return [];
}
function mentions(s){return [...new Set([...s.matchAll(routeRE)].map(x=>routeMap.get(x[0])).filter(Boolean))];}
function ret(c="UNCERTAIN",r="UNKNOWN",p="UNKNOWN"){return Object.freeze({channel_state:c,relation_state:r,privacy_state:p,privacy_flag:p==="PRESENT",status:"UNKNOWN REVIEW",review_required:true,payment_clearance:false,authorization_status:"UNVERIFIED"});}
function extract(raw){
 if(typeof raw!=="string"||!raw.trim()||raw.length>16000)return ret();
 let original;try{original=raw.normalize("NFKC").split(/\r\n|\r|\n/);}catch(_){return ret();}
 if(original.length>400)return ret();
 let priv="NOT_OBSERVED",privUncertain=false;const rows=[];
 const splitRole=new RegExp("[,，、](?=(?:"+relationRole+"|"+channelLabel+"|当前|本次|实际收款|已选|支持|可选|但|而)[^:：]{0,24}[:=])","giu");
 for(let li=0;li<original.length;li++){
  const line=original[li],n=norm(line);
  if(privacyField.test(n)||privValue.test(line))priv="PRESENT";
  if(privacyUnknown.test(n)||(badFormat.test(line)&&privCue.test(n)))privUncertain=true;
  const parts=n.replace(splitRole,"；").replace(/[,，。](?=(?:但|而)?(?:本次|当前|本单|此次)(?:支付|付款|已选|使用|指定))/gu,"；").split(/[;；|｜]/u);
  for(const part of parts){if(!part)continue;rows.push({s:part.replace(/^(?:但|而)(?=本次|当前|实际|已选)/u,""),line:li,unsafe:badFormat.test(line)||part.length>240,linePrivate:privacyField.test(n)||privValue.test(line),private:privacyField.test(part)||privValue.test(part)});}
 }
 if(priv!=="PRESENT"&&privUncertain)priv="UNKNOWN";
 const selectedSet=new Set(),offeredSet=new Set(),denied=new Set(),contracts=new Set(),payees=new Set();
 let channelUncertain=false,relationBad=false,agency=false,agencyUncertain=false,noAgency=false,selectionPending=false;
 for(let i=0;i<rows.length;i++){
  let {s,unsafe,line,private:privatePart,linePrivate}=rows[i];
  if(unsafe){if(cLabel.test(s)||/付款|支付|渠道|checkout|payment/iu.test(s))channelUncertain=true;if(roleAny.test(s)||claimRE.test(s))relationBad=true;continue;}
  if(privatePart||linePrivate){if(cLabel.test(s)||roleAny.test(s)){if(cLabel.test(s))channelUncertain=true;if(roleAny.test(s))relationBad=true;}continue;}
  if(context.test(s))continue; // History, advertising and examples do not create current evidence.
  if(relationConflict.test(s))relationBad=true;
  let rf=roleField.exec(s);
  if(rf){
   const name=rf[2].replace(/[。.!！]$/u,"");
   if(entity.test(name)&&!uncertain.test(name)&&!/或|别称|等同|代收|受托/u.test(name)){
    (isPayee.test(rf[1])?payees:contracts).add(name);
   }else if(!/^收款人(?:姓名)?$/u.test(rf[1]))relationBad=true;
   else {priv="PRESENT";relationBad=true;}
   continue;
  }
  if(roleAny.test(s)&&/另一|另处|第二|存疑|不明|未知|未确认|未显示/u.test(s))relationBad=true;
  if(noClaim.test(s)){noAgency=true;continue;}
  if(claimUnknown.test(s)){agencyUncertain=true;continue;}
  if(claimRE.test(s)&&!deny.test(s)){agency=true;continue;}
  if(/商户名称|品牌名称|付款人|payer|merchantname/iu.test(s)&&!cLabel.test(s))continue;
  // Join a bare label plus adjacent bare route only when source lines truly neighboring and no private/unsafe content.
  const nxt=rows[i+1];
  if((new RegExp("^(?:(?:当前|本次|实际|指定|可用|可选|支持|available|selected|current))?"+channelLabel+"[:=]$","iu").test(s)||/^(?:已选|选中|已勾选|selectedmethod|selected|availablepaymentmethod\(s\))[:=]$/iu.test(s))&&nxt&&nxt.line===line+1&&!nxt.unsafe&&!nxt.linePrivate&&idsExact(nxt.s).length){s+=nxt.s;i++;}
  const ids=mentions(s);
  if(deny.test(s)){ids.forEach(x=>denied.add(x));continue;}
  const relevant=cLabel.test(s)||/支付|付款|结算|checkout|payment/iu.test(s)||selected.test(s)||selectionMark.test(s)||optionMark.test(s)||offered.test(s);
  if(!relevant)continue;
  if(uncertain.test(s)){channelUncertain=true;continue;}
  if(/尚未选择|未选择|未确定选择|notyetselected|noselection/iu.test(s)){selectionPending=true;continue;}
  if(selectionMark.test(s)){
   const a=idsExact(s.replace(selectionMark,""));if(a.length===1){selectedSet.add(a[0]);continue;}if(ids.length===1&&!/或|备选|可选/u.test(s)){selectedSet.add(ids[0]);continue;}
  }
  if(optionMark.test(s)){const a=idsExact(s.replace(optionMark,""));if(a.length){a.forEach(x=>offeredSet.add(x));continue;}}
  if(/(?:\(已选(?:中)?\)|\(选中\)|\(已勾选\)|\(默认选中\))$/u.test(s)&&ids.length===1){selectedSet.add(ids[0]);continue;}
  if(offered.test(s)&&!/^(?:已选(?:中|择)?|已勾选|选中|selected(?:method|paymentmethod)?|chosen)/iu.test(s)){
   if(ids.length){ids.forEach(x=>offeredSet.add(x));continue;}
   if(cLabel.test(s))selectionPending=true;
   continue;
  }
  const m=currentBlock.exec(s);
  if(m){const a=idsExact(m[1]);if(a.length===1){selectedSet.add(a[0]);continue;}if(a.length>1){if(selected.test(s))channelUncertain=true;else a.forEach(x=>offeredSet.add(x));continue;}channelUncertain=true;continue;}
  const sm=/^(?:(?:本次|此次|当前|本单|实际|指定)(?:指定|选定|已选|采用|使用|通过|付款|支付|结算)?|已选|选中|已勾选|选定|selectedmethod|selected|chosenmethod|chosen|currentmethod)(?:[:=]|为|是)?(.+)$/iu.exec(s);
  if(sm){const a=idsExact(sm[1]);if(a.length===1){selectedSet.add(a[0]);continue;}if(a.length>1){channelUncertain=true;continue;}}
  if(/^(?:使用|通过|采用)(?:微信支付|支付宝|银联|云闪付|银行卡|银行转账|网银|扫码支付|现金)(?:付款|支付|结算)$/u.test(s)&&ids.length===1){selectedSet.add(ids[0]);continue;}
  if(cLabel.test(s)){channelUncertain=true;continue;}
 }
 let cs="NONE";
 if(channelUncertain||selectedSet.size>1||[...selectedSet].some(x=>denied.has(x))||[...offeredSet].some(x=>denied.has(x)))cs="UNCERTAIN";
 else if(selectedSet.size===1)cs="SELECTED";
 else if(offeredSet.size)cs="OFFERED";
 else if(selectionPending)cs="UNCERTAIN";
 let rs="UNKNOWN";
 if(!relationBad&&contracts.size===1&&payees.size===1&&!agencyUncertain&&!(agency&&noAgency)){
  const a=[...contracts][0],b=[...payees][0];
  if(agency&&a!==b)rs="THIRD_PARTY_CLAIM";else if(!agency)rs=a===b?"DISPLAY_MATCH":"DISPLAY_MISMATCH";
 }
 return ret(cs,rs,priv);
}
return Object.freeze({extract});
});
