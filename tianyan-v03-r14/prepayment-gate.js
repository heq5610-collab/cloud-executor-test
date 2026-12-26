// V0.3-R14 offline pre-payment evidence gate; no network, no scoring.
(function(){
"use strict";
const types=new Set(["DISPLAYED_ALIAS","CONTRACT_LEGAL_ENTITY","INTENDED_MERCHANT_PAYEE","PAYMENT_CHANNEL","TECHNICAL_BINDING","RENEWAL_MANDATE","ONE_TIME_COLLECTION_AUTH","SETTLEMENT_BENEFICIARY","ACTUAL_RECEIPT","LATER_IDENTITY_FINDING","REPORTED_PREPAYMENT_CONTEXT"]);
const Time=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
function preGate(e){
 const t=Time(e.cutoff),eligible=[],excluded=[];
 for(const p of (e.proofs||[])){
  if(!types.has(p.kind)){excluded.push({kind:p.kind,reason:"UNRECOGNIZED_ROLE"});continue;}
  if(["ACTUAL_RECEIPT","SETTLEMENT_BENEFICIARY","LATER_IDENTITY_FINDING","REPORTED_PREPAYMENT_CONTEXT"].includes(p.kind)){excluded.push({kind:p.kind,reason:"RETROSPECTIVE_OR_POST_PAYMENT_LABEL_ONLY"});continue;}
  const pub=Time(p.available_at),obs=Time(p.observed_at),start=Time(p.effective_from);
  if(t===null||pub===null||obs===null||pub>=t||obs>=t||start===null||start>obs){excluded.push({kind:p.kind,reason:"TIME_BOUNDARY_UNVERIFIED"});continue;}
  if(p.event_id!==e.id||p.kind==="RENEWAL_MANDATE"&&e.payment_kind!=="RENEWAL"||p.kind==="TECHNICAL_BINDING"||p.original_verified!==true||!p.source_ref||!p.artifact_sha256||!/^[a-f0-9]{64}$/.test(p.artifact_sha256)){excluded.push({kind:p.kind,reason:"SCOPE_OR_ORIGINAL_PROOF_MISSING"});continue;}
  eligible.push(p);
 }
 const gather=kind=>eligible.filter(p=>p.kind===kind);
 const contract=gather("CONTRACT_LEGAL_ENTITY"),payee=gather("INTENDED_MERCHANT_PAYEE"),alias=gather("DISPLAYED_ALIAS"),auth=gather("ONE_TIME_COLLECTION_AUTH");
 const unique=x=>[...new Set(x.filter(p=>p.identity_namespace&&p.identity_id).map(p=>p.identity_namespace+":"+p.identity_id))];
 const c=unique(contract),m=unique(payee);
 const known=c.length===1&&m.length===1;
 let route="UNKNOWN_REVIEW",reason="missing event-scoped original pre-payment evidence";
 if(c.length>1||m.length>1){route="HOLD_CONFLICT";reason="conflicting verified role IDs";}
 else if(known&&unique(alias).length===1&&unique(alias)[0]===m[0]){
   if(c[0]===m[0]){route="CONSISTENCY_ONLY";reason="intended roles match, not actual settlement or safety";}
   else {const valid=e.payment_kind==="FIRST_ONE_TIME"&&auth.some(p=>p.contract_key===c[0]&&p.payee_key===m[0]&&p.authorization_verified===true&&p.scope_verified===true&&p.consent_verified===true);
    route=valid?"AUTHORIZED_DIFFERENCE_REVIEW":"HOLD_UNEXPLAINED_MISMATCH";reason=valid?"event-scoped authorization, still review":"verified distinct IDs with no matching authorized collection proof";}
 }
 return {route,reason,eligible:eligible.map(p=>p.kind),excluded,actual_payee:"NOT_AVAILABLE_PREPAYMENT",safety_clearance:false,fraud_label:null};
}
function policyRead(c){
 if(!c.group||!Array.isArray(c.docs)||!c.docs.length)throw Error("missing source group");
 const result={group:c.group,sector:c.sector,documents:c.docs.length,declared_contract:c.declared_contract||null,unique_contract_entity:c.unique_contract_entity===true,declared_channel:c.declared_channel||[],renewal_terms:c.renewal_terms===true,first_payment_collection_auth:c.first_payment_collection_auth===true,public_settlement_claim:c.public_settlement_claim||null,version_date:c.version_date||null,original_checkout:false,original_user_consent:false,actual_receipt:false,actual_settlement:false};
 result.admission="POLICY_CONTEXT_ONLY";result.event_gate=preGate({id:c.group,payment_kind:"FIRST_ONE_TIME",cutoff:null,proofs:[]});return result;
}
function channelsRead(rows){return rows.map(p=>({id:p.id,kind:p.kind,verified_document_scope:p.scope,transaction_evidence:false,can_prove_actual_payee:false,source:p.source}));}
return {preGate,policyRead,channelsRead};
})()
