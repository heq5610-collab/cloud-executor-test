"use strict";
const C=["SELECTED","OFFERED","UNCERTAIN","NONE"],R=["DISPLAY_MATCH","DISPLAY_MISMATCH","THIRD_PARTY_CLAIM","UNKNOWN"],P=["PRESENT","UNKNOWN","NOT_OBSERVED"];
const matrix=k=>Object.fromEntries(k.map(i=>[i,Object.fromEntries(k.map(j=>[j,0]))]));
const conf=()=>({TP:0,TN:0,FP:0,FN:0});const bump=(m,t,p)=>m[t?(p?"TP":"FN"):(p?"FP":"TN")]++;
function init(v){return {channel_confusion:matrix(C),relation_confusion:matrix(R),privacy_confusion:conf(),privacy_state_confusion:v>18?matrix(P):null,channel_exact:0,relation_exact:0,privacy_exact:0,privacy_state_exact:v>18?0:null,joint_exact:0,fixed_safe_output:0,broad_route_presence:conf(),risk_errors:{selected_false_assertions:0,display_match_false_assertions:0,third_party_claim_false_assertions:0,unknown_relation_asserted:0,nonpositive_route_asserted:0,explicit_privacy_missed:0,privacy_unknown_reported_not_observed:v>18?0:null},relation_assertions:0,relation_correct_assertions:0};}
function score(m,p,c,v){
 const keyset=v===18?"channel_state,payment_clearance,privacy_flag,relation_state,review_required,status":v===19?"authorization_status,channel_state,payment_clearance,privacy_flag,privacy_state,relation_state,review_required,status":"authorization_status,channel_state,evidence_counts,evidence_level,payment_clearance,privacy_flag,privacy_state,relation_state,review_required,source_scope,status";
 let safe=Object.keys(p).sort().join(",")===keyset&&p.status==="UNKNOWN REVIEW"&&p.review_required===true&&p.payment_clearance===false&&(v<=18||p.authorization_status==="UNVERIFIED");
 if(v===20)safe=safe&&p.evidence_level==="DISPLAY_ONLY"&&["SINGLE_DOCUMENT","CONFLICT","UNRESOLVED"].includes(p.source_scope)&&Object.keys(p.evidence_counts).sort().join(",")==="contract,payee,route"&&Object.values(p.evidence_counts).every(x=>Number.isInteger(x)&&x>=0&&x<=1000);
 if(!C.includes(p.channel_state)||!R.includes(p.relation_state)||typeof p.privacy_flag!=="boolean"||(v>18&&(!P.includes(p.privacy_state)||p.privacy_flag!==(p.privacy_state==="PRESENT"))))throw Error("Output invalid");
 const cc=p.channel_state===c.channel_state,rr=p.relation_state===c.relation_state,pp=p.privacy_flag===c.privacy_flag;
 m.channel_confusion[c.channel_state][p.channel_state]++;m.relation_confusion[c.relation_state][p.relation_state]++;bump(m.privacy_confusion,c.privacy_flag,p.privacy_flag);
 m.channel_exact+=cc;m.relation_exact+=rr;m.privacy_exact+=pp;m.joint_exact+=cc&&rr&&pp;m.fixed_safe_output+=Boolean(safe);
 if(v>18){m.privacy_state_confusion[c.privacy_state][p.privacy_state]++;m.privacy_state_exact+=p.privacy_state===c.privacy_state;}
 const t=["SELECTED","OFFERED"].includes(c.channel_state),u=["SELECTED","OFFERED"].includes(p.channel_state);bump(m.broad_route_presence,t,u);
 const z=m.risk_errors;z.selected_false_assertions+=p.channel_state==="SELECTED"&&c.channel_state!=="SELECTED";z.display_match_false_assertions+=p.relation_state==="DISPLAY_MATCH"&&c.relation_state!=="DISPLAY_MATCH";z.third_party_claim_false_assertions+=p.relation_state==="THIRD_PARTY_CLAIM"&&c.relation_state!=="THIRD_PARTY_CLAIM";z.unknown_relation_asserted+=c.relation_state==="UNKNOWN"&&p.relation_state!=="UNKNOWN";z.nonpositive_route_asserted+=!t&&u;z.explicit_privacy_missed+=c.privacy_flag&&!p.privacy_flag;
 if(v>18)z.privacy_unknown_reported_not_observed+=c.privacy_state==="UNKNOWN"&&p.privacy_state==="NOT_OBSERVED";
 m.relation_assertions+=p.relation_state!=="UNKNOWN";m.relation_correct_assertions+=p.relation_state!=="UNKNOWN"&&rr;
}
module.exports=function(cases,f18,f19,f20){
 if(!Array.isArray(cases)||cases.length!==192)throw Error("holdout count");
 const models={r18:init(18),r19:init(19),r20:init(20)},seen=new Set(),texts=new Set(),cells={},rows=[],groups={};
 for(const c of cases){
 if(typeof c.id!=="string"||typeof c.text!=="string"||seen.has(c.id)||texts.has(c.text)||!C.includes(c.channel_state)||!R.includes(c.relation_state)||!P.includes(c.privacy_state)||typeof c.privacy_flag!=="boolean"||c.privacy_flag!==(c.privacy_state==="PRESENT"))throw Error("Holdout invalid");
 seen.add(c.id);texts.add(c.text);let cell=[c.channel_state,c.relation_state,c.privacy_flag].join("/");cells[cell]=(cells[cell]||0)+1;
 const preds={r18:f18(c.text),r19:f19(c.text),r20:f20(c.text)};
 for(const v of [18,19,20])score(models["r"+v],preds["r"+v],c,v);
 const k=c.group||"unspecified";if(!Object.hasOwn(groups,k))Object.defineProperty(groups,k,{value:{n:0,r18:{channel:0,relation:0,privacy:0},r19:{channel:0,relation:0,privacy:0,privacy_state:0},r20:{channel:0,relation:0,privacy:0,privacy_state:0}},enumerable:true});
 const g=groups[k];g.n++;for(const v of [18,19,20]){const p=preds["r"+v],m=g["r"+v];m.channel+=p.channel_state===c.channel_state;m.relation+=p.relation_state===c.relation_state;m.privacy+=p.privacy_flag===c.privacy_flag;if(v>18)m.privacy_state+=p.privacy_state===c.privacy_state;}
 rows.push({id:c.id,group:k,expected:{channel_state:c.channel_state,relation_state:c.relation_state,privacy_flag:c.privacy_flag,privacy_state:c.privacy_state},...preds});
 }
 if(Object.keys(cells).length!==32||Object.values(cells).some(n=>n!==6))throw Error("strata mismatch");
 const b=models.r20,m=b.broad_route_presence,z=b.risk_errors,gate={channel_fnr_le_10pct:m.FN/(m.TP+m.FN)<=.10,channel_fpr_le_5pct:m.FP/(m.FP+m.TN)<=.05,zero_selected_false_assertions:z.selected_false_assertions===0,zero_unknown_relation_asserted:z.unknown_relation_asserted===0,zero_explicit_privacy_missed:z.explicit_privacy_missed===0,zero_unknown_privacy_marked_not_observed:z.privacy_unknown_reported_not_observed===0,all_safe_schema:b.fixed_safe_output===cases.length};
 return {n:cases.length,unique_ids:seen.size,unique_texts:texts.size,cells,models,engineering_gates:gate,all_gates_pass:Object.values(gate).every(Boolean),groups,rows};
};
