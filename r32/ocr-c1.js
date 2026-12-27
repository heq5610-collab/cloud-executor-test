"use strict";
// R32C1. Parallel strict parser for explicitly labelled, separated sections.
// Uses the unmodified R31C1 trace as a contradiction check; never merges values.
// The parser accepts synthetic text, not screenshots. No upload or raw echo.
const slots={
 contract:/^(?:合同(?:签约|签订|服务|履约|相对|签署)?(?:主体|方|单位|公司|商户|人|企业)|签约(?:主体|方)|服务提供方|协议主体|合约方|contract(?:ing|ual)?(?: (?:service|party|entity|holder|merchant|signatory|company|vendor|provider|seller|counterparty|principal|supplier|name)){0,3}|merchant|vendor|service provider|seller)$/i,
 payee:/^(?:收款(?:主体|商户|方|公司|人|单位|名称|账户名|户名)|资金接收方|payee(?: name)?|payment recipient|recipient(?: of payment)?|beneficiary|recipient company|receiving (?:entity|party|company)|payment collector)$/i,
 grantor:/^(?:(?:授权|委托|授权委托)(?:方|主体|单位|人|企业|商户|公司)|出具方|grantor|principal|mandator|authori[sz](?:ing (?:party|entity|company|merchant)|er)|delegator|issuer)$/i,
 agent:/^(?:(?:被授权|被委托|受托|获授权|受权|指定|委托|授权|受托代收|被授权代收)?(?:收款代理|代收|代理收款|代理|收款)(?:方|主体|机构|单位|人|公司|企业|商户)|(?:受托|被授权|代理|受权|获授权|指定受托)(?:方|人|主体|公司|企业|单位)|(?:authori[sz]ed |designated |receiving |collection |collecting |payment |delegated )*(?:payee|agent|collector|recipient|party|grantee|delegate|mandatary|proxy|receiver))$/i,
 order:/^(?:(?:适用|关联|对应|授权|指定|绑定|涵盖|相关|交易|本次|当前|所属|适用的|本)(?:的)?)?(?:(?:订单|交易|单据)(?:流水号|编号|编码|号码|标识|号|id)?|单号|(?:(?:linked|applicable|related|covered|referenced|bound|authorized|authorised|mandate|target) )?(?:order|invoice|transaction)(?:[ #.-]*(?:id|number|no\.?|code|ref(?:erence)?|#))?)$/i,
 fee:/^(?:(?:授权|适用|代收|对应|许可|委托|收款|指定|限收|应收|本次|本单|受托|相关|所涉)?(?:费用项目|费用类别|费用名称|费用类型|费用名|费项|费目|费用项|收费项目|收费项|项目名称|费用|项目|款项|款项名称|服务项目|缴费项目|范围|代收范围|授权范围|款项用途|用途|应付项目)|(?:(?:approved|applicable|covered|authori[sz]ed|specified|permitted|collection|mandated|target|service|order) )?(?:fee|scope|charge|item|purpose|fee item|fee description|fee name|charge item|fee type|fee category|payment purpose|scope of collection))$/i,
 review:/^(?:(?:复核|审核|核对|核查|审查|审阅|核验|评估|查验|审定|查核|核对基准|确认|复查|截止|参考|基准|核查基准)(?:时点|日期|时间|日)?|(?:date of )?(?:review(?:ed)?|as of|audit|assessment|inspection|verification|check|evaluation|reference|cut[ -]?off)(?: date| day| on| cutoff| time| as of)?)$/i,
 paid:/^(?:支付日(?:期)?|付款日(?:期)?|payment date|date of payment|paid on)$/i,
 seen:/^(?:(?:已|首次|首度|初次|查验|系统首次|最早|向用户)?(?:出示|看到|呈示|可查|收件|展示|查验|呈交|查阅|披露|交付|提供|公示|显示|接收|可见|签收|呈现|收到|查看|送达|亮证)(?:记录|日期|时间|日|于|时点)?|(?:date |date of )?(?:first |initially )?(?:seen|shown|viewed|presented|displayed|provided|visible|available|received|sighted|disclosed|presentation|disclosure|visibility|display|receipt)(?: to (?:buyer|customer))?(?: on| at| date| day| time)?)$/i,
 start:/^(?:(?:有效期?|效期|有效期限|授权期|授权有效期|期限|授权|有效期自)?(?:开始|起始|起算|起效|生效|起|自|始|起始时间|起始日期)(?:日|日期|时间)?|(?:effective|from|valid from|validity start|validity from|start(?:s)?|begin(?:s)?|commencement)(?: date| on| day| from)?)$/i,
 end:/^(?:(?:有效期?|效期|有效期限|授权期|授权有效期|期限|授权)?(?:截止|终止|到期|结束|届满|止|至|失效|终)(?:日|日期|时间)?|(?:valid (?:to|until|through|thru)|validity end|end(?:s)?|expiry|expiration|expires|until|through|to)(?: date| on| day)?)$/i,
 id:/^(?:(?:授权委托书|文书|委托书|委托函|委托代收授权书|代收授权书|授权文书|授权书|授权函|授权文件|授权|文件|凭证|收款授权书|代收授权|代收委托书)(?:唯一)?(?:识别码|标识码?|编号|号码|号|id)|(?:(?:collection |written |signed )?(?:mandate|authority|authori[sz]ation|document|letter|doc|instrument)[ .-]*)?(?:id|no\.?|number|code|reference|ref\.?|#)|编号)$/i
};
const title=/(?:授权(?:委托)?(?:书|协议|文书|凭证|文件|函|证明)|委托(?:收款|代收)?(?:书|函|协议)|书面(?:代收)?授权|代收授权(?!方|人)|\b(?:mandate|authori[sz]ation|letter of authority|collection authority|authority to collect|power of attorney|agency agreement|delegation letter)\b)/i;
const foreign=/^(?:[【\[]?\s*(?:文件|附件|材料|文书|document|attachment|file|exhibit)\s*(?:no\.?|第|#)?\s*(?:\d+|[A-Z一二三四五])(?:[\]】.)\s：:-]|$)|银行回单|收款回单|收据|其他文书|付款凭证|发票|退票须知|核验单|合同摘要|项目清单|支付回执|电话记录|文书结束|授权书结束|发货单|end of |invoice\b(?! review| details| record| summary)|payment receipt|sales receipt|other document|rate card|event calendar|advertisement|unrelated\b)/i;
const renew=/^(?:重新授权|续授|重授|再次授权|再授权|接续|续接|重签|续发|续授权|恢复授权|re-?authori[sz](?:ation|es?)|renew(?:s|al)?|reissue(?:s)?)/i;
const replace=/^(?:替代|替换|取代|接替|更替|代替|supersedes?|replaces?|replacement|supersession)/i;
const neg=/禁止代收|未获授权|不授权|未授权|不予授权|无权|仅限开票|不得|已作废|无效|不包含|不包括|不涵盖|不适用|排除|除外|仅口头|口述|无书面|声明代收|不允许|未同意|不允许|非受托|(?:not|never) (?:permitted|allowed|valid|authori[sz]ed|empowered|granted)|may not|must not|cannot collect|exclud(?:es?|ed|ing)|except for|no authority|no written|invalid|voided|verbal only|oral only|denie[ds]|withdrawn|unsigned mandate|pending approval|for reference only/i;
const date=/\b(?:19|20|21)\d\d-\d\d-\d\d\b/g;
const missing=/^(?:空白|未填(?:写)?|未载|未列|无|空缺|不明|未知|不详|未提供|缺失|略|未列明|无记录|blank|omitted|unreadable|n\/a|unknown|not provided|not stated|missing|none|null|[-—]+)$/i;
const validDay=v=>typeof v==="string"&&/^[1-9]\d{3}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v+"T");
const tid=v=>/^[\p{L}\d][\p{L}\d._/-]{0,63}$/u.test(v);
module.exports=function strict(src,parent,parse,check,resolve){
 if(typeof src!=="string"||src.length>100000)throw new TypeError("short synthetic text required");
 let spans=[],events=[],warnings=new Set(),docs=[],lines=[0],cur,side=false;
 const add=s=>warnings.add(s);
 const make=(header)=>({header,n:docs.length+1,d:{},times:new Set(),bad:new Set()});
 const root=make(0);root.n=0;cur=root;
 for(let i=0;i<src.length;i++)if(src[i]==="\n")lines.push(i+1);
 function loc(o,k,start,end){
  let l=0,h=lines.length;
  while(l+1<h){let m=(l+h)>>1;if(lines[m]<=start)l=m;else h=m}
  return {doc:o.n,key:k,start,end,line:l+1,column:start-lines[l]+1};
 }
 function read(o,k,at,value){
  if(!value||missing.test(value))return;
  if(value.length>160||/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069?？*□…]/u.test(value))return o.bad.add("DAMAGED_"+k);
  if(["seen","start","end","paid","review","revoked"].includes(k)&&!validDay(value))return o.bad.add("BAD_DATE");
  if(["id","order","replaces","renews"].includes(k)&&!tid(value))return o.bad.add("BAD_ID");
  if(Object.hasOwn(o.d,k)&&o.d[k]!==value)o.bad.add("AMBIGUOUS_"+k);
  if(src.slice(at,at+value.length)!==value)throw Error("lost provenance");
  o.d[k]=value;spans.push(loc(o,k,at,at+value.length));
 }
 function timing(o,t,p){
  let times=[];
  if(/历史|存档|旧订单|归档|前笔|非本单|\b(?:history|historic(?:al)?|archive[d]?|prior order|previous order|other order)\b/i.test(t))times.push("HISTORY");
  if(/(?:支付|付款|结算|扣款)(?:完成|成功)?[之以]?后|付后|事后补|(?:after (?:the |first |initial )?(?:payment|paying|checkout)|post[- ]pay(?:ment)?)/i.test(t))times.push("POST");
  if(/(?:支付|付款|结算|扣款)(?:操作|完成)?[之以]?前|付前|(?:prior to |before )(?:the |any |first |initial |this |making )*(?:payment|paying|checkout|transfer)|pre[- ]pay(?:ment)?/i.test(t))times.push("PRE");
  if(times.includes("PRE")&&/(?:[:：=]\s*(?:否|不|无|未|待|不详|false\b|no\b|n\/a|unknown)|\b(?:false|no|not verified)\s*$|未曾|并不|没有|未提供|未能|从未|未予)/i.test(t))times.push("UNKNOWN");
  if(/不确定|并非|无法|不清楚|未能|没有|未展示|未出示|未在|并未|是否|时间未知|unknown|unconfirmed|uncertain|unclear|not (?:shown|displayed|presented|provided|seen|before|visible)|no evidence|never shown|not prior/i.test(t))times.push("UNKNOWN");
  if(/签发|开具|签署|issued|generated|signed on/i.test(t)&&!/出示|展示|看到|shown|seen|visible|displayed/i.test(t))times=times.filter(v=>v!=="PRE");
  for(let v of times){o.times.add(v);events.push(loc(o,v,p,p+t.length))}
 }
 let sections=0;
 for(const part of src.matchAll(/[^\n\r;；|｜\t。]+/g)){
  const t=part[0].trim(),p=part.index+part[0].indexOf(t);if(!t)continue;
  if(t.length>1024||++sections>3000){add("FORMAT_LIMIT");break}
  const hit=t.match(/^(.{1,68}?)\s*[:：=]\s*(.*)$/);
  const label=(hit?.[1]??"").trim(),v=(hit?.[2]??"").trim(),at=p+t.length-v.length;
  let k=label.replace(/^(?:本次|本单|当前订单的|实际|当前|本笔|当前的|the |actual |current |this )/i,"").replace(/\s+/g," ").replace(/(?:（付款前）|\(pre[- ]payment\))$/i,"").trim();
  // Strip time qualifiers only on a root review key. Do not copy its PRE into
  // any document. A signature label is neither a principal nor an authenticator.
  if(cur===root){
   const short=k.replace(/^(?:首次|本次|首笔)?(?:付(?:款|费)|支付|交易|结算)(?:之|以)?前(?:的)?/,"").replace(/^(?:pre[- ]?(?:payment|checkout)|before (?:the |first )?payment)[ -]+/i,"").replace(/[\s（(]*(?:首次付款前|付款前|支付前|pre[- ]?payment|before (?:first |the )?payment)[）)]?$/i,"").trim();
   if(slots.review.test(short))k=short;
  }
  if(cur&&cur!==root&&/^(?:(?:授权方|委托方|授权人|委托人|出具方)?(?:签署|签章|签名|盖章|签字)(?:状态|情况)?|(?:(?:grantor|principal|issuer)(?:'s)? )?(?:signature|signing|signed)(?: status)?|signed by grantor)$/i.test(k)){
   if(!/^(?:已签署|签署完毕|已签章|已签名|已签字|已盖章|是|signed|present|yes|executed|affixed)$/i.test(v))cur.bad.add("SIGNATURE_UNRESOLVED");
   events.push(loc(cur,"SIGNATURE_NOTE",p,p+t.length));continue;
  }
  const rel=k.replace(/^(?:(?:已?撤销(?:原件|原授权|原文书)?后|撤回后|明确|本授权书|本授权|本文件|本件|本书|本次|本份|explicitly |this mandate |after revocation[ ,:-]+))+/i,"");
  const relation=renew.test(rel)||/^(?:原授权书|原授权|原文件|原文书|旧授权书|原委托书)(?:编号|号)?[（(](?:续授|再授权|重新授权)[）)]$/.test(rel)?"renews":replace.test(rel)?"replaces":null;
  const looksId=slots.id.test(k);
  const isNote=/^(?:备注|状态|说明|出示时间|出示情况|材料来源|文书状态|时间说明|文件备注|授权状态|时间|时点|材料时点|note|remarks?|statement|document note|visibility|timing|status|presentation|filing note|authority|when shown)$/i.test(k);
  const heading=title.test(t)&&!looksId&&!relation&&!isNote&&
   !/^(?:授权书|委托书|mandate|authorization)(?:展示日期|出示日期|生效日期|签发日|状态|撤销日| status| start| end| date| expiry| validity| seen)/i.test(t)&&
   (!hit||/^[【\[]|^(?:文件|文书|授权书|附件|授权委托书|委托书|document|mandate|authorization|attachment)\s*[#(（]?[A-Z0-9一二三四五]/i.test(t)||!v);
  if(/^(?:新订单|另一笔订单|其他订单|第二笔订单|new order|another order|other order|second order)\b/i.test(t)||/^新订单|另一笔交易|第二笔订单/.test(t))add("OTHER_ORDER");
  if(foreign.test(t)&&!heading&&!looksId&&!relation&&!(cur===root&&slots.order.test(k))){
   cur=null;side=true;
   if(/登记簿|撤销|撤回|作废|register|revocation|cancellation|dispute|supersed/i.test(t))add("EXTERNAL_REGISTER");
   if(/无书面|口头|口述|unsigned mandate/i.test(t))add("NO_WRITTEN_AUTHORITY");
   events.push(loc(root,"OTHER_SECTION",p,p+t.length));continue;
  }
  if(heading){
   if(/撤销通知|撤销公告|作废通知|revocation notice|revoked mandate|withdrawal notice|cancellation notice/i.test(t))add("REVOCATION_NOTICE");
   if(docs.length>=64){add("SECTION_LIMIT");break}
   cur=make(p);side=false;docs.push(cur);events.push(loc(cur,"HEADER",p,p+t.length));
   if(neg.test(t)||/并未授权|非授权|口头|仅口述|草稿|申请书|未签|draft|request|cancelled|void\b/i.test(t))cur.bad.add("DISPUTED_HEADER");
   timing(cur,t,p);
   // A bracketed or ordinal section number is never a document ID.
   const explicit=t.match(/(?:授权(?:委托)?书|授权函|委托书|\bmandate\b|\bauthori[sz]ation\b)\s+(?:#\s*)?([a-z]+[-/]?\d[\w./-]*)(?=[\s(（】\]]|$)/i);
   if(explicit)read(cur,"id",p+explicit.index+explicit[0].lastIndexOf(explicit[1]),explicit[1]);
   if(hit&&v&&!title.test(v)&&!/^(?:PRE|POST|HISTORY|付款前|支付前|shown |presented |before )/i.test(v))cur.bad.add("UNPARSED_HEADING");
   continue;
  }
  if(side||!cur){
   if(relation||/撤销日期|撤回授权|已经撤销|已撤销|revoked on|revocation date|voided/i.test(t))add("ORPHAN_LIFECYCLE");
   continue;
  }
  if(neg.test(t)||/未签署|未签章|未签名|未签字|未盖章|未生效|未于付款前|未在支付前|未在付款前|并非付款前|否认代收|不代收|不涉及代收|不允许|未委托|未签署|无授权|未被授权|未授权|无权收款|无代收|(?:not|never) (?:been )?(?:appointed|granted|entitled)|no mandate|not a mandate|denies (?:agency|collection)|may only issue|no permission/i.test(t))cur.bad.add("NEGATED_SCOPE");
  if(cur!==root){
   if(relation||looksId){
    if(relation&&/(?:未|不是|否认|不再|非|尚|不替代|待定|否|无关|不适用|待确认|拟|pending|never|not |denied|draft|proposed|conditional)/i.test(label))cur.bad.add("DISPUTED_TRANSITION");
    const clean=v.replace(/^(?:(?:原|旧|被撤销)?(?:文书|授权书|授权|委托书)(?:编号|号)?|(?:mandate|document|authorization)(?: id| no\.?)?)\s*#?\s*/i,"").replace(/[.。]$/,"");
    if(!clean||missing.test(clean)||/^(?:unknown|unreadable|redacted|待核实)$/i.test(clean))cur.bad.add("UNKNOWN_REFERENCE");
    else read(cur,relation||"id",at+v.indexOf(clean),clean);
    continue;
   }
   if(/取代|替代|替换|重新授权|再授权|续授|重授|supersed|replac|renew|re-?authori[sz]|reissue/i.test(t))cur.bad.add("UNPARSED_TRANSITION");
   if(/^(?:当前订单|订单概览|订单详情|本单合同|当前合同|本次收款|其他订单|order details|current order|current contract|current payee|order summary)/i.test(t))cur.bad.add("ORDER_BOUNDARY");
   if(!slots.fee.test(k)&&!slots.grantor.test(k)&&!slots.agent.test(k))timing(cur,t,p);
   if(/撤销|撤回|revok|revocation|作废|cancelled/i.test(t)){
    const ds=[...t.matchAll(date)];
    if(/(?:未被?撤[销回]|无撤销|没有撤销|尚未撤销|撤销(?:状态)?\s*[:：]?\s*(?:无|否)|\bnot (?:been )?revoked\b|\bunrevoked\b|\bno revocation\b|\bnever revoked\b|revocation(?: status)?\s*[:=]\s*(?:no|none)\b|revoked\s*[:=]\s*(?:false|no)\b)/i.test(t)){
     if(cur.d.revoked!=null||/(?:已撤销|已撤回|撤销日期|撤销日|revoked (?:on|since)|revocation date)/i.test(t))cur.bad.add("REVOCATION_CONTRADICTION");
     cur.d.revoked=null;events.push(loc(cur,"NOT_REVOKED",p,p+t.length));
     if(ds.length===1)read(cur,"statusDay",p+ds[0].index,ds[0][0]);
     if(ds.length>1)cur.bad.add("STATUS_DAY_AMBIGUOUS");
    }else if(ds.length===1)read(cur,"revoked",p+ds[0].index,ds[0][0]);
    else cur.bad.add("UNCLEAR_REVOCATION");
    continue
   }
   if(/^(?:有效期(?:限)?|授权有效期|授权期限|validity(?: period)?|valid (?:from|period)|term|period)$/i.test(k)){
    let ds=[...v.matchAll(date)];
    if(ds.length===2){read(cur,"start",at+ds[0].index,ds[0][0]);read(cur,"end",at+ds[1].index,ds[1][0]);continue}
   }
  }
  const field=(cur===root?["contract","payee","order","fee","review","paid"]:["grantor","agent","order","fee","seen","start","end"]).find(a=>slots[a].test(k));
  if(!field){
   if(cur===root&&/^(?:授权方|受托方|授权人|代理人|grantor|agent|principal|order id of mandate)/i.test(k))add("ORPHAN_BODY");
   if(cur!==root&&/^(?:status|authority|授权事项|授权内容|说明|备注|出示情况|材料时点|时点|文书状态|presentation|timing|文件备注|document note|filing note|材料来源|有效期说明)$/i.test(label))continue;
   if(cur!==root&&/授权人|授权方|被授权|受托|代收方|订单号|付款时间|收款人|grantor|agent\b|order id|payee|payment date|start date|expiry date|seen on/i.test(label))cur.bad.add("UNKNOWN_FIELD");
   continue;
  }
  if(["seen","start","end","review","paid"].includes(field)){
   const ds=[...v.matchAll(date)];
   if(ds.length===1)read(cur,field,at+ds[0].index,ds[0][0]);
   else if(ds.length>1)cur.bad.add("MULTIPLE_DATES");
   continue
  }
  if(/[:：=]|(?:不含|除外|仅作|除去|仅为|except|excluding)/i.test(v))cur.bad.add("COMPOUND_FIELD");
  else read(cur,field,at,v);
 }
 for(const w of root.bad)add(w);
 const x={...root.d,declared:null,documents:[]},review=x.review,pay=x.paid;
 if(pay&&review&&pay<review)x.review=pay;
 for(const o of docs){
  const d=o.d;
  d.timing=o.times.size===1?[...o.times][0]:"UNKNOWN";
  if(o.times.size>1)add("MIXED_TIMING");
  if(!["POST","HISTORY"].includes(d.timing)){
   if(d.statusDay&&d.seen&&d.statusDay>d.seen)add("UPDATED_AFTER_DISPLAY");
   for(let w of o.bad)add(w);
   if(d.statusDay&&(!validDay(d.statusDay)||d.statusDay>x.review))add("STATUS_AFTER_CUTOFF");
   if(d.timing==="PRE"&&d.seen&&pay&&d.seen>pay)add("LATE_DISPLAY");
  }
  x.documents.push(d);
 }
 const prior=parse(src,check,parent);
 if(prior.warnings.includes("MULTI_ORDER")||prior.warnings.includes("REVOCATION_CONTRADICTION"))add("R31_CONTRADICTION");
 const z=resolve(x,check);
 if(z.proof==="LINKED"){
  if(!docs.length||!spans.filter(s=>s.doc===0).every(s=>s.end<=docs[0].header))add("ROOT_PROVENANCE");
  for(const o of docs){
   if(o.d.timing!=="PRE")continue;
   const end=docs[o.n]?.header??src.length;
   if(!events.some(s=>s.doc===o.n&&s.key==="PRE")||[...spans,...events].some(s=>s.doc===o.n&&(s.start<o.header||s.end>end)))add("BOUNDARY");
  }
  if(!["grantor","agent","order","fee","start","end","seen"].every(k=>spans.some(s=>s.doc===z.witness&&s.key===k))||
   !events.some(s=>s.doc===z.witness&&s.key==="NOT_REVOKED"))add("NO_INDEPENDENT_PROOF");
  if(warnings.size){
   z.proof="PARTIAL";z.reason="INCOMPLETE";z.cause="LAYOUT_REVIEW";z.witness=null;z.links=[];
   for(let d of z.documents)if(d.role!=="EXCLUDED")d.role="UNRESOLVED";
  }
 }
 return {...z,channel_state:parent.channel_state,warnings:[...warnings],spans,events,evidence_level:"SYNTHETIC_LABELLED_TEXT_ONLY"};
};