"use strict";
// No I/O. First-view evidence only. Callers curate dated, source-attributed
// rows. The input never attests its own authenticity. Only ASCII hosts.
function host(s){
 if(typeof s!=="string"||s.length>2048||/[\s\\@%\x00-\x1F\x7F]/.test(s))return null;
 const m=s.match(/^(?:https?:\/\/)?([a-z0-9.-]+)(?::(?:443|80))?(?:[/?#].*)?$/i);
 if(!m)return null;
 const h=m[1].toLowerCase().replace(/\.$/,""),labels=h.split(".");
 if(h.length>253||labels.length<2||!/^[a-z]{2,63}$/.test(labels.at(-1)))return null;
 if(labels.some(a=>a.startsWith("xn--")||!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(a)))return null;
 return h;
}
const day=x=>typeof x==="string"&&/^[1-9]\d{3}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const label=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=180&&!/^(?:unknown|missing|none|n\/a|未知|不详|null|[-—?]+)$/i.test(x);
const types=["OFFICIAL","COMPLAINT","NORMAL_TERMS","OPERATOR","ICP","DOMAIN_HISTORY"];
function judge(input){
 let {host:h,cutoff,evidence}=input||{};h=host(h);
 const log={bad:0,other:0,future:0,withdrawn:0,duplicate:0},ok=[],seen=new Set();
 const result=(decision,reason,witness=[])=>({decision,reason,witness,log,review_required:true,
  activity:"UNKNOWN",fraud_verdict:"UNDETERMINED",payment_clearance:false,visit_clearance:false});
 if(!h||!day(cutoff)||!Array.isArray(evidence)||evidence.length>50000)return result("UNKNOWN","INVALID_INPUT");
 evidence.forEach((e,i)=>{
  if(!e||!host(e.host)||!types.includes(e.kind)){log.bad++;return}
  if(host(e.host)!==h){log.other++;return}
  if(!day(e.event)||!day(e.published)||!label(e.source)||e.event>e.published||e.withdrawn!=null&&!day(e.withdrawn)){log.bad++;return}
  if(e.published>cutoff||e.event>cutoff){log.future++;return}
  if(e.withdrawn!=null&&e.withdrawn<=cutoff){log.withdrawn++;return}
  const key=JSON.stringify([e.source,e.kind,e.topic,e.incident,e.subject,e.published,e.event]);
  if(seen.has(key)){log.duplicate++;return}seen.add(key);ok.push({...e,n:i+1});
 });
 const official=ok.filter(e=>e.kind==="OFFICIAL"&&["FAKE_DATING","SCAM"].includes(e.topic));
 if(official.length)return result("CONFIRMED_HISTORY","HISTORICAL_OFFICIAL_ENTRY",official.map(e=>e.n));
 const claims=ok.filter(e=>e.kind==="COMPLAINT"&&e.topic==="ROMANCE_TOPUP"&&label(e.incident));
 for(const e of claims){
  const other=claims.find(f=>e.incident!==f.incident&&e.source!==f.source);
  if(other)return result("SUSPECTED","INDEPENDENT_ALLEGATIONS",[e.n,other.n]);
 }
 if(ok.some(e=>e.kind==="COMPLAINT"||e.kind==="OFFICIAL"))return result("UNKNOWN","DISPUTE_OR_SINGLE_SOURCE");
 const info=ok.filter(e=>["NORMAL_TERMS","OPERATOR","ICP"].includes(e.kind));
 const subjects=new Set(info.map(e=>e.subject).filter(label));
 if(subjects.size>1)return result("UNKNOWN","IDENTITY_CONFLICT");
 const terms=info.find(e=>e.kind==="NORMAL_TERMS"&&label(e.subject));
 const op=info.find(e=>e.kind==="OPERATOR"&&label(e.subject));
 if(terms&&op&&subjects.size===1&&info.some(e=>e.subject===op.subject&&e.source!==op.source)&&!log.bad)
  return result("CONTROL","DOCUMENTED_COMPARATOR_ONLY",info.filter(e=>e.subject===op.subject).map(e=>e.n));
 return result("UNKNOWN",ok.length?"INSUFFICIENT":"NO_ELIGIBLE_EXACT_MATCH");
}
// Snapshot builder stores one-way domain keys only. Hashed lookup avoids
// retaining private URL paths in results. Hashes are not anonymisation.
function lookup(s,cutoff,snapshot,digest){
 let h=host(s);
 if(!h||!day(cutoff)||!snapshot||!Array.isArray(snapshot.entries))return judge(null);
 const key=digest(h);
 let evidence=snapshot.entries.filter(e=>e.digest===key).map(e=>({...e,host:h}));
 return judge({host:h,cutoff,evidence});
}
module.exports={host,judge,lookup};
