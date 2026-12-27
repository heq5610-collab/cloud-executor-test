"use strict";
// Public opt-in records only. source = independent origin family; incident = canonical event.
// payee = independently identified recipient, NOT a processor or channel label.
// No network, storage or page inspection. Validity of curated claims requires human review.
const prior=require("../r33/engine.js");
function day(x){
 return typeof x==="string"&&/^[1-9]\d{3}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
}
function token(v){
 return typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=150&&!/[\x00-\x1F\x7f\u200b-\u200f]/.test(v)&&!/^(?:none|null|unknown|missing|n\/a|未知|不详|支付宝|微信支付|[-—?]+)$/i.test(v);
}
function parse(x){
 if(typeof x!=="string"||x.length>2048||/[^\x21-\x7e]|[\\@<>"'\x60]/.test(x))return null;
 const m=/^(?:(https?):\/\/)?([a-z0-9.-]+)(?::(80|443))?([/?#].*)?$/i.exec(x);
 if(!m||m[3]&&(!m[1]||m[3]!==(/^https$/i.test(m[1])?"443":"80")))return null;
 return prior.host(m[2]);
}
const kinds=new Set(["OFFICIAL","DENIAL","MIGRATION","TERMS","OPERATOR","TOPUP","BILLING","ALIAS"]);
function judge(input){
 const h=parse(input?.host),t=input?.cutoff,ev=input?.evidence;
 const cues=Array.isArray(input?.cues)?input.cues.filter(x=>["REFUND_TASK","PAY_TO_MEET","OFF_PLATFORM","BRAND_SWITCH"].includes(x)):[];
 const log={other:0,bad:0,future:0,withdrawn:0,links:0};
 const rows=[];
 let activity="NONE",warning=cues.length>0;
 const out=(decision,reason,witness=[])=>({decision,activity,warning:warning||["HISTORY","SUSPECTED"].includes(decision),
  witness:witness.map(e=>e.row),reason,log,activityVerified:false,operating:"UNKNOWN",mainlandRegistry:"UNKNOWN",visit_clearance:false,payment_clearance:false});
 if(!h||!day(t)||!Array.isArray(ev)||ev.length>2000)return out("UNKNOWN","INVALID_INPUT");
 for(const [i,e] of ev.entries()){
  const u=parse(e?.host);
  if(!u||!kinds.has(e.kind)||!day(e.event)||!day(e.published)||e.event>e.published||!token(e.source)||
   e.withdrawn!=null&&(!day(e.withdrawn)||e.withdrawn<e.published)){log.bad++;continue}
  if(u!==h){log.other++;continue}
  if(e.published>t){log.future++;continue}
  if(e.withdrawn!=null&&e.withdrawn<=t){log.withdrawn++;continue}
  if(e.kind==="MIGRATION"){
   if(parse(e.from)&&parse(e.from)!==h)log.links++;else log.bad++;
   continue; // Never move complaints or trust across hosts.
  }
  if(e.kind!=="ALIAS")rows.push({...e,row:i+1});
 }
 const by=k=>rows.filter(e=>e.kind===k);
 const claims=by("TOPUP");
 warning=warning||claims.length>0;
 const recent=claims.filter(e=>token(e.incident)&&Date.parse(t)-Date.parse(e.event)<90*86400000);
 let pair;
 if(recent.length)activity="REPORT";
 outer:for(const [i,e] of recent.entries()){
  if(!token(e.payee))continue;
  for(let j=i+1;j<recent.length;j++){
   const f=recent[j];
   if(e.incident===f.incident||e.source===f.source||e.payee!==f.payee)continue;
   pair=[e,f];
   if(e.event!==f.event){activity="MULTIDAY";break outer}
  }
 }
 const official=by("OFFICIAL"),denial=by("DENIAL");
 if(official.length)return out("HISTORY","HISTORICAL_RECORD_ONLY",official);
 if(denial.length)return out("SUSPECTED","RIGHTSHOLDER_DENIAL",denial);
 if(pair)return out("SUSPECTED","TWO_INDEPENDENT_CLAIMS",pair);
 if(claims.length||by("BILLING").length)return out("UNKNOWN","UNRESOLVED_REPORT");
 const term=by("TERMS"),op=by("OPERATOR"),ids=term.concat(op).map(e=>e.subject);
 if(ids.every(token)&&new Set(ids).size===1){
  for(const a of term){
   const b=op.find(e=>e.source!==a.source);
   if(b)return out("CONTROL","TERMS_AND_OPERATOR",[a,b]);
  }
 }
 return out("UNKNOWN","NO_SUFFICIENT_EVIDENCE");
}
// Keep the R33 evidence record separate from R34 current-window conclusions.
function screen(raw,cues,db,extra,digest){
 let h=parse(raw),hazard=!h?"INVALID":/^(?:https?:\/\/)?(?:t\.cn|bit\.ly|tinyurl\.com|url\.cn|suo\.im|shorturl\.at)\.?(?:[/:?#]|$)/i.test(raw)||
 /(?:[?&#/](?:url|target|redirect(?:_uri)?|next|link|goto|dest|return|jump)=|%[0-9a-f]{2}|\/\/.*\/\/)/i.test(raw)?"OPAQUE":"";
 if(h&&!hazard){
  const parts=h.split(".");
  for(let i=2;i<parts.length;i++){
   const k=digest(parts.slice(0,i).join("."));
   if(extra.some(x=>x.kind==="TERMS"&&x.digest===k)||db.entries.some(x=>x.digest===k&&x.kind==="NORMAL_TERMS")){
    hazard="MISLEADING_PREFIX";break;
   }
  }
 }
 const key=h&&digest(h),rec=h?db.entries.filter(e=>e.digest===key):[];
 const old=prior.lookup(h,db.asOf,db,digest);
 const a=h?extra.filter(e=>e.digest===key):[];
 const ev=a.filter(e=>kinds.has(e.kind)).map(e=>({...e,host:h}));
 for(const e of rec)if(e.kind==="OFFICIAL"&&["FAKE_DATING","SCAM"].includes(e.topic))ev.push({...e,host:h});
 const r=judge({host:h,cutoff:db.asOf,evidence:ev,cues});
 const legacyDispute=old.decision==="SUSPECTED"||old.reason==="DISPUTE_OR_SINGLE_SOURCE";
 const note=a.find(e=>e.kind==="OLD_REPORT"),terms=a.find(e=>e.kind==="TERMS");
 if(note||legacyDispute)r.warning=true;
 if(!hazard&&!r.warning&&r.decision==="UNKNOWN"&&!ev.length&&old.decision==="CONTROL")r.decision="CONTROL";
 const context=note?"OLD_REPORT":legacyDispute?"PRIOR_CLAIM":r.decision==="CONTROL"?"CONTROL":terms?"TERMS_ONLY":rec.length?"ARCHIVE":"NO_MATCH";
 return {...r,hazard,context,host:h,attention:!!hazard||r.warning,ref:(note||terms||rec[0])?.id||null};
}
module.exports={parse,judge,screen};
