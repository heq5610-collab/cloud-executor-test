(function(root,factory){let a=factory();if(typeof module==="object"&&module.exports)module.exports=a;else root.R21Evidence=a;})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
// Local structured evidence pipeline, no network/model API. Internal text/span evidence never returned.
// Stage 1: segmentation / scope; Stage 2: compositional role scoring; Stage 3: typed evidence graph;
// Stage 4: conflict arbitration with explicit abstention, and schema-only redaction.
const normalize=x=>x.normalize("NFKC").replace(/[寶銀聯閃擇選當實這條會簽約體賬戶業為與後僅額轉帳認現開關幣掃碼權託無個顯錄隱資訊務應單對銀圖斷區類標註稱說會]/g,c=>({"寶":"宝","銀":"银","聯":"联","閃":"闪","擇":"择","選":"选","當":"当","實":"实","這":"这","條":"条","會":"会","簽":"签","約":"约","體":"体","賬":"账","戶":"户","業":"业","為":"为","與":"与","後":"后","僅":"仅","額":"额","轉":"转","帳":"账","認":"认","現":"现","開":"开","關":"关","幣":"币","掃":"扫","碼":"码","權":"权","託":"托","無":"无","個":"个","顯":"显","錄":"录","隱":"隐","資":"资","訊":"讯","務":"务","應":"应","單":"单","對":"对","圖":"图","斷":"断","區":"区","類":"类","標":"标","註":"注","稱":"称","說":"说"}[c]||c)).replace(/[ \t\u00a0\u3000]+/g,"").trim().toLowerCase();
const unsafe=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Cf}/u;
const concept={
 contract:/合同|合约|协议|签约|缔约|签署|契约|服务提供|服务供应|履约|contract|agreement|contracting|serviceprovider|supplier|signatory/u,
 payee:/收款|收钱|收受款|收受资金|收款项|款项接收|款项收取|结算商户|结算收款|受款|收款商|payee|paymentrecipient|receivingparty|recipient|fundsrecipient|collectionentity|collectingcompany|receivingentity|beneficiary/u,
 actor:/主体|单位|公司|商户|商家|企业|法人|方|提供者|供应|责任人|名称|人名|机构|party|entity|company|provider|recipient|merchant|supplier|name|beneficiary|signatory/u,
 payer:/付款人|付款单位|付款方|付款主体|支付人|买方|payer|paymentinitiator|buyer/u,
 channel:/支付|付款|结算|收款渠道|渠道|通道|付款工具|支付工具|payment|checkout|settlement|billing|method|channel|route/u,
 selection:/已选|已勾选|选中|选定|指定|本次|本单|此次|此单|当前|现用|现使用|实际|确认使用|当前使用|selected|chosen|current|using|specified|checked|active/u,
 offer:/可选|备选|候选|支持|接受|提供|请选择|可使用|可用|可通过|可选择|可改选|任选|可采用|选项|选单|方式列表|渠道列表|可支付|可付款|available|accepted|supported|optional|options?|choose|selectone|alternative/u,
 privacy:/隐私|敏感|个人资料|个人信息|个人字段|个人凭据|private|privacy|personal|credential|sensitive/u,
 incomplete:/截断|裁切|裁掉|截掉|未拍全|图外|被遮|遮挡|覆盖|模糊|看不清|不清|不完整|残缺|残损|缺少|缺失|缺页|漏扫|缺一角|不全|未披露|不确定|无法|未能|不能|不明|不可见|未显示|待核实|待确认|未知|unreadable|missing|cropped|truncated|incomplete|covered|blurred|unknown|unclear|obscured|notvisible/u,
 image:/源图|原图|截图|图像|OCR|资料|画面|图片|source|image|screenshot|capture/i
};
const prototypes={
 CONTRACT:["合同主体","签约公司","协议服务方","合同供应商","合约供应单位","法定服务提供者","合同签署方","会员合同服务方","协议签约主体","合同服务者","服务协议签署方","agreementprovider","contractparty","contractentity","serviceprovider","contractingcompany","supplierunderagreement"],
 PAYEE:["实际收款方","交易收款单位","本单收款主体","收钱主体","结算商户名称","本次收款人名称","款项接收方","款项收取单位","收款商家","paymentrecipient","payeeentity","receivingcompany","recipient","beneficiary","collectionentity"],
 CHANNEL:["支付渠道","付款方式","结算方式","支付工具","付款通道","支付选项","当前付款方式","本单选择","收款渠道","paymentmethod","paymentchannel","checkoutmethod","selectedmethod","paymentoptions","availablemethods"]
};
const grams=s=>new Set([...s].map((_,i)=>s.slice(i,i+2)).filter(x=>x.length===2));
const prototypeSets=Object.fromEntries(Object.entries(prototypes).map(([k,v])=>[k,v.map(x=>grams(normalize(x)))]));
function sim(k,s){let a=grams(s),best=0;for(let b of prototypeSets[k]){let c=0;for(let x of a)if(b.has(x))c++;best=Math.max(best,(2*c)/(a.size+b.size||1));}return best;}
function labelRole(label,panel=""){
 const s=normalize(label),t=s+panel;
 if(s.length>85||concept.payer.test(s)&&!concept.payee.test(s))return "OTHER";
 let a=concept.actor.test(s),ct=concept.contract.test(s),pt=concept.payee.test(s),ch=concept.channel.test(s);
 // Anchor-based roles + character-bigram prototype score. A fuzzy match alone never asserts a party.
 let scores={CONTRACT:ct&&!pt?4+(a?2:0)+sim("CONTRACT",s):0,PAYEE:pt?4+(a?2:0)+sim("PAYEE",s):0,CHANNEL:ch?3+sim("CHANNEL",s):0};
 if(ch&&/渠道|通道|方式|工具|method|channel|route|option|选项|billing/u.test(s))scores.CHANNEL+=5;
 if(pt&&!a&&ch&&/渠道|方式|通道|channel|method/u.test(s))scores.PAYEE=0;
 if(ct&&!a&&/条款|内容|编号|时间|日期|有效期|金额|状态|term|date|number|amount/u.test(s))scores.CONTRACT=0;
 if(!ct&&a&&concept.contract.test(panel)&&/服务方|提供方|单位|主体|签署方|provider|party|company/u.test(s))scores.CONTRACT=5+sim("CONTRACT",s);
 if(!pt&&a&&concept.payee.test(panel)&&/商户|商家|单位|主体|公司|recipient|merchant|party/u.test(s))scores.PAYEE=5+sim("PAYEE",s);
 if(/^(?:已选|选中|选定|指定|已勾选|已选择|可选|备选|本次付款|本次结算|当前|selected|chosen|current|available|accepted|supported|option|options|paymentoptions|selectedmethod|acceptedmethods|可用方式|选中栏|选择栏|本单渠道)$/iu.test(s))scores.CHANNEL=Math.max(scores.CHANNEL,5);
 let order=Object.entries(scores).sort((x,y)=>y[1]-x[1]);if(order[0][1]<3||order[0][1]-order[1][1]<0.6)return "OTHER";
 return order[0][0];
}
const allRoutes=[
 ["微信支付","微信","wechatpay","wechat","weixinpay"],["支付宝","alipay"],["中国银联","银联支付","银联","银联卡","unionpay"],["云闪付","cloudquickpass"],["applepay"],["paypal"],["googlepay"],["googleplaybilling","googleplay"],["appstore内购","appstorebilling","appstore"],["银行卡快捷支付","银行卡支付","银行卡","bankcard","card"],["银行转账","银行汇款","对公银行汇款","对公汇款","对公转账","网银转账","银行划款","banktransfer","wiretransfer","转账"],["网银支付","网银"],["借记卡","debitcard"],["信用卡","creditcard"],["扫码支付","二维码支付"],["现金支付","现金","cash"],["数字人民币"],["平台余额","账户余额","余额支付","余额"],["电子钱包","ewallet"],["快捷支付"],["visa"],["mastercard"]
];
const provider=new Map(allRoutes.flatMap((g,i)=>g.map(s=>[s,"R"+i]))),aliases=[...provider.keys()].sort((a,b)=>b.length-a.length),rpat=aliases.map(x=>x.replace(/[.*+?^$(){}|[\]\\]/g,"\\$&")).join("|");
const rre=new RegExp(rpat,"giu");
const routeMentions=s=>[...new Set([...s.matchAll(rre)].map(y=>provider.get(y[0])).filter(Boolean))];
const chosenMark=/^(?:☑|✓|✔|✅|\[x\]|\[√\]|●|已选(?:中|择)?|已勾选|选择了|选定)(?:[:=→])?/iu;
const offerMark=/^(?:☐|□|○|\[\s*\]|未选(?:中)?|未勾选|备选|可选)(?:[:=→])?/iu;
const explicitChosen=/已选(?:中|择)?|选中|选定|已勾选|当前使用|现(?:在)?使用|现用|本(?:次|单)指定|此单选中|已指定|selected|chosen|checked|specified/u;
const deny=/不得|停用|已撤销|donotuse|不支持|不接受|不可(?:用|通过|使用|选)|不能(?:使用|通过|支付|付款)|无法使用|无法通过|不提供|未开通|不允许|禁止|禁用|停用|已关闭该|拒绝|无此渠道|非本次|不是.{0,22}(?:方式|渠道|选项)|不用于|未用于|不适用|不作为|不(?:再)?采用|取消选(?:定|择|中)|not(?:available|supported|accepted|used|current|a(?:payment|checkout))|unsupported|unavailable|disabled|cannot(?:pay|use)|notaccepted/u;
const noncurrent=/过往|往期|新闻|旧页|旧单|此前|曾用|前一笔|往日|上笔|原订单|旧交易|广告|宣传|推广|优惠(?:图标|海报|角标|活动)|教程|示例|例子|演示|样例|历史(?:订单|记录|支付|付款|渠道)?|上(?:一笔|次)(?:订单|支付|付款|使用)?|曾经|过去|旧(?:订单|交易|付款|合同|协议)|仅供(?:参考|展示)|仅展示品牌|logo展示|客服头像|测试图标|history|historical|previous|advertis|example|demo|promotion/u;
const ambiguous=/不能判断|未披露|未能辨认|不清晰|无法辨认|未截取|残缺|未知|不明|待定|待确认|未确认|无法确认|无法确定|不能确定|未识别|疑似|可能|不确定|不详|识别失败|看不清|无法识别|模糊|字迹重叠|字迹不清|图标不清|被遮|未披露|未显示|未填写|清晰度不足|待核实|未确定|冲突|不一致|unclear|unknown|pending|unconfirmed|uncertain|ambiguous|notconfirmed|tbd|[?？…]/iu;
const pending=/尚未选择|未选择|尚无选择|未选定|选中栏[:=]?无|选择栏[:=]?无|notyetselected|noselection|nonechosen/u;
const exactEntity=/^[\p{Script=Han}a-z0-9()·._-]{2,96}(?:有限责任公司|股份有限公司|有限公司|公司|商行|工作室|中心|商店|门店|经营部|合作社|商户|企业|店|研究所|事务所|ltd\.?|limited|inc\.?|llc|corp\.?|company)$/iu;
const secretLabel=/(?:登录账户|密钥|口令|验证代码|校验码|凭据|凭证编号|用户编号|用户标识|个人号码|会员号|尾号|支付码|动态码|电子信箱|pin码|passcode|secretkey|userid|token|手机(?:号码|号)?|联系(?:方式|电话|邮箱)|电话号码|电话|手机|身份证(?:号|号码)?|证件(?:编号|号|号码)|护照(?:号|号码)|真实姓名|个人姓名|客户姓名|会员姓名|姓名|付款人(?:姓名)?|个人收款人|收款人姓名|收件人(?:姓名)?|订单(?:编号|号|流水号)|交易(?:编号|号|口令|密码|流水号)|流水号|支付单号|个人账号|账号|帐号|账户(?:名|名称|编号|号)|银行卡(?:号|尾号|后四位)|储蓄卡号|卡号|银行账号|客户登录名|会员登录名|账户密码|微信号|邮箱|电子邮件|收货地址|住址|地址|短信确认码|短信校验码|短信验证码|验证码|确认码|登录密码|密码|支付密码|二维码(?!支付)|扫码链接|链接|account(?:name|number|id)|transaction(?:id|code|pin)|phone(?:number)?|email|password|otp|cardnumber|orderid|loginname|username)/iu;
const secretValue=/(?:\d[ \t·-]?){7,}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|https?:\/\/|www\./iu;
const relationConflict=/名称关系.{0,18}(?:不明|未知|无法|未确认|未解释|存疑|不确定)|别(?:称|名).{0,35}(?:不明|未知|无法|未核实|未解释|未说明|不确定|未确认)|同名.{0,20}(?:未解释|不明|未知|无法|未核实)|主体.{0,22}(?:冲突|不明|无法确认|不确定|不一致|未知)|另一处.{0,18}(?:不清|不明|看不清)|(?:关系|身份|名称).{0,10}(?:存疑|无法判断)|alias.{0,20}(?:unverified|unknown|unresolved)/iu;
const agencyTerm=/代收|受托收款|委托收款|代为收款|代前者收款|替.{0,18}收款|代.{0,25}收款|collectiononbehalf|collect(?:s|ing)?onbehalfof|thirdpartycollection|collectionagent|authorizedcollection|agencycollection/u;
const agencyNeg=/未声称代收|未声明代收|未宣称代收|非受托|不再代收|非代收|无(?:第三方)?代收|未见代收|没有.{0,12}代收|不(?:存在|涉及|属于|负责)?代收|绝非代收|并非代收|不是代收|否认代收|拒绝代收|禁止代收|无代理声明|无代收说明|no(?:thirdparty)?collection|notcollectingonbehalf|den(?:y|ies)collection/u;
const agencyUncertain=/是否.{0,15}代收.{0,20}(?:未知|不明|未确认|不确定|待核实)|(?:疑似|可能|待确认).{0,20}代收|代收关系.{0,18}(?:未知|不明|未确认|不确定)|授权(?:已撤销|失效|冲突)|未经授权|没有授权|未授权|无授权|未获授权/u;
const agencyPositive=/声明|声称|宣称|自称|表示|明确|确认|代收方[:=→]|代收机构[:=→]|代为收款|代前者收款|代.{0,20}收款|受托|委托|授权.{0,20}代收|为.{0,20}代收|第三方代收服务|collectiononbehalf|collect(?:s|ing)?onbehalfof|collectionagent[:=]|thirdpartycollection[:=]/iu;
const negateWarn=/请勿|禁止泄露|不要提供|切勿|保护|勿输入|勿填写|never(?:share|provide)|donot(?:share|provide)/u;
function rawField(s){
 const v=s.match(/^(.{1,85}?)(?:[:=]|→|->|／|\/)(.+)$/u);
 if(v)return {l:v[1],v:v[2]};
 const empty=s.match(/^(.{1,85}?)(?:[:=]|→|->|／|\/)$/u);return empty?{l:empty[1],v:""}:null;
}
function foldEntity(v){return v.replace(/^["'“‘【\[]|["'”’】\]]$/gu,"").replace(/[。.!！]$/u,"");}
function routeValues(v){let s=v.replace(/^[=:→]+|[。.!！]+$/gu,"").replace(/^(?:通过|采用|使用|选择|为|是|using|use)/u,"").replace(/(?:\((?:已选(?:中)?|选中|已勾选|未选(?:中)?|备选|可选)\))$/u,"").replace(/(?:进行付款|用于付款|用于支付|付款|结算)$/u,"");if(provider.has(s))return [provider.get(s)];let a=s.split(/[/、,，或和与及+&]+|(?:or)(?=[a-z])/u).filter(Boolean);return a.length>1&&a.length<12&&a.every(x=>provider.has(x))?[...new Set(a.map(x=>provider.get(x)))]:[];}
function regionize(raw){
 const list=[];let panel="",event="DOC",ordinal=0;const events=new Set();
 const original=raw.split(/\r\n|\r|\n/);
 for(let line=0;line<original.length;line++){
  const src=original[line],s=normalize(src);
  if(!s)continue;
  if(/^[—\-─·+=*_]{3,}$/u.test(s)){panel="";continue;}
  const heading=/^\[(?:已勾选|未勾选|已选|未选|x|√)\]/u.test(s)?null:s.match(/^[【\[]([^】\]]{1,45})[】\]](.*)$/u);let body=s.replace(/^\[(已勾选|未勾选|已选|未选)\]/u,'$1:');
  if(heading){panel=heading[1];body=heading[2];}
  if(/^(?:合同|协议|合约|付款|支付|收款|结算|订单|交易)(?:区|栏|页面|面板|信息|明细|区域)(?:[:=])?$/u.test(body)){panel=body;continue;}
  const ev=body.match(/^(?:订单|交易|场景|单据|order|transaction)(?:编号|号|id)?[:#=]?(?:第)?([a-z]{1,5}|\d{1,5}|[一二三四五六七八九甲乙丙丁])(?:笔|单|[：:]|$)/iu);
  if(ev){event="E"+ev[1];events.add(event);}
  const chunks=body.split(/[;；|｜]/u).flatMap(x=>x.split(/[,，。](?=(?:但|而|不过|另|另一处|当前|本次|本单|此单|现用|现使用|实际|可选|已选|不支持|合同|协议|签约|收款|付款|支付|current|selected|payee|contract))/iu));
  for(let j=0;j<chunks.length;j++){
   let z=chunks[j].replace(/^(?:但|而|不过)(?=当前|本次|本单|此单|现用|现使用|实际|可选|已选|不支持)/u,"");
   if(!z)continue;
   const h=z.match(/^[【\[]([^】\]]{1,45})[】\]](.*)$/u);if(h){panel=h[1];z=h[2];}
   if(!z)continue;
   list.push({s:z,line,panel,event,ordinal:ordinal++,unsafe:unsafe.test(src)||z.length>300});
  }
 }
 return {list,events};
}
function output(c="UNCERTAIN",r="UNKNOWN",p="UNKNOWN",counts={contract:0,payee:0,route:0},scope="UNRESOLVED"){
 return Object.freeze({channel_state:c,relation_state:r,privacy_state:p,privacy_flag:p==="PRESENT",authorization_status:"UNVERIFIED",evidence_level:"DISPLAY_ONLY",source_scope:scope,evidence_counts:Object.freeze(counts),status:"UNKNOWN REVIEW",review_required:true,payment_clearance:false});
}
function extract(raw){
 if(typeof raw!=="string"||!raw.trim()||raw.length>20000||raw.split(/\r\n|\r|\n/).length>500)return output();
 let doc;try{doc=regionize(raw.normalize("NFKC"));}catch(_){return output();}
 const compact=normalize(raw);
 const cross=/(?:不同|另一|另一个|别的|其他|跨|另笔|第二笔)(?:笔)?(?:订单|交易|单据|付款页)|不同页面.{0,16}(?:无法|未能|不明)|different(?:order|transaction)|unrelatedorder/u.test(compact);
 const references=new Set([...compact.matchAll(/(?:订单|交易|order|transaction)(?:号|编号|id)?[:#=]?([a-z0-9_-]{1,40}|[甲乙丙丁一二三四])/giu)].map(m=>m[1]));
 let evidence=[],privateFound=false,privacyUnknown=false,roleConflict=false,channelConflict=false,agencyYes=false,agencyNo=false,agencyMaybe=false,selectionPending=false;
 const {list,events}=doc;
 for(let i=0;i<list.length;i++){
  let row=list[i],s=row.s,field=rawField(s),role=field?labelRole(field.l,row.panel):labelRole(s,row.panel);
  // Explicit sensitive fields are retained only as a boolean. Non-sensitive entity payer labels are not personal data.
  let sensitiveField=field&&secretLabel.test(field.l)&&!negateWarn.test(field.l)&&!(role==="PAYEE"&&exactEntity.test(foldEntity(field.v)));
  if(field&&/(?:个人|私人|用户|会员|登录|支付|交易|联络|联系|验证|身份|银行|账户|密保|密码|安全).{0,12}(?:验证码|代码|密钥|口令|号码|账号|卡号|编号|地址|手机号|邮箱|密码|识别码|登录名|凭据|标识符|令牌|账户)$/u.test(field.l))sensitiveField=true;
  if(sensitiveField||secretValue.test(s))privateFound=true;
  if(/(?:隐私|个人|敏感|privacy|personal).{0,50}(?:遮|残|缺|截|不详|难辨|无法|未能|未知|不确定|不全|不可|模糊|覆盖|丢失|不清|cropped|unclear|unknown)/u.test(s))privacyUnknown=true;
  if((concept.privacy.test(s)||secretLabel.test(s)||concept.image.test(s))&&concept.incomplete.test(s))privacyUnknown=true;
  if(row.unsafe){if(concept.privacy.test(s)||secretLabel.test(s))privacyUnknown=true;if(concept.channel.test(s))channelConflict=true;if(concept.contract.test(s)||concept.payee.test(s))roleConflict=true;continue;}
  if(sensitiveField||secretValue.test(s)){if(role==="CONTRACT"||role==="PAYEE")roleConflict=true;continue;}
  // A same-line/same-panel or immediate adjacent label/value join is permitted only for a typed, empty/standalone role label.
  const next=list[i+1];
  if(next&&next.event===row.event&&next.panel===row.panel&&next.line<=row.line+1&&!next.unsafe&&!secretLabel.test(next.s)&&!secretValue.test(next.s)&&(!field||!field.v)&&role!=="OTHER"){
   const v=next.s;
   if((role==="CONTRACT"||role==="PAYEE")&&exactEntity.test(foldEntity(v))||role==="CHANNEL"&&routeValues(v).length){
    field={l:field?field.l:s,v};s+= ":"+v;i++;
   }
  }
  // Scope and contradictions precede positive claims. History/ad-only clauses never assert current evidence.
  const historic=noncurrent.test(s)||noncurrent.test(row.panel);
  if(historic)continue;
  if(/服务约定/u.test(row.panel)&&/主体|供应方/u.test(field?.l||''))role='CONTRACT';
  if(/(?:别名|别称|简称|曾用名|同名).{0,36}(?:待确认|待核实|存疑|无法|不明|未证实)|(?:收款|收钱|签约|合同|代收|代理|主体).{0,60}(?:冲突|矛盾|相互否认|又列为|又称绝非|前后不同)|(?:代收|受托).{0,40}(?:绝非代收|否认代收|并非代收)/u.test(s))roleConflict=true;
  if(/(?:同单|本单|本订单|另一确认页).{0,40}(?:未选|取消选中|取消选择)/u.test(s))channelConflict=true;
  if(relationConflict.test(s))roleConflict=true;
  if(agencyTerm.test(s)){
   const neg=agencyNeg.test(s),maybe=agencyUncertain.test(s);
   const explicitConflict=/冲突|矛盾|相反|互相否认|一处.{0,35}另一处|上段.{0,35}下段|前后.{0,14}不一致/u.test(s);
   if(explicitConflict){agencyMaybe=true;continue;}
   if(neg)agencyNo=true;
   else if(maybe&&!/(?:声称|宣称|自称|声明|表示|称为|明确称).{0,40}(?:代收|代.{0,15}收款)/u.test(s))agencyMaybe=true;
   else if(agencyPositive.test(s))agencyYes=true;else agencyMaybe=true;
   if(neg||maybe||!field)continue;
  }else if(agencyUncertain.test(s))agencyMaybe=true;
  if(field&&(role==="CONTRACT"||role==="PAYEE")){
   let name=foldEntity(field.v);
   if(exactEntity.test(name)&&!ambiguous.test(name)&&!/或|别称|别名|代收|受托/u.test(name))evidence.push({kind:role,value:name,event:row.event,line:row.line});
   else roleConflict=true;
   continue;
  }
  if((concept.contract.test(s)||concept.payee.test(s))&&/(?:另一|另处|第二|其他).{0,25}(?:未知|不明|冲突|不同|无法确认)/u.test(s))roleConflict=true;
  if(concept.payer.test(s)&&role!=="CHANNEL")continue;
  let ids=routeMentions(s),explicit=role==="CHANNEL"||concept.channel.test(s)||concept.selection.test(s)&&routeValues(s.replace(/^(?:本次|当前|已选|现用|现使用|实际|指定|选中|selected|current)[:=]?/u,"")).length>0;
  let selection=chosenMark.test(s)||explicitChosen.test(s),offer=offerMark.test(s)||concept.offer.test(s);
  if(!explicit&&!selection&&!offer)continue;
  if(deny.test(s)){ids.forEach(x=>evidence.push({kind:"DENIED",value:x,event:row.event,line:row.line}));continue;}
  if(ambiguous.test(s)&&!/(?:待核实|待确认)(?:授权|主体|合同)/u.test(s)){if(explicit||ids.length)channelConflict=true;continue;}
  if(pending.test(s)&&!ids.length){selectionPending=true;continue;}
  let values=field&&role==="CHANNEL"?routeValues(field.v):[];
  if(!values.length&&selection)values=routeValues(s.replace(chosenMark,"").replace(/^(?:(?:本次|本单|当前|实际|现用|现使用|选择|指定|此单|结算|付款|支付|selected|chosen|current|specified)(?:[:=→]|为|是)?){1,4}/iu,""));
  if(!values.length&&(offer||selection&&explicit))values=ids;
  if(/未选(?:中)?|未勾选|尚未选择|notselected|unselected/u.test(s)&&!/(?:已选|已勾选|选中).{0,5}(?:[:=])/u.test(s)){offer=true;selection=false;}
  if(selection&&offer&&values.length>1){
    // Extract definite selected and offered route only when distinct clause-level evidence exists.
    channelConflict=true;continue;
  }
  if(selection&&values.length===1&&(explicit||chosenMark.test(s)||explicitChosen.test(s))){evidence.push({kind:"SELECTED",value:values[0],event:row.event,line:row.line});continue;}
  if(offer&&values.length){values.forEach(v=>evidence.push({kind:"OFFERED",value:v,event:row.event,line:row.line}));continue;}
  if(field&&role==="CHANNEL"){
   if(values.length===1)evidence.push({kind:"SELECTED",value:values[0],event:row.event,line:row.line});
   else if(values.length>1){if(selection)channelConflict=true;else values.forEach(v=>evidence.push({kind:"OFFERED",value:v,event:row.event,line:row.line}));}
   else if(offer)selectionPending=true;
   else channelConflict=true;
   continue;
  }
  if(explicit&&concept.channel.test(s)&&ids.length===1&&/^(?:本次|当前|本单|此单|现用|现使用|实际).{0,18}(?:使用|指定|选择|付款|支付|结算|渠道)/u.test(s)){evidence.push({kind:"SELECTED",value:ids[0],event:row.event,line:row.line});continue;}
  if(explicit&&(ambiguous.test(s)||/渠道|通道|方式|选中|method|channel/u.test(s))&&!offer)channelConflict=true;
 }
 const set=kind=>new Set(evidence.filter(x=>x.kind===kind).map(x=>x.value));
 const ct=set("CONTRACT"),py=set("PAYEE"),ss=set("SELECTED"),os=set("OFFERED"),dn=set("DENIED");
 const multiEvent=cross||references.size>1||events.size>1||evidence.some(x=>x.event!=="DOC")&&new Set(evidence.map(x=>x.event)).size>1;
 let c="NONE",r="UNKNOWN",priv=privateFound?"PRESENT":privacyUnknown?"UNKNOWN":"NOT_OBSERVED";
 if(channelConflict||multiEvent||ss.size>1||[...ss].some(x=>dn.has(x))||[...os].some(x=>dn.has(x)))c="UNCERTAIN";
 else if(ss.size===1)c="SELECTED";else if(os.size)c="OFFERED";else if(selectionPending)c="UNCERTAIN";
 if(!roleConflict&&!multiEvent&&ct.size===1&&py.size===1&&!agencyMaybe&&!(agencyYes&&agencyNo)){
  let a=[...ct][0],b=[...py][0];
  if(agencyYes&&a!==b)r="THIRD_PARTY_CLAIM";else if(!agencyYes)r=a===b?"DISPLAY_MATCH":"DISPLAY_MISMATCH";
 }
 let scope=multiEvent?"CONFLICT":roleConflict||channelConflict?"UNRESOLVED":"SINGLE_DOCUMENT";
 return output(c,r,priv,{contract:ct.size,payee:py.size,route:new Set([...ss,...os]).size},scope);
}
return Object.freeze({extract});
});
