// R12 passive evidence adapter. No network, no live target access, no scoring.
(function(){
"use strict";
const assert=(v,m)=>{if(!v)throw Error(m)};
const cik=x=>{const s=String(x);return /^\d{1,10}$/.test(s)&&Number(s)>0?s.padStart(10,"0"):null};
const iso=x=>{if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(x))return null;const d=new Date(x+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x?x:null};
function riskReceipt(r){
 assert(r.status==="OFFICIAL_CSV_PARSED"&&r.source_sha256===r.source_sha256_independent&&/^[a-f0-9]{64}$/.test(r.source_sha256),"receipt integrity metadata");
 assert(r.header.join("|")==="民國年月|網域|網站性質|法律依據|聲請單位","schema drift");
 const byId=new Map();let count=0;
 for(const e of r.rows){assert(/^TY\d+$/.test(e.id)&&!byId.has(e.id)&&e.official_rows.length===e.match_count&&e.match_count>0,"duplicate/missing indicator");for(const a of e.official_rows){assert(/^\d{3}(0[1-9]|1[0-2])$/.test(a.month)&&a.site_type&&a.legal_basis&&a.applicant,"invalid record");}
 count+=e.match_count;byId.set(e.id,{id:e.id,records:e.official_rows,category_conflict:new Set(e.official_rows.map(a=>a.site_type)).size>1,historical:"ADMINISTRATIVE_RECORD_IN_PRIOR_RECEIPT",current_activity:"UNKNOWN",operator:"UNKNOWN",payee:"UNKNOWN",service:"UNKNOWN",first_payment_usable:false,reason:"publication date relative to payment not established; receipt month is not publication timestamp"});}
 assert(byId.size===r.matched_indicators,"indicator count");return {count,rows:[...byId.values()],source_rows_reported:r.row_count,source_digest_reported:r.source_sha256,scope:"historical receipt only, original CSV not re-read"};
}
function secJoin(list,filings){
 const by=new Map();for(const e of list){const id=cik(e.cik_str);assert(id&&e.title&&e.ticker,"invalid SEC row");if(!by.has(id))by.set(id,[]);by.get(id).push(e);}
 return filings.map(f=>{const id=cik(f.cik),date=iso(f.filed.slice(0,4)+"-"+f.filed.slice(4,6)+"-"+f.filed.slice(6,8));const hits=id?by.get(id)||[]:[];const names=[...new Set(hits.map(e=>e.title))];return {namespace:"US_SEC_CIK",id,filing_date:date,registry_name:hits[0]?.title||null,filing_name:f.title,match:date&&hits.length&&names.length===1&&names[0]===f.title?"EXACT_ID_AND_NAME":"UNKNOWN",scope:"SEC registrant only",operator:"UNKNOWN",payee:"UNKNOWN",service:"UNKNOWN",safe_business:false};});
}
function roles(proofs,asOf){
 const required=["operator","payee","service"];const cutoff=iso(asOf);
 const eligible=proofs.filter(p=>required.includes(p.role)&&p.id&&p.namespace&&p.source&&p.explicit===true&&p.verified===true&&iso(p.publication_date)&&iso(p.observed_date)&&cutoff&&p.publication_date<cutoff&&p.observed_date<cutoff);
 const roleKeys=required.map(role=>[...new Set(eligible.filter(p=>p.role===role).map(p=>p.namespace+":"+p.id))]);
 const complete=roleKeys.every(k=>k.length===1);const same=complete&&roleKeys.every(k=>k[0]===roleKeys[0][0]);return {decision:same?"SAME_IDENTIFIER_EVIDENCE_ONLY":"UNKNOWN_REVIEW",roles:Object.fromEntries(required.map((r,i)=>[r,roleKeys[i].length===1?roleKeys[i][0]:"UNKNOWN"])),cutoff:cutoff||null,excluded:proofs.length-eligible.length,safety_clearance:false};
}
function r8Audit(reg){return reg.case_event_rows.map(e=>({id:e.id,group:e.group,category:e.category,reported_payment:e.payment_level,raw_payment:e.raw_payment_exhibit_acquired,raw_preterms:e.raw_pre_payment_terms_acquired,raw_delivery:e.raw_entitlement_log_acquired,cutoff_verified:e.exact_first_payment_cutoff_verified,association:roles([],null)}));}
return {riskReceipt,secJoin,roles,r8Audit};
})()
