"use strict";
// R31 — synthetic OCR only. All positions refer to the UNMODIFIED input.
// Intervals are zero-based UTF-16 [start,end). No raw text is emitted.
const RX={
 title:/授权(?:委托)?(?:书|函|凭证|文件|材料|协议|证明|单|文书|文本|记录|页)|委托(?:收款|代收)?(?:书|函|协议|凭证|文件|合同|单)|代收(?:协议|凭证|委托文件|授权(?:证明|文书)?(?!方|人))|书面(?:代收)?授权|收款授权|授权代收(?:书|函|协议)|\b(?:mandate|authorization|authorisation|power of attorney|agency mandate|authority letter|letter of authority|authority to collect|collection authority|agency agreement|delegation letter|collection agreement)\b/i,
 docId:/^(?:[【\[(#（\s—-]*)(?:文件|文书|材料|附件|凭证|授权书|授权函|委托书|document|letter|mandate|attachment)\s*(?:编号|no\.?|#|第)?\s*[A-Z\d一二三四五甲乙丙]+(?=[\s:：）】\].、\-—]|$)/i,
 noPaper:/无(?:任何|相关|代收|有效|书面|委托)*(?:授权|材料|文书|凭证|文件)|没(?:有|有提供)|未(?:出示|见到?|附|提供|上传|显示|展示|提交|披露|签发)|仅(?:口头|声明)|不提供|没有出示|\b(?:no|without|neither)\b.{0,35}\b(?:document|written|letter|mandate|authori[sz]ation|agreement|proof)|\b(?:not (?:shown|presented|supplied|provided|displayed)|absent)\b/i,
 hist:/上(?:一单|一笔|笔|个订单|次订单)|前次|前一订单|前笔订单|历史|过往订单|往期|旧(?:订单|单|档|材料|授权|文书|交易|票据|附件)|他单|另(?:一笔|一订单)|归档|非本单(?:材料|附件|文书)|\b(?:historic(?:al)?|old|prior(?!\s+to)|previous|archived?|earlier order|other order|past order|unrelated order)\b/i,
 post:/(?:付款|付费|支付|扣款|交易)(?:成功|完成)?[之以]?后|付后|事后补|晚于(?:本单|本次)?(?:付款|支付)|\b(?:post[- ]?payment|after (?:the |this |any )?(?:payment|paying|funds|checkout|transaction|order was paid)|once paid|already paid)\b/i,
 pre:/(?:付款|支付|付费|扣款|交易|结算)(?:操作|完成)?[之以]?前|付前|早于(?:本次|本单)?(?:付款|支付)|\b(?:pre[- ]?pay(?:ment)?|before (?:the |first |any |making |this |initial )*(?:payment|paying|funds|checkout|transfer|money)|prior to (?:the )?payment)\b/i,
 unsure:/时间(?:未知|不明|未记|不详)|(?:不能|无法|不确定|不知|未能|未确认|并非|不是).{0,18}(?:前|见|时点|时间)|是否.{0,12}前|不清楚|not (?:shown |provided |visible )?before|unclear when|timing unknown|unknown timing|cannot confirm|no evidence of|uncertain when/i,
 orderHead:/^(?:[【\[〔#—\s-]*)(?:(?:本次|当前|本单|新)(?:交易|订单|结算|核对|付款页)|(?:当前|本单)信息|current (?:order|transaction|checkout)|new order|order details|checkout summary|order summary|交易核对单|订单复核表|收银台)(?![号编])/i,
 unrelated:/^(?:[【\[〔#—\s-]*)(?:物流单|发票(?:预览|详情)|快递单|其他文书|收据预览|商品宣传|广告|支付回执|shipping (?:receipt|label)|invoice(?: preview)?(?:$|\s*[|｜])|other document|advertisement|unrelated receipt)/i,
 stop:/^(?:[【\[〔#—\s-]*)(?:文书结束|授权书结束|附件结束|历史结束|历史订单结束|end of (?:document|mandate|history)|end mandate)/i,
 shown:/可见|展示|出示|提供时间|呈示|亮出|展示于|送达时间|公示|显示|披露|查看|呈现|送达|查阅|看见|\b(?:seen|shown|showing|display(?:ed)?|visibility|visible|presented|provided|disclosed|disclosure|available|made available)\b/i,
 oral:/口头|口述|声称|声明|说法|自称|宣称|电话记录|\b(?:verbal|verbally|oral|orally|claim(?:ed|s)?|said|states?|statement|declaration)\b/i,
 deny:/否认代收|未授权代收|不代收|拒绝代收|无代收关系|不涉及代收|非代收|denies (?:agency|collection)|denied agency|not acting as|no collection agency/i,
 noRev:/未被?撤(?:销|回)|尚未撤销|无撤销|没有撤销|(?:已?撤销|撤销状态)\s*[:：=]?\s*(?:无|否|未)|\b(?:not (?:been )?revoked|unrevoked|no revocation|never revoked|revocation(?: status)?\s*[:=]?\s*(?:no|none)|revoked\s*[:=]?\s*(?:no|false))\b/i,
 revoke:/撤销|撤回|作废|吊销|revok|revocation|cancelled|withdrawn/i,
 valid:/有效|效期|期限|起止|生效|起效|到期|失效|截止|起始|授权期|开始日期|终止|届满|自\s*\d|valid|period|term\b|effective|expir|through|until|\b(?:start|end|from|ends|starts|begin|begins)\b/i,
 review:/核查|核对|复核|基准日|审阅|核准日|比对日|审核|核验|审查|查询日|评估日|交易日|日期基准|review|checked|check date|inspection|verification|as of|evaluation date|reference date/i,
 date:/\b(?:19|20|21)\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?!\d)/g,
 missing:/未知|不详|无法|未提供|未列|未注明|未说明|缺失|省略|为空|未填|不清|模糊|残缺|被遮|遮挡|未见|不明|空白|看不|疑似|不可辨|不完整|[□?？*…]|^[-—_/]+$|^(?:无|null|none|n\/a|blank|absent)$|\b(?:unknown|hidden|cropped|blurred|illegible|missing|obscured|unreadable|redacted|not (?:given|available|shown|listed|provided|stated|specified))\b/i
};
const keys={
 contract:/合同(?:签约|签订|服务提供|服务|相对|提供|履约|销售)?(?:方|人|主体|公司|单位|企业|商户|商家|机构|提供者|提供商|名称)|签约(?:方|主体|公司|单位|企业|商户|商家)|合约(?:方|主体|服务方)|服务(?:商|方|提供者|提供商|提供方|主体)|协议(?:主体|方)|\b(?:contract(?:ual|ing|ed)?(?:\s+(?:with|service|party|entity|signatory|counterparty|firm|company|merchant|seller|vendor|supplier|principal|provider|holder|business|name)){0,4}|service provider|seller|vendor|merchant|supplier|counterparty)\b/i,
 payee:/收款(?:账户名称|账户户名|账户名|户名|主体|企业|单位|商户|方|人|公司|名称|商家|账户)|入账方|资金接收(?:方|企业)|钱款接收方|结算商户|商户收款名|收款账号名称|\b(?:payee(?: name)?|recipient(?: of payment)?|payment recipient|receiving (?:firm|party|company|entity|account)|beneficiary|receiver|payment collector|collector)\b/i,
 grantor:/授权(?:委托)?(?:方|人|主体|单位|企业|商户)|委托(?:方|人|主体|企业|单位|商户)|出具方|\b(?:grantor|principal|issuer|authori[sz]er|mandator|delegator|authori[sz]ing (?:party|company|entity|business|merchant))\b/i,
 agent:/被授权(?:代收|收款)?(?:方|人|主体|单位|企业|商户)|指定代收方|获授权方|授权代收人|获授权代收方|代收受托方|受托(?:代收|收款)?(?:方|人|主体|单位|企业)|受权(?:方|人)|代理(?:人|方)|代收(?:方|人|主体|商户|单位)|\b(?:authori[sz]ed (?:collect(?:ing|or)|payee|agent|entity|party|recipient|delegate|company)|collection agent|designated collector|collector|grantee|delegatee?|agent|delegated collector|mandatary|authori[sz]ee)\b/i,
 order:/(?:订单|本单|交易|单据)(?:流水号|编号|号码|编码|代码|号|标识|ID)|单号|单号编码|订单(?=[\s:：=/#]|\w)|\b(?:order|invoice|transaction)(?:\s*(?:ID|number|code|no\.?|ref(?:erence)?))?\b/i,
 fee:/本次应付项目|(?:本次|本单|当前)?(?:费用项目|应付项目|费用项|收费项目|费用名称|服务项目|订单项目|支付项目|款项用途|付款用途|用途|项目名称|项目|款项|费用|应付)|金额|(?:授权|代收|收款|许可|适用|委托)(?:范围|项目|事项|内容|费用|款项)|限收款项|范围|\b(?:scope(?: of (?:collection|authorization))?|authori[sz]ed (?:charge|fee|item|scope|purpose)|covered (?:charge|fee|item)|fee(?: item| name)?|charge(?: item)?|purpose|item|service description|payment for|amount due|due for|limited to|payment purpose|service fee)\b/i
};
const cleanEdge=/^[\s:=：→/—#·【】〔〕\[\]「」《》()（）"'“”]+|[\s.,，。；;】〕\]」》"'“”]+$/gu;
function span(src,i,j){
 let raw=src.slice(i,j),v=raw.replace(cleanEdge,"");
 if(!v)return null;
 let start=i+raw.indexOf(v);return {start,end:start+v.length};
}
function segment(s){
 // Only split table columns at an anchored field, keep punctuation inside names.
 let sep=/\r?\n|[;；。]|[|｜]\s*(?=[^|｜\r\n]+[:：=])|[，,、]\s*(?=(?:本单|订单|收款|合同|核查|授权|委托|受托|被授权|代收|有效|展示|到期|生效|撤销|复核|范围|order\b|payee\b|grantor\b|agent\b|principal\b|scope\b|date\b|contract\b|authorized\b|revoked\b|valid\b|review\b|fee\b)\s*[^,，：:\n]{0,14}[:：=])|(?:\s+[\/]\s+|[\t　]+| {2,}| [·] )(?=(?:当前|本单|合同|签约|收款|订单|对应订单|授权|被授权|代收|委托|受托|代理|有效|到期|生效|审核|核查|核对|复核|撤销|未撤销|尚未撤销|出示|展示|时间|费用|范围|支付|付款|order\b|payee\b|invoice\b|contract\w*\b|date\b|principal\b|grantor\b|auth\w*\b|agent\b|collector\b|review\b|scope\b|valid\w*\b|fee\b|amount\b|expires?\b|start\b|end\b|seen\b|shown\b|display\w*\b|not revoked|revok\w*\b))/gi;
 let pieces=[],last=0;
 function add(end){
  let raw=s.slice(last,end),t=raw.trim();
  if(t)pieces.push({at:last+raw.indexOf(t),t});
 }
 for(let m of s.matchAll(sep)){add(m.index);last=m.index+m[0].length}
 add(s.length);let out=[];
 for(let p of pieces){
  // Distinguish a label | value pair from the next labelled cell.
  let cut=0;
  for(let m of p.t.matchAll(/[|｜]/g)){
   let tail=p.t.slice(m.index+1),next=tail.trimStart();
   if(!next||!(/^(?:(?:当前|本次|本单|对应|关联|适用|该笔|本笔)?(?:订单|签约方|合同方|合同主体|收款[方人]|费用|项目|付款日期|核查|复核|审核|授权|被授权|代收|委托|受托|到期|生效|有效|显示|展示|付款前)|order\b|payee\b|contract\b|fee\b|review\b|agent\b|principal\b|grantor\b|scope\b|valid\b|shown\b|seen\b|authorized\b|start\b|end\b|revoked\b|not revoked\b)/i.test(next)))continue;
   let cur=p.t.slice(cut,m.index),part=cur.trim();
   if(part)out.push({at:p.at+cut+cur.indexOf(part),t:part});cut=m.index+1;
  }
  let last=p.t.slice(cut);if(last.trim())out.push({at:p.at+cut+last.indexOf(last.trim()),t:last.trim()});
 }
 return out;
}

function extract(src,check,parent={}){
 if(typeof src!=="string"||src.length>100000)throw new TypeError("short OCR text required");
 const rows=[0];for(let i=0;i<src.length;i++)if(src[i]==="\n")rows.push(i+1);
 function loc(a,b){
  let lo=0,hi=rows.length;
  while(hi-lo>1){let mid=(lo+hi)>>1;if(rows[mid]<=a)lo=mid;else hi=mid}
  return {start:a,end:b,line:lo+1,column:a-rows[lo]+1};
 }
 let docs=[],spans=[],events=[],warnings=new Set;
 function create(at,kind){
  let obj={index:docs.length,kind,at,fields:new Map(),timings:new Set(),negative:false,ended:false};
  docs.push(obj);return obj;
 }
 const root=create(0,"order");
 let cur=root,pending=null,history=false,orderClosed=false,deny=false,flag=false;
 function event(d,key,p){events.push({doc:d.index,key,...loc(p.at,p.at+p.t.length)})}
 function put(d,key,start,end){
  if(start<0||end<=start||end>src.length)return;
  let val=src.slice(start,end);
  if(RX.missing.test(val)||val.length>160)return;
  let a=d.fields.get(key)||[];
  if(a.some(x=>x.start===start&&x.end===end))return;
  a.push({start,end});d.fields.set(key,a);
  spans.push({doc:d.index,key,...loc(start,end)});
 }
 function recordTime(d,p,kind){
  event(d,kind,p);
  if(kind)d.timings.add(kind);
 }
 function time(t){
  if(RX.hist.test(t))return "HISTORY";
  if(RX.unsure.test(t))return "UNKNOWN";
  if(RX.post.test(t))return "POST";
  if(RX.pre.test(t))return "PRE";
  return null
 }
 function val(d,k){
  let fields=d.fields.get(k)||[];
  if(!fields.length)return undefined;
  const a=[...new Set(fields.map(r=>src.slice(r.start,r.end)))];
  if(a.length!==1){warnings.add("AMBIGUOUS_"+k);d.bad=true;return undefined}
  return a[0];
 }
 function heading(t){
  return !RX.noPaper.test(t)&&!/(?:未|无|没有)(?:任何)?(?:书面)?(?:代收)?授权|no written|not a mandate/i.test(t)&&
    (RX.docId.test(t)||RX.title.test(t)&&!/(?:授权|委托)书(?:编号|号|有效期|展示日|订单|范围|签发日)|^(?:mandate|authori[sz]ation) (?:id|no\.|number|scope|date|term|period|validity|start|end|order|reference|shown on|expires)\b/i.test(t));
 }
 function dates(p,d){
  let {t,at}=p;
  let ds=[...t.matchAll(RX.date)];
  if(!ds.length)return;
  for(let i=0;i<ds.length;i++){
   let m=ds[i],start=at+m.index;
   let label=t.slice(i?ds[i-1].index+ds[i-1][0].length:0,m.index);
   let k;
   if(d===root){
    if(RX.review.test(label)||/^(?:date|日期|audit|as at|today|核查时点|审核时间)/i.test(label))k="review";
   }else{
    if(RX.revoke.test(label)&&!RX.noRev.test(label)&&!/(?:有效期|validity).{0,10}(?:撤销状态|revocation)/i.test(label))k="revoked";
    else if(/截止|至|止日|到期|终止|失效|结束|届满|through|expires?|expiry|\bend(?:s| date)?\b|\bto\b|until/i.test(label)&&!RX.shown.test(label))k="end";
    else if(/^(?:\s*[:：|])?(?:自|起算)/.test(label))k='start';
    else if(RX.valid.test(label)&&!RX.shown.test(label))k="start";
    else if(i>0&&/^[\s\-–—~～到至/]+$/.test(label)&&RX.valid.test(t))k="end";
    else if(RX.shown.test(label)||RX.shown.test(t)&&ds.length===1||RX.pre.test(label)||RX.post.test(label)||/展示日|见证日|visibility date/i.test(label))k="seen";
   }
   if(k)put(d,k,start,start+m[0].length)
  }
 }
 function parseValue(p,d){
  const {t,at}=p;
  const roles=d===root?["contract","payee"]:["grantor","agent"];
  let choices=[];
  for(const key of [...roles,"order","fee"]){
   let rx=new RegExp(keys[key].source,"ig");
   for(let m of t.matchAll(rx)){
    const i=m.index+m[0].length,before=t.slice(0,m.index),after=t.slice(i);
    if(key==="order"&&/^(?:\s*(?:[:：=#|｜/→—-]\s*)?)(?:[A-Za-z0-9][A-Za-z0-9_.\-\/]*\d[\w.\-\/]*|\d+)/.test(after)===false)continue;
    if(key!=="order"&&before.length>32&&!/[:：=]/.test(after.slice(0,3)))continue;
    if(key==="fee"&&/^(?:支付|付款|展示|有效期|已选|可用|授权方|受托方)/.test(before)&&!/(范围|项目|用途)/.test(m[0]))continue;
    if((key==="agent"||key==="grantor")&&/(?:不是|非|not |incorrect )$/i.test(before))continue;
    if(/^(?:[:：=\s|｜/→—#·【】\[\]-]|为|是)/.test(after)||/[\u4e00-\u9fff]$/.test(m[0])&&after.length){
     if((key==='grantor'||key==='agent'||key==='payee'||key==='contract')&&/[:：]/.test(before)&&!/^\s*[:：=]/.test(after))continue;
     let strong=/^\s*[:：=|｜/→]/.test(after);
     choices.push({key,begin:i,pos:m.index,strong})
    }
   }
  }
  if(!choices.length)return;
  choices.sort((a,b)=>a.pos-b.pos);
  let picked=[choices[0]];
  for(let q of choices.slice(1)){
   let last=picked[picked.length-1];
   if(q.strong&&q.pos>last.begin+1&&/[\s,，|｜]/.test(t[q.pos-1])&&q.key!==last.key)picked.push(q)
  }
  for(let j=0;j<picked.length;j++){
   let {key,begin}=picked[j],end=picked[j+1]?.pos??t.length;
   let chunk=t.slice(begin,end);
   let front=chunk.match(/^[\s:：=→#·|｜\/【】\[\]—]*(?:(?:为|是|名称[:：]|is\s+)\s*)?/i)[0].length;
   begin+=front;chunk=t.slice(begin,end);
   if(key==="order"){
    let v=chunk.match(/^[A-Za-z0-9][A-Za-z0-9_.\/-]*/)?.[0]?.replace(/[.\/]+$/,"");
    if(v&&/\d/.test(v)&&!/[?*□…]/.test(chunk[v.length]||"")&&!/^\d{4}-\d\d-\d\d$/.test(v))put(d,key,at+begin,at+begin+v.length);
    continue;
   }
   if(key==="fee"){
    let q=chunk.match(/^(?:(?:明确)?(?:仅限于|仅限|包括|仅可|仅|代收|收取|限于|涵盖|覆盖|适用|代为收取|限收)|(?:collection of|collect(?:ion)?|for|only|the|limited to|covers?|includes?)\s+|[:： ])+/i);
    if(q)begin+=q[0].length;
    let cut=t.slice(begin,end).search(/\s+(?:only\b|for (?:this )?order|[¥$￥€])|[，,;；]|（[¥￥$]|[¥￥$]/i);
    if(cut>=0)end=begin+cut;
    if(/不包括|不含|排除|除外|不覆盖|excludes?|not covered|except /i.test(t))d.excludedScope=true;
   }
   if(key!=="fee"){
    let cut=t.slice(begin,end).search(/[|｜]|[,，]\s*(?:本单|受托|代收|授权|订单|order|agent|valid)|\s+(?:—|(?:is |was )?authori[sz]es?\b|to collect\b)/i);
    if(cut>=0)end=begin+cut;
   }
   let q=span(src,at+begin,at+end);if(!q)continue;
   let value=src.slice(q.start,q.end);
   if(/[|｜=:：]|(?:预览|页面|信息页|订单核对|付前|口述|声明|已展示|付款前|有效期|before payment|shown on|review date)/i.test(value))continue;
   if(key!=="fee"&&(!/[a-z\u4e00-\u9fff]/i.test(value)||/^\d{4}-\d\d-\d\d/.test(value)))continue;
   put(d,key,q.start,q.end)
  }
 }

 let pieces=segment(src);
 function body(t){return keys.grantor.test(t)||keys.agent.test(t)||/授权范围|授权项目|委托项目|授权订单|有效期|委托时限|authorized order|valid from|\bscope\b/i.test(t)}
 function anyFields(d){return d&&[...d.fields.keys()].some(k=>k!=="seen")}
 function apply(d,p){
  const t=p.t,when=time(t);
  if(when&&(RX.shown.test(t)||RX.pre.test(t)||RX.post.test(t)||RX.hist.test(t)))recordTime(d,p,when);
  if(RX.noRev.test(t)){d.negative=true;event(d,"NOT_REVOKED",p)}
  else if(RX.revoke.test(t)&&!/\d{4}[-/.年]/.test(t))d.revUnclear=true;
  dates(p,d);
 }
 for(let i=0;i<pieces.length;i++){
  const p=pieces[i],{t,at}=p;
  let when=time(t),isHeading=heading(t),oral=RX.oral.test(t);
  if(/^(?:contract\s*[|｜]\s*合同|合同\s*[|｜]\s*contract)$/i.test(t))continue;
  if(RX.stop.test(t)||RX.unrelated.test(t)){cur=null;history=false;pending=null;continue}
  if(RX.orderHead.test(t)&&!isHeading&&!when&&!RX.shown.test(t)){
   if(cur!==root&&/新订单|new order/i.test(t)){orderClosed=true;warnings.add("MULTI_ORDER")}
   cur=root;history=false;pending=null;
  }
  if(RX.hist.test(t)&&!isHeading&&!RX.shown.test(t)){
   history=true;cur=null;pending=p;continue
  }
  if(oral||RX.deny.test(t)||RX.noPaper.test(t)){
   if(cur===root&&when!=="POST"&&when!=="HISTORY"&&RX.deny.test(t))deny=true;
   if(!isHeading||RX.noPaper.test(t)){pending=null;continue}
  }
  if(isHeading){
   // A time caption plus a title can describe ONE section; a body or a
   // second numbered section ends it unconditionally.
   const caption=RX.shown.test(t)&&/(?:以下|下列|如下|following|below|attached)/i.test(t);
   if(caption&&heading(pieces[i+1]?.t||"")){pending=p;continue}
   let merge=cur&&cur!==root&&!anyFields(cur)&&!RX.docId.test(t)&&
    (cur.intro||/^(?:收款授权书|代收授权书|mandate|collection mandate)$/i.test(t)&&/^(?:Mandate|收款授权书)$/i.test(cur.heading));
   if(!merge)cur=create(at,"document");
   cur.heading=t;cur.intro=caption||RX.docId.test(t)&&!RX.title.test(t);
   event(cur,"HEADER",p);
   if(history){cur.timings.add("HISTORY");history=false}
   if(pending){apply(cur,pending);pending=null}
   apply(cur,p);
   // Parse trailing fields on the same line only with clear data labels.
   if(body(t)&&/[:：=]/.test(t)&&!RX.oral.test(t))parseValue(p,cur);
   continue
  }
  if((when||RX.shown.test(t))&&heading(pieces[i+1]?.t||"")&&
      (cur===root||!cur||/以下|下列|如下|following|below|next/i.test(t))){
   pending=p;continue
  }
  if(!cur)continue;
  if(cur!==root&&((/^新订单|^new order/i.test(t))||/^(?:其他订单|另一笔交易)/.test(t))){orderClosed=true;cur=null;continue}
  if(cur===root&&when&&(RX.shown.test(t)||RX.post.test(t))&&!RX.review.test(t)){pending=p;continue}
  if(cur===root&&body(t)&&!keys.contract.test(t)&&!keys.payee.test(t)){
   // Orphaned body: preserve offsets without allowing an unheaded link.
   cur=create(at,"orphan");warnings.add("ORPHAN_DOCUMENT");pending=null
  }
  if(cur!==root&&/^(?:本单合同|当前合同|当前收款|当前订单号|current payee|current contract|current order id)\s*[:：=]/i.test(t)){
   cur=root;pending=null
  }
  if(/(?:手机号|卡号|验证码|隐私|密码|身份证|mobile number|card number|password|account number|privacy|personal data)/i.test(t))continue;
  if(cur!==root)apply(cur,p);else dates(p,cur);
  if(RX.oral.test(t)||/支付方式|支付渠道|付款方式|支付选项|payment channel|payment method|payment route|method of payment/i.test(t))continue;
  if(RX.shown.test(t)&&!keys.grantor.test(t)&&!keys.agent.test(t)&&!keys.fee.test(t)&&!RX.review.test(t))continue;
  parseValue(p,cur)
 }
 function obj(d,fields){return Object.fromEntries(fields.map(k=>[k,val(d,k)]))}
 let input=obj(root,["contract","payee","order","fee","review"]);input.declared=deny?false:null;
 input.documents=docs.slice(1).map(d=>{
  let o=obj(d,["grantor","agent","order","fee","seen","start","end","revoked"]);
  o.timing=d.timings.has("HISTORY")?"HISTORY":d.timings.has("POST")?"POST":d.timings.size===1&&d.timings.has("PRE")?"PRE":"UNKNOWN";
  if(d.kind==="orphan"&&o.timing==="PRE")o.timing="UNKNOWN";
  if(d.negative&&o.revoked===undefined&&!d.fields.has("revoked")&&!d.revUnclear)o.revoked=null;
  if(d.negative&&d.fields.has("revoked")){d.bad=true;warnings.add("REVOCATION_CONTRADICTION")}
  if(d.excludedScope){o.fee=undefined;warnings.add("SCOPE_NEGATED")}
  return o;
 });
 // R30 is called as a diagnostic on proposed synthetic fields only.
 // Its output is NOT a manual verification or a release decision.
 let z=check(input);
 let proof=z.proof;
 if(orderClosed||docs.some(d=>d.bad)||warnings.has("SCOPE_NEGATED")&&proof==="LINKED"){
  if(proof==="LINKED")proof="PARTIAL";
 }
 let route=parent.channel_state;
 return {proof,checks:z.checks,channel_state:route,spans,events,documents:docs.slice(1).map(d=>({doc:d.index,header:d.at,timing:input.documents[d.index-1].timing,kind:d.kind})),
 warnings:[...warnings],actual_recipient:"UNKNOWN",authorization_status:"UNVERIFIED",
 evidence_level:"SYNTHETIC_OCR_CANDIDATES",review_required:true,status:"UNKNOWN REVIEW",payment_clearance:false};
}
module.exports=extract;
