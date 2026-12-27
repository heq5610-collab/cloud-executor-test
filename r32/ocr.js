"use strict";
// R31C1 is immutable. All edits below are same-width separator changes on
// an in-memory view. Offsets and field values must map to the original.
const key=/(?:^|[|｜;\n；，,\t【\[（(]| {2,})[ \t]*((?:(?:本份|本|当前|代收|收款|委托代收)?(?:授权(?:委托)?书?|委托书|文书|文件|委托函|授权函|凭证)(?:识别码|编号|标识|号码|号|ID)|(?:this |collection |written )?(?:mandate|document|authorization|authorisation|letter|instrument|authority|doc)(?:[ -](?:id|ref(?:erence)?|number|code|no\.?))|(?:[本该]件)?(?:取代|替代|替换|更替|代替|接替|更新替代|续接|接续|续授|重新授权|再次授权|重授权|续授权|再授权|恢复授权|续发|重授|重签|重发)(?:自|原|旧|关联|对应|对象|所涉|目标|来源|依据|针对|被撤销|已撤销|的|文书|授权书?|委托书|编号|文件|号|ID)*|(?:supersedes|replaces|replacement of|replacement for|renews|renewal of|reauthori[sz]es|re-authori[sz]es|reauthori[sz]ation of|re-authori[sz]ation of|reissues|reissue of)(?: (?:the |old |prior |previous |revoked )*(?:mandate|document|authorization|authorisation|id|no\.?|number|reference))*(?: id)?))\s*[:：=#]\s*([^\n|｜;；，,\t）)\]】。]+)/gim;
const rel=/替代|取代|替换|代替|更替|接替|续接|接续|续授|重授|续授权|再授权|重新授权|再次授权|重签|重发|续发|恢复授权|supersed|replac|renew|re-?authori[sz]|reissue/i;
const renewal=/续接|接续|续授|重授|续授权|再授权|重新授权|再次授权|重签|重发|续发|恢复授权|renew|re-?authori[sz]|reissue/i;
module.exports=function ocr(src,parent,parse,check,resolve){
 if(typeof src!=="string"||src.length>100000)throw TypeError("short synthetic text required");
 const warnings=new Set(),meta=[],raw=src.split("");
 const mark=(a,b)=>{for(let i=a;i<b;i++)if(!/[\r\n]/.test(raw[i]))raw[i]=";"};
 for(const m of src.matchAll(key)){
  const label=m[1],a=m.index+m[0].indexOf(label),v=m[2].trim().replace(/\.$/,""),end=m.index+m[0].length;
  const k=renewal.test(label)?"renews":rel.test(label)?"replaces":"id";
  const start=end-m[2].length+m[2].indexOf(v);
  if(!/^[\p{L}\d][\p{L}\d._/-]{0,63}$/u.test(v)||/^(?:unknown|blank|none|missing|无|未知|缺失|不详|未填写)$/i.test(v)||/[\r\n]/.test(src.slice(a,start))){
   warnings.add("UNREADABLE_METADATA");continue;
  }
  meta.push({key:k,start,end:start+v.length,at:a});mark(a,end);
 }
 // An unsupported lifecycle statement cannot silently degrade to an ordinary copy.
 let view=raw.join("");
 if(rel.test(view)||/撤销通知|已撤回授权|废止|注销|失效通知|voided|withdrawal notice|rescinded|invalidated|no longer valid|revocation notice/i.test(view))warnings.add("UNPARSED_LIFECYCLE");
 if(/未获授权|禁止代收|授权无效|无权代收|非授权|仅为示例|样本无效|未授权代收|尚未授权|仅口头|未书面授权|not (?:an? )?authori[sz]ed|not valid|invalid mandate|oral only|verbal only|no written (?:mandate|authorization)/i.test(view))warnings.add("DISPUTED_AUTHORITY");
 if(/(?:未|并非|无法证实|没有|不确定是否)(?:在|于)?(?:付款|支付)前|not (?:displayed |seen |presented |provided |shown )?(?:prior to|before) payment/i.test(view))warnings.add("NEGATED_VISIBILITY");
 // Pipes are explicit columns. Do not join neighboring fields on that delimiter.
 view=view.replace(/[|｜\t]/g,";");
 let x;
 const trace=parse(view,obj=>{x=obj;return check(obj)},parent);
 const {documents:docs,spans,events}=trace;
 for(const w of trace.warnings)warnings.add(w);
 for(const m of meta){
  let d=docs.filter(d=>d.header<m.at).at(-1);
  if(!d||d.kind!=="document"||/文书结束|授权书结束|附件结束|end of (?:mandate|document)|其他订单|new order|订单详情|current order/i.test(src.slice(d.header,m.at))){
    warnings.add("ORPHAN_REFERENCE");continue
  }
  let item=x.documents[d.doc-1],v=src.slice(m.start,m.end);
  if(item[m.key]!==undefined)warnings.add("REPEATED_METADATA");
  item[m.key]=v;
  const before=src.slice(0,m.start);
  spans.push({key:m.key,doc:d.doc,start:m.start,end:m.end,line:before.split("\n").length,column:m.start-before.lastIndexOf("\n")});
 }
 const orderKeys=["contract","payee","order","fee","review"];
 const required=["grantor","agent","order","fee","seen","start","end"];
 const locs=(n,k)=>spans.filter(s=>s.doc===n&&s.key===k);
 if(docs.length>64||meta.length>192)warnings.add("TOO_MANY_SECTIONS");
 for(const d of docs){
  const n=d.doc,lo=d.header,hi=docs[n]?.header??src.length;
  const e=events.filter(a=>a.doc===n);
  if(e.filter(a=>a.key==="HEADER").length!==1||d.kind!=="document")warnings.add("UNCLEAR_BOUNDARY");
  if(new Set(e.filter(a=>["PRE","POST","HISTORY","UNKNOWN"].includes(a.key)).map(a=>a.key)).size>1)warnings.add("MIXED_TIMING");
  if([...spans,...events].some(s=>s.doc===n&&(s.start<lo||s.end>hi)))warnings.add("CROSS_BOUNDARY");
  if(d.timing!=="PRE"||d.assessment==="NONE")continue;
  const segment=src.slice(lo,hi);
  if(/(?:新订单|另一笔交易|其他订单|另一订单|new order|other order|second order|unrelated order|different order|next order)/i.test(segment))warnings.add("SCOPE_SHIFT");
  if(/撤销|撤回|revok|revocation/i.test(segment)&&x.documents[n-1].revoked===undefined)warnings.add("UNCLEAR_REVOCATION");
  if(!e.some(a=>a.key==="PRE"))warnings.add("UNLOCATED_TIMING");
 }
 const z=resolve(x,check);
 if(z.proof==="LINKED"){
  if(!orderKeys.every(k=>locs(0,k).length&&locs(0,k).every(s=>s.end<=docs[0].header)))warnings.add("ORDER_PROVENANCE");
  const n=z.witness;
  if(docs[n-1].assessment!=="LINKED"||!required.every(k=>locs(n,k).length)||
     !(locs(n,"revoked").length||events.some(e=>e.doc===n&&e.key==="NOT_REVOKED")))warnings.add("NO_ISOLATED_WITNESS");
  if(spans.some(s=>src.slice(s.start,s.end)!==(s.doc?x.documents[s.doc-1]:x)[s.key]))warnings.add("VALUE_PROVENANCE");
  if(warnings.size){
   z.proof="PARTIAL";z.reason="INCOMPLETE";z.cause="UNSAFE_LAYOUT";z.witness=null;
   for(const d of z.documents)d.role=d.role==="EXCLUDED"?"EXCLUDED":"UNRESOLVED";
   z.links=[];
  }
 }
 return {...z,channel_state:parent.channel_state,evidence_level:"SYNTHETIC_OCR_ONLY",warnings:[...warnings],spans,events};
};
