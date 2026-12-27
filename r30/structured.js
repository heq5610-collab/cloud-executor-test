"use strict";
// Optional, manual structured input ONLY. Never map narrative OCR to a validated
// field by default. No imports, persistence, URLs, account values, or raw echo.
const M="MATCH", X="MISMATCH", U="UNKNOWN";
const text=x=>typeof x==="string"&&x.length<=160&&x.length>0&&x===x.trim()&&!/[\x00-\x1f\x7f\u200B-\u200F\u202a-\u202e\u2066-\u2069?*□…]|^(?:n\/?a|unknown|unreadable|redacted|待核实|未展示|缺失|未知|不详|无法辨认|遮挡|未列明|未提供|无)$/i.test(x);
function iso(s){
 if(typeof s!=="string"||!/^[1-9]\d{3}-\d\d-\d\d$/.test(s))return null;
 const t=Date.parse(s+"T00:00:00Z");
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?s:null;
}
function eq(a,b){return !text(a)||!text(b)?U:a===b?M:X}
function windowStatus(d,day){
 const a=iso(d.start),b=iso(d.end),r=iso(d.revoked);
 if(!day)return U;
 if(r&&r<=day||a&&day<a||b&&day>b||a&&b&&a>b)return X;
 if(!a||!b||d.revoked!==null&&!r)return U;
 return M;
}
function assess(x,item){
 const d=item&&typeof item==="object"?item:{},day=iso(x.review),seen=iso(d.seen);
 const excluded=d.timing==="HISTORY"||d.timing==="POST"||!!(day&&seen&&seen>day);
 if(excluded)return {checks:[U,U,U,U,U,X],proof:"NONE"};
 const visibility=d.timing==="PRE"&&day&&seen&&seen<=day?M:U;
 if(visibility!==M)return {checks:[U,U,U,U,U,U],proof:"PARTIAL"};
 const checks=[eq(x.contract,d.grantor),eq(x.payee,d.agent),eq(x.order,d.order),eq(x.fee,d.fee),windowStatus(d,day),visibility];
 const unopposed=x.declared===null||x.declared===true;
 const proof=checks.includes(X)?"CONFLICT":checks.every(c=>c===M)&&x.contract!==x.payee&&unopposed?"LINKED":"PARTIAL";
 return {proof,checks};
}
module.exports=function check(x){
 const v=x&&typeof x==="object"?x:{};
 const list=Array.isArray(v.documents)?v.documents:[null];
 const assessed=Array.from(list,item=>assess(v,item));
 const active=assessed.filter(r=>r.proof!=="NONE");
 let proof="NONE",checks=[U,U,U,U,U,assessed.length?X:U];
 if(active.length===1)({proof,checks}=active[0]);
 else if(active.length>1){
  proof=active.some(r=>r.proof==="CONFLICT")?"CONFLICT":"PARTIAL";
  checks=checks.map((_,i)=>active.every(r=>r.checks[i]===active[0].checks[i])?active[0].checks[i]:U);
 }
 const claim=v.declared===true?"CLAIMED":v.declared===false?"DENIED":U;
 return Object.freeze({proof,checks:Object.freeze(checks),claim,documents_seen:list.length,documents_excluded:list.length-active.length,
 evidence_level:"MANUAL_DISPLAY_ONLY",actual_recipient:U,authorization_status:"UNVERIFIED",status:"UNKNOWN REVIEW",review_required:true,payment_clearance:false});
};