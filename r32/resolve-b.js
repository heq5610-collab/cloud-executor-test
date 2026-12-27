"use strict";
// Synthetic display evidence only. R30 is injected unchanged. A decision
// can select a single witness, never a union of fields or a payment decision.
const ok=s=>typeof s==="string"&&s.length>0&&s.length<=160&&s===s.trim()&&!/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069?？*□…]|^(?:unknown|blank|missing|none|redacted|n\/?a|待核实|未知|无|不明|缺失|未填写)$/i.test(s);
const identifier=s=>ok(s)&&/^[\p{L}\d][\p{L}\d._/-]{0,63}$/u.test(s);
const day=s=>typeof s==="string"&&/^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const terms=["grantor","agent","order","fee","start","end","revoked","replaces","renews"];
const equal=(a,b,k)=>k==="revoked"?a[k]===b[k]:(a[k]??null)===(b[k]??null);
const identical=(a,b)=>terms.every(k=>equal(a,b,k));
const clash=(a,b)=>terms.some(k=>(k==="revoked"?a[k]!==undefined&&b[k]!==undefined:a[k]!=null&&b[k]!=null)&&!equal(a,b,k));
const complete=d=>["grantor","agent","order","fee"].every(k=>ok(d[k]))&&d.grantor!==d.agent&&day(d.start)&&day(d.end)&&d.start<=d.end&&(d.revoked===null||day(d.revoked)&&d.start<=d.revoked);
module.exports=function resolve(x,check){
 if(!x||typeof x!=="object")x={};
 const list=Array.isArray(x.documents)?x.documents:[null];
 const log=list.map((item,i)=>{
  const d=item&&typeof item==="object"?item:{},s=check({...x,documents:[d]});
  return {doc:i+1,assessment:s.proof,checks:s.checks,role:s.proof==="NONE"?"EXCLUDED":"UNRESOLVED"};
 });
 const links=[];
 function end(proof,reason,cause,w){
  if(w){
   if(log[w.n].assessment!=="LINKED"||!complete(w.d)||!log[w.n].checks.every(k=>k==="MATCH"))throw Error("ineligible witness");
   log[w.n].role="WITNESS";
  }
  return {proof,reason,cause,witness:w?w.n+1:null,documents:log,links,
    evidence_level:"SYNTHETIC_DISPLAY_ONLY",authorization_status:"UNVERIFIED",actual_recipient:"UNKNOWN",
    review_required:true,payment_clearance:false,status:"UNKNOWN REVIEW"};
 }
 const fail=why=>end("CONFLICT","CONFLICT",why);
 const unsure=why=>end("PARTIAL","INCOMPLETE",why);
 let visible=log.flatMap((s,n)=>s.assessment==="NONE"?[]:[{n,d:list[n]||{},s}]);
 if(!visible.length)return end("NONE","EXCLUDED","NO_CURRENT_EVIDENCE");
 if(visible.length>64||!day(x.review))return unsure("REVIEW_BOUNDARY");
 if(visible.some(a=>a.s.checks[5]!=="MATCH"))return unsure("TIMING_UNRESOLVED");
 if(visible.some(a=>a.d.revoked!=null&&day(a.d.revoked)&&a.d.revoked>x.review))return unsure("LATER_REVOCATION_OUTSIDE_CUTOFF");
 for(const {d,s} of visible){
  if(["id","replaces","renews"].some(k=>d[k]!=null&&!identifier(d[k])))return unsure("UNKNOWN_REFERENCE");
  if(d.replaces&&d.renews)return fail("TWO_RELATION_TYPES");
  if((d.replaces||d.renews)&&!d.id)return unsure("UNIDENTIFIED_SUCCESSOR");
  if([0,2,3].some(j=>s.checks[j]==="MISMATCH"))return fail("WRONG_GRANTOR_ORDER_OR_FEE");
  if(day(d.start)&&day(d.end)&&d.start>d.end)return fail("INVERTED_PERIOD");
 }
 if(x.declared===false)return unsure("DENIAL");
 const nodes=[],byId=new Map();
 for(const a of visible){
  if(a.d.id){
   let group=byId.get(a.d.id)||[];
   if(group.some(b=>clash(a.d,b.d)))return fail("ID_COLLISION");
   const twin=group.find(b=>identical(a.d,b.d));
   if(twin){
    a.s.role="DUPLICATE";links.push({from:a.n+1,to:twin.n+1,type:"COPY"});continue;
   }
   group.push(a);byId.set(a.d.id,group);
  }
  nodes.push(a);
 }
 const consumed=new Set();
 for(const a of nodes){
  let d=a.d,target=d.replaces||d.renews;
  if(!target)continue;
  let group=byId.get(target);
  if(target===d.id)return fail("SELF_REFERENCE");
  if(!group){
   if(nodes.some(other=>other!==a&&(other.s.checks[1]==="MISMATCH"||other.s.checks[4]==="MISMATCH")))return fail("UNRESOLVED_ADVERSE_PREDECESSOR");
   return unsure("TARGET_MISSING");
  }
  if(group.length!==1||byId.get(d.id).length!==1)return unsure("TARGET_NOT_UNIQUE");
  let b=group[0],old=b.d;
  if(consumed.has(b))return fail("FORK");
  if(!complete(old)||!complete(d))return unsure("INCOMPLETE_TRANSITION");
  if(!["grantor","order","fee"].every(k=>old[k]===d[k]))return fail("SCOPE_CHANGE");
  if(d.start<=old.start||d.start>x.review)return fail("NON_FORWARD_OR_FUTURE");
  if(d.renews){
   if(old.revoked===d.start)return unsure("SAME_DAY_SEQUENCE_UNKNOWN");
   if(!day(old.revoked)||old.revoked>d.start)return fail("NO_PRIOR_REVOCATION");
  }else if(old.revoked!==null&&old.revoked<=x.review)return fail("RENEWAL_REQUIRED");
  consumed.add(b);b.s.role=d.renews?"REVOKED":"SUPERSEDED";
  links.push({from:a.n+1,to:b.n+1,type:d.renews?"RENEWS":"REPLACES"});
 }
 const current=nodes.filter(a=>!consumed.has(a));
 if(current.some(a=>a.s.checks[1]==="MISMATCH"))return fail("COMPETING_RECIPIENT");
 if(current.some(a=>a.s.checks[4]==="MISMATCH"))return fail("REVOKED_EXPIRED_OR_FUTURE");
 const candidates=current.filter(a=>a.s.assessment==="LINKED"&&complete(a.d));
 if(!candidates.length)return unsure("NO_INDEPENDENT_WITNESS");
 if(candidates.length>1)return unsure("MULTIPLE_UNRESOLVED_IDENTITIES");
 const winner=candidates[0],u=winner.d;
 for(const a of current){
  if(a===winner)continue;
  const d=a.d;
  if(d.id&&d.id!==u.id)return unsure("OTHER_MANDATE");
  if(clash(u,d))return fail("CONTRADICTORY_FRAGMENT");
  if(d.renews||d.replaces||d.id&&d.id!==u.id||consumed.size)return unsure("UNRESOLVED_OTHER_DOCUMENT");
  // Compatibility never certifies identity. Only a missing party is tolerated.
  if(!["order","fee","start","end","revoked"].every(k=>equal(u,d,k))||
     !["grantor","agent"].some(k=>ok(d[k])&&u[k]===d[k])||
     !["grantor","agent"].some(k=>d[k]==null))return unsure("WEAK_FRAGMENT");
  a.s.role="COMPATIBLE_ONLY";
 }
 const reason=u.renews?"REAUTHORIZED":u.replaces?"REPLACED":current.length>1?"COMPATIBLE_PARTIAL":links.length?"DUPLICATE":"SINGLE";
 return end("LINKED",reason,"ONE_INDEPENDENT_WITNESS",winner);
};
