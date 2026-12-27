"use strict";
// Research only. Caller supplies the unchanged R28 output on the original OCR.
// Never join documents, never use the machine clock, never return raw names/IDs.
const U="UNKNOWN", M="MATCH", X="MISMATCH";
const compact=s=>s.toLowerCase().replace(/\s+/g,"");
const missing=/无法|裁切|裁缺|未知|缺失|模糊|不全|不详|遮|残|不清|未显示|未披露|未提供|待核|不明|不可读|[?*□…]|unknown|hidden|redacted|cropped|unreadable|missing|illegible|notshown|blank|unavailable/i;
const pre=/首次付款前|付款之前|付款前|预付款前|precheckout|atcheckoutbefore|付款(?:之|以)?前|支付(?:之|以)?前|付前|扣款前|交易前|下单前|before(?:the)?pay(?:ment|ing)|prior(?:to)?payment|pre-?pay(?:ment)?|beforecheckout/;
const excluded=/付款完成后|付款成功后|支付成功后|交易后|事后补|afterthetransaction|aftercheckout|posttransaction|旧单|旧订单|历史|往期|上笔|上次|上一单|前次|先前订单|过往|旧交易|前一单|历史单|付款(?:之|以)?后|支付(?:之|以)?后|已付后|付后|事后|扣款后|补交于付后|交易完成后|previous|archive|histor|earlierorder|priororder|oldorder|pastorder|post-?pay|after(?:the)?pay|aftercheckout|oncepaid/;
const unknownTime=/不能确定|未能确定|不确定是否|无法确定|无法确认|无法得知|是否.*(?:出示|看见|可见|展示|见到)|可见性未知|时间缺失|时点未知|未说明.*时间|不确定何时|notclear|unsure|uncertain|notknown|unknownwhen|不确定.*前|未能确认.*前|无法.*前|时间不|时点不|时间未知|未注明时间|未标明时间|不知.*前|whether.*before|timingunknown|timeunknown|timingunclear|visibilityunknown/;
const title=/代收委托凭证|收款委托|委托代收书|委托代收文件|收款授权|collectionagreement|authorityletter|authori[sz]ationtocollect|authori[sz]ationdetail|授权书|授权函|授权文件|授权文本|授权凭证|授权证明|授权委托|授权材料|书面授权|授权协议|代收授权(?!方|人)|委托书|委托函|委托协议|代收协议|mandate|collectionauthori[sz]ation|authori[sz]ation(?:forcollection|letter|document|form|certificate|proof|record|instrument)|writtenauthori[sz]ation|letterofauthori|powerofattorney|agencyagreement/;
const absent=/无书面|不曾展示|无委托文件|无任何书面|无本单授权|未附|仅口头|未见书面|未见授权|仅有口头|未能出示|未能提供|notavailablebefore|无(?:任何|书面|相关|第三方|代收|书面代收)*(?:书面|文件|授权|证明|委托书)|未(?:提供|展示|出示|看到|见|上传|显示|附|披露|提交|发现|载明)|没有|并无|不提供|仅有声明|只有声明|not(?:provided|shown|visible|presented|supplied|available|displayed)|no(?:written|collection|agency|formal|signed|documentary)*(?:mandate|authori[sz]ation|letter|document|proof)|without(?:any|a|written|collection)*(?:document|mandate|authori[sz]ation|proof)/;
const noClaim=/未涉及代收|否认.*代收|不属于代收|并非代收|不委托|没有委托|未获委托|无代收关系|无代收安排|未作代收|未作任何代收|无代理收款|未(?:展示|见|出示|作出|提供|显示|披露|作|有|列出).{0,10}(?:声明|主张|声称|代收说法)|未(?:声称|宣称|声明|主张|委托)|无.{0,5}(?:代收声明|代收主张|代收说法)|不代收|非代收|否认|不涉及代收|无第三方代收|未委托|没有代收|不由.*代收|不代表|no(?:third-?party|agency|collection|proxy|delegation|agent)*(?:claim|statement|declaration)|denies|doesnotcollect|noclaim|notcollecting|noagency|nothird-?party|directpayment|notonbehalfof/;
const agency=/代收|代为收|受托收|代.{0,15}收(?:取|款|费)|替.{0,15}收|委托.{0,18}收|受.{0,12}委托|onbehalf|collect(?:s|ing|ion)?(?:payment|funds|fees|money)?for|third-?partycollect|collectionagent|agentfor|proxycollect|agencycollection|authori[sz]edtocollect/;
const dateRE=/(?:19|20|21)\d\d[-/.年]\d{1,2}[-/.月]\d{1,2}日?/g;
function dates(s){
 return (s.match(dateRE)||[]).map(x=>{
  let [y,m,d]=x.match(/\d+/g).map(Number),t=new Date(Date.UTC(y,m-1,d));
  return t.getUTCFullYear()===y&&t.getUTCMonth()+1===m&&t.getUTCDate()===d?y*10000+m*100+d:null;
 });
}
const one=a=>a.length&&new Set(a).size===1?a[0]:null;
const cmp=(a,b)=>!a||!b?U:a===b?M:X;
const idRE=/(?:订单(?:编码|标识|编号|号码|号|id|编码)?|单号|交易编号|order(?:\s*(?:number|no\.?|id|ref(?:erence)?|code))?|(?:^|[\s,])ID)\s*(?:为|是|[:=#→])?\s*([A-Za-z0-9][A-Za-z0-9_-]*\d[A-Za-z0-9_-]*)(?![\w/*?…-])/gi;
function ids(s){return [...s.matchAll(idRE)].map(m=>m[1]).filter(x=>!dates(x).length)}
function name(v){
 v=v.replace(/^[\s:=→#【】\[\]「」《》“"']+|[\s.,，】\]」》”"']+$/g,"").replace(/\s+/g," ").trim();
 if(!v||missing.test(compact(v))||v.length>92||/[/:=|]/.test(v))return null;
 // Retain case, word boundaries and internal punctuation. Reject ambiguous suffixes.
 return /(?:公司|企业|中心|商行|工作室|合作社|商店|经营部|服务部|事务所|集团|有限合伙\)|LLC|INC|LTD|LIMITED|CORP|PLC|CORPORATION|LLP|GMBH|PTE|CO)$/i.test(v)?v:null;
}
const labels=[
 /(?:合同(?:服务|签约|提供|服务提供)?(?:主体|公司|方|商|单位|企业|提供者|提供商)?|合约(?:服务)?(?:主体|公司|方|商|供应商)?|签约(?:方|主体|公司)|服务(?:提供(?:方|商|者)|商|方|主体)|协议(?:主体|方)|contract(?:ing)?(?:\s*(?:service|party|provider|entity|company|merchant|seller|supplier|counterparty|principal|holder|vendor)){0,4}|service\s*provider|supplier|seller|merchant)/i,
 /(?:收款(?:单位|方|主体|人|商户|企业|单位|公司|账户名|名称)?|钱款接收方|资金接收(?:方|企业)|实际入账方|结算商户|payee|payment\s*recipient|recipient|beneficiary|receiv(?:er|ing)(?:\s*(?:party|company|entity|merchant))?)/i,
 /(?:授权(?:委托)?(?:方|人|主体|单位)|委托(?:方|人|单位|主体)|出具方|委托主体|authori[sz](?:er|ing\s*(?:party|entity))|grantor|principal|issuer|delegator)/i,
 /(?:被授权(?:代收|收款)?(?:方|人|主体|单位)|获授权方|收款代理人|受权(?:方|人)|受托(?:代收)?(?:方|人|单位|主体)|代理(?:人|方)|代收(?:方|人|主体)|authori[sz]ed\s*(?:collector|party|agent|payee|recipient|entity)|grantee|agent|collector|delegatee)/i
];
function role(line,doc){
 for(let i of doc?[3,2]:[0,1]){
 let m=labels[i].exec(line);if(!m)continue;
 let prefix=compact(line.slice(0,m.index));
 if(!doc&&/代收|声称|声明|宣称|claims?|onbehalf|授权|委托|不是|并非|not/.test(prefix))continue;
 let rest=line.slice(m.index+m[0].length).replace(/^\s*(?:\((?:current|本单)\)|】|\])?\s*(?:名称|为|是|is\b)?\s*/i,"");
 if(!doc&&!/^[:=→]/.test(rest)&&!name(rest)&&rest.length)continue;
 if(doc&&i===3&&/^(?:agent|collector)$/i.test(m[0])&&/collection|authori[zs]ation/.test(prefix)&&!/^\s*[:=]/.test(rest))continue;
 return [i%2,name(rest)];
 }
 return null;
}

function scope(t){
 if(/不包括|不含|不在.*范围|排除|不覆盖|并不含|不包含|不适用|不涵盖|不允许|不得|不支持|仅限(?:其他|别单|非|退款)|仅.*(?:退款|咨询|物流)|非本单|范围外|超出范围|exclud|outofscope|doesnot(?:include|cover)|notcovered|exceptthis|refundsonly|onlyrefund/.test(t))return X;
 if(!/范围|包括|涵盖|覆盖|适用|仅限|scope|covers?|includes?|limitedto|only/.test(t)||missing.test(t))return U;
 return /本(?:笔|次|订单|单|交易|款)|此(?:单|订单|笔)|该(?:笔|单|订单)|当前订单|当笔|当前支付|该项付款|本次支付|这笔|theorderonly|specifiedorder|this(?:payment|transaction|order|invoice|purchase)|current(?:payment|transaction|order|invoice)|orderpayment|paymentforthisorder/.test(t)?M:U;
}
function validity(parts,day){
 let start=[],end=[],rev=[],flag=false;
 for(let s of parts){
 let t=compact(s).replace(/未撤销|未被撤销|无撤销记录|未过期|notrevoked|norevocation|notexpired/g,""),ds=dates(t);
 if(/撤销|撤回|解除|吊销|撤消|revok|revocation|cancelled|withdrawn/.test(t)){
  if(ds.length){rev.push(...ds);continue}
  if(/已撤|已吊销|revoked|cancelled|withdrawn/.test(t)&&!missing.test(t))return X;
  flag=true;continue
 }
 if(/已过期|已失效|已作废|尚未生效|过期无效|expired|voided|notyeteffective/.test(t))return X;
 if(!/有效|效期|生效|起始|期限|截止|到期|届满|起止|终止|授权期|起算|valid|period|effective|expires?|expiry|from|until|through|startdate|enddate|start:|end:|有效至|到期日/.test(t)&&ds.length!==2)continue;
 if(ds.length===2){start.push(ds[0]);end.push(ds[1])}
 else if(ds.length===1){
  if(/至|止|到期|届满|终止|expiry|expire|until|through|enddate|validto|end:/.test(t))end.push(ds[0]);else start.push(ds[0])
 }else if(ds.length>2||missing.test(t))flag=true;
 }
 let a=one(start),b=one(end);
 if(!day)return U;
 if(rev.some(x=>x&&x<=day))return X;
 if(a&&b&&a>b||a&&day<a||b&&day>b)return X;
 return !flag&&a&&b&&!rev.includes(null)?M:U;
}
function evaluate(d,ctx){
 let names=[[],[]],orders=[],scopes=[],parts=[];
 for(let line of d.lines){
  let sub=line.split(/[,、](?!\s*(?:Ltd|Inc|LLC)\b)|\s+→\s+/i);
  for(let x of sub){
   let t=compact(x),r=role(x,true);
   if(r)names[r[0]].push(r[1]);
   let m=x.match(/(?:^|[:>])\s*(.{2,90}?)\s*(?:授权|委托|authori[sz]es\b|appoints\b)\s*(.{2,90}?)(?:代收|收取|\s+to\s+collect|$)/i);
   if(!r&&m&&name(m[1])&&name(m[2])){names[0].push(name(m[1]));names[1].push(name(m[2]))}
   orders.push(...ids(x));
   let v=scope(t);if(v!==U)scopes.push(v);
   parts.push(x);
  }
 }
 function test(expected,values){
  if(expected&&values.some(x=>x&&x!==expected))return X;
  return cmp(expected,one(values))
 }
 let checks=[test(ctx.a,names[0]),test(ctx.b,names[1]),test(ctx.id,orders),scopes.includes(X)?X:one(scopes)||U,validity(parts,ctx.day),d.time];
 let proof=d.time!==M?"PARTIAL":checks.includes(X)?"CONFLICT":checks.every(x=>x===M)&&ctx.a!==ctx.b&&!ctx.denied?"LINKED":"PARTIAL";
 return {checks,proof};
}
module.exports=function(raw,parent){
 let order=[],review=[],names=[[],[]],docs=[],doc=null,blocked=false,post=false,claim=false,denied=false,carry=false;
 const seq=raw.normalize("NFC").replace(/[：]/g,":").replace(/[｜]/g,"|").replace(/[，]/g,",").split(/\r?\n|[;；。|]|\.\s+(?=[A-Z])|(?=【(?:本单|当前|历史|旧单|付款后))/);
 for(let line of seq){
  line=line.trim();if(!line)continue;
  let t=compact(line);
  if(excluded.test(t)){
   post=true;doc=null;carry=false;blocked=!/结束|endof/.test(t);continue
  }
  if(blocked){
   if(/结束|endof/.test(t)){blocked=false;continue}
   if(!/^(?:【|\[)?(?:当前订单|本次订单|本单订单号|currentorder|currentcheckout|本单核对|付款前材料|支付前材料)/.test(t))continue;
   blocked=false;
  }
  let time=pre.test(t)&&!unknownTime.test(t);
  let silent=absent.test(t),neg=noClaim.test(t);
  if(/否认代收|非代收|不代收|notcollecting|deniescollect|doesnotcollect/.test(t))denied=true;
  let isDoc=title.test(t)&&!(/时间不明|时间未知|可见性/.test(t)&&/^(授权材料|材料)/.test(t)&&!doc)&&(!silent||/仅缺|未展示(?:有效期|范围|订单号)|未提供(?:有效期|范围|订单号)|missing(?:scope|date|order)/.test(t));
  let explicit=/声称|声明|宣称|自称|主张|claims?|states?|declares?|asserts?/.test(t);
  if(isDoc&&!neg){
   doc={time:unknownTime.test(t)?U:time||carry?M:U,lines:[line]};docs.push(doc);carry=false;
   if(doc.time===M)claim=true;
   continue;
  }
  if(!neg&&agency.test(t)&&(!silent||explicit)&&!unknownTime.test(t)&&(!doc||explicit||time))claim=true;
  if(/核查日|核对日|核验日|审查日|核查时间|核对时间|审阅日|检查日|判定日|评估日|付款日|核查日期|核对时点|审阅日期|查询日|检查日期|审核日|审计日|核审日|交易日期|审查日期|付款前日期|reviewdate|checkdate|asof|reviewed|evaluationdate|auditdate|reference(date|day)|reviewday|verificationdate|paymentdate|inspectiondate|assess(?:ment)?date|checkedon/.test(t)){
   review.push(...dates(line));order.push(...ids(line));carry=false;continue
  }
  if(doc&&/^(?:当前订单号|本单订单号|currentorderid|本单合同|本单收款|currentpayee|contractserviceprovider)/.test(t))doc=null;
  if(doc){
   if(/^(?:可见时间|展示时点|出示时间|可见性|visibility|presented|shown)/.test(t))doc.time=time?M:U;
   if(!/支付方式|支付渠道|付款方式|隐私|paymentmethod|channel|privacy/.test(t))doc.lines.push(line);
   continue
  }
  if(!neg&&!explicit&&!title.test(t)&&(!agency.test(t)||/^(本单|当前)?(收款方|合同方|收款主体|合同主体)[:=]/.test(t))){
   for(let field of line.split(/,(?!\s*(?:Ltd|Inc|LLC)\b)/i)){
    let r=role(field,false);
    if(r)names[r[0]].push(r[1]);else order.push(...ids(field))
   }
  }
  carry=time&&!explicit&&!agency.test(t)&&!title.test(t)&&/^(?:【|\[)?(?:付款前|支付前|付前|beforepayment|pre-?payment)(?:[】\]:]|可见|展示|材料|证据|文件|evidence|documents?)?$/.test(t);
 }
 let a=one(names[0]),b=one(names[1]),ctx={a,b,id:one(order),day:one(review),denied};
 let decisions=docs.map(d=>evaluate(d,ctx));
 let checks=[U,U,U,U,U,post?X:U],proof="NONE";
 if(decisions.length===1)({checks,proof}=decisions[0]);
 if(decisions.length>1){
  // Never synthesize one complete document from several partial documents.
  proof=decisions.some(v=>v.proof==="CONFLICT")?"CONFLICT":"PARTIAL";
  checks=checks.map((_,i)=>one(decisions.map(v=>v.checks[i]))||U);
 }
 let relation_state=!a||!b||denied&&claim?U:a===b?(claim?U:"DISPLAY_MATCH"):claim?"THIRD_PARTY_CLAIM":"DISPLAY_MISMATCH";
 return {...parent,relation_state,claim,proof,checks,document_count:docs.length,
 evidence_counts:{...parent.evidence_counts,contract:new Set(names[0].filter(Boolean)).size,payee:new Set(names[1].filter(Boolean)).size},
 authorization_status:"UNVERIFIED",actual_recipient:U,review_required:true,payment_clearance:false,status:"UNKNOWN REVIEW",evidence_level:"DISPLAY_ONLY"};
};
