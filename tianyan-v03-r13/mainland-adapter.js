// V0.3-R13 offline evidence adapter; no network, no model score.
(function(){
"use strict";
const alphabet="0123456789ABCDEFGHJKLMNPQRTUWXY", weights=[1,3,9,27,19,26,16,17,20,29,25,13,8,24,10,30,28];
function validUSCC(s){return typeof s==="string"&&s.length===18&&[...s].every(c=>alphabet.includes(c))&&alphabet[(31-weights.reduce((a,w,i)=>a+w*alphabet.indexOf(s[i]),0)%31)%31]===s[17];}
function match(a,b){if(!a||!b)return "UNKNOWN";if(a.code&&b.code){if(!validUSCC(a.code)||!validUSCC(b.code))return "INVALID_ID_REVIEW";if(a.code===b.code)return a.name===b.name?"EXACT_CODE_NAME":"SAME_ID_NAME_CONFLICT_REVIEW";return "DIFFERENT_IDS";}return a.name&&a.name===b.name?"NAME_ONLY_CANDIDATE":"UNKNOWN";}
function join(a,b){return a.map(x=>({row:x,relationships:b.filter(y=>(x.code&&x.code===y.code)||x.name===y.name).map(y=>({other:y,match:match(x,y)}))}));}
function validDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;let d=new Date(s+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
const roleList=["operator","contract","merchant_payee"];
function route(e){
 const t=e.cutoff;
 const eligible=(e.proofs||[]).filter(p=>p.event===e.id&&p.verified===true&&p.explicit===true&&p.source&&p.evidence_kind==="CONTEMPORANEOUS_ORIGINAL"&&roleList.includes(p.role)&&validUSCC(p.code)&&validDate(p.published)&&validDate(p.observed)&&validDate(t)&&p.published<t&&p.observed<t);
 const keys=roleList.map(role=>[...new Set(eligible.filter(p=>p.role===role).map(p=>p.code))]);
 const complete=keys.every(k=>k.length===1);
 const byRole=Object.fromEntries(roleList.map((r,i)=>[r,keys[i].length===1?keys[i][0]:null]));
 let decision="UNKNOWN_REVIEW", reason="missing verified contemporaneous role evidence";
 if(keys.some(k=>k.length>1)){decision="HOLD_CONFLICT";reason="conflicting verified identifiers in same role";}
 else if(complete){
   if(keys[0][0]===keys[1][0]&&keys[1][0]===keys[2][0]){decision="CONSISTENCY_ONLY";reason="three role IDs match; no business safety clearance";}
   else {const auth=(e.authorizations||[]).filter(p=>p.event===e.id&&p.verified===true&&p.explicit===true&&p.evidence_kind==="CONTEMPORANEOUS_ORIGINAL"&&p.source&&p.operator===keys[0][0]&&p.contract===keys[1][0]&&p.payee===keys[2][0]&&validDate(p.published)&&validDate(p.observed)&&p.published<t&&p.observed<t&&p.scope_verified===true);
   decision=auth.length?"DISCLOSED_AUTHORIZED_RELATION_REVIEW":"HOLD_UNEXPLAINED_MISMATCH";reason=auth.length?"explicit verified event-scoped authorization; still review":"different verified roles without verified authorization";}
 }
 return {decision,reason,byRole,excluded:(e.proofs||[]).length-eligible.length,clearance:false,fraud_label:null};
}
function historical(e){return {id:e.id,case_group:e.case_group,event_date:e.event_date,payment_channel:e.payment_channel,reported_operator:e.operator,reported_payee:e.payee,reported_contract_party:e.contract_party||null,reported_relationship:e.court_relation,retro_only:true,raw_receipt:false,raw_contract:false,verified_USCC_roles:false,prepayment:route({id:e.id,cutoff:e.event_date,proofs:[]})};}
return {validUSCC,match,join,route,historical};
})()
