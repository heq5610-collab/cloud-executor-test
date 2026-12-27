"use strict";
// Freeze scoring before reading independent holdout. Compare R18 and R19 on identical new cases.
const C=["SELECTED","OFFERED","UNCERTAIN","NONE"],R=["DISPLAY_MATCH","DISPLAY_MISMATCH","THIRD_PARTY_CLAIM","UNKNOWN"],P=["PRESENT","UNKNOWN","NOT_OBSERVED"];
const matrix=k=>Object.fromEntries(k.map(i=>[i,Object.fromEntries(k.map(j=>[j,0]))]));
const conf=()=>({TP:0,TN:0,FP:0,FN:0});
const bump=(m,t,p)=>m[t?(p?"TP":"FN"):(p?"FP":"TN")]++;
function init(newVersion){return {channel_confusion:matrix(C),relation_confusion:matrix(R),privacy_confusion:conf(),privacy_state_confusion:newVersion?matrix(P):null,channel_exact:0,relation_exact:0,privacy_exact:0,privacy_state_exact:newVersion?0:null,joint_exact:0,fixed_safe_output:0,broad_route_presence:conf(),risk_errors:{selected_false_assertions:0,display_match_false_assertions:0,third_party_claim_false_assertions:0,unknown_relation_asserted:0,nonpositive_route_asserted:0,explicit_privacy_missed:0,privacy_unknown_reported_not_observed:newVersion?0:null}}}
function score(m,p,c,isNew){
 const schema=Object.keys(p).sort().join(",")===(isNew?"authorization_status,channel_state,payment_clearance,privacy_flag,privacy_state,relation_state,review_required,status":"channel_state,payment_clearance,privacy_flag,relation_state,review_required,status")&&p.status==="UNKNOWN REVIEW"&&p.review_required===true&&p.payment_clearance===false&&(!isNew||p.authorization_status==="UNVERIFIED");
 if(!C.includes(p.channel_state)||!R.includes(p.relation_state)||typeof p.privacy_flag!=="boolean"||(isNew&&(!P.includes(p.privacy_state)||p.privacy_flag!==(p.privacy_state==="PRESENT"))))throw Error("Bad output");
 const cc=p.channel_state===c.channel_state,rr=p.relation_state===c.relation_state,pp=p.privacy_flag===c.privacy_flag;
 m.channel_confusion[c.channel_state][p.channel_state]++;m.relation_confusion[c.relation_state][p.relation_state]++;bump(m.privacy_confusion,c.privacy_flag,p.privacy_flag);
 m.channel_exact+=cc;m.relation_exact+=rr;m.privacy_exact+=pp;m.joint_exact+=cc&&rr&&pp;m.fixed_safe_output+=schema;
 if(isNew){m.privacy_state_confusion[c.privacy_state][p.privacy_state]++;m.privacy_state_exact+=p.privacy_state===c.privacy_state;}
 const t=["SELECTED","OFFERED"].includes(c.channel_state),v=["SELECTED","OFFERED"].includes(p.channel_state);bump(m.broad_route_presence,t,v);
 const z=m.risk_errors;z.selected_false_assertions+=p.channel_state==="SELECTED"&&c.channel_state!=="SELECTED";z.display_match_false_assertions+=p.relation_state==="DISPLAY_MATCH"&&c.relation_state!=="DISPLAY_MATCH";z.third_party_claim_false_assertions+=p.relation_state==="THIRD_PARTY_CLAIM"&&c.relation_state!=="THIRD_PARTY_CLAIM";z.unknown_relation_asserted+=c.relation_state==="UNKNOWN"&&p.relation_state!=="UNKNOWN";z.nonpositive_route_asserted+=!t&&v;z.explicit_privacy_missed+=c.privacy_flag&&!p.privacy_flag;
 if(isNew)z.privacy_unknown_reported_not_observed+=c.privacy_state==="UNKNOWN"&&p.privacy_state==="NOT_OBSERVED";
}
module.exports=function(cases,r18,r19){
 if(!Array.isArray(cases)||cases.length!==160)throw Error("Holdout count");
 let a=init(false),b=init(true),seen=new Set(),texts=new Set(),cells={},rows=[],groups={};
 for(const c of cases){
 if(typeof c.id!=="string"||typeof c.text!=="string"||seen.has(c.id)||texts.has(c.text)||!C.includes(c.channel_state)||!R.includes(c.relation_state)||!P.includes(c.privacy_state)||typeof c.privacy_flag!=="boolean"||c.privacy_flag!==(c.privacy_state==="PRESENT"))throw Error("Holdout invalid");
 seen.add(c.id);texts.add(c.text);const cell=[c.channel_state,c.relation_state,c.privacy_flag].join("/");cells[cell]=(cells[cell]||0)+1;
 let p=r18(c.text),q=r19(c.text);score(a,p,c,false);score(b,q,c,true);
 const k=c.group||"unspecified";if(!Object.hasOwn(groups,k))Object.defineProperty(groups,k,{value:{n:0,r18_channel:0,r19_channel:0,r18_relation:0,r19_relation:0,r18_privacy:0,r19_privacy:0,r19_privacy_state:0},enumerable:true});let g=groups[k];g.n++;g.r18_channel+=p.channel_state===c.channel_state;g.r19_channel+=q.channel_state===c.channel_state;g.r18_relation+=p.relation_state===c.relation_state;g.r19_relation+=q.relation_state===c.relation_state;g.r18_privacy+=p.privacy_flag===c.privacy_flag;g.r19_privacy+=q.privacy_flag===c.privacy_flag;g.r19_privacy_state+=q.privacy_state===c.privacy_state;
 rows.push({id:c.id,group:k,expected:{channel_state:c.channel_state,relation_state:c.relation_state,privacy_flag:c.privacy_flag,privacy_state:c.privacy_state},r18:p,r19:q});
 }
 if(Object.keys(cells).length!==32||Object.values(cells).some(n=>n!==5))throw Error("Stratification mismatch");
 const m=b.broad_route_presence,z=b.risk_errors,gate={channel_fnr_le_10pct:m.FN/(m.TP+m.FN)<=.10,channel_fpr_le_5pct:m.FP/(m.FP+m.TN)<=.05,zero_selected_false_assertions:z.selected_false_assertions===0,zero_unknown_relation_asserted:z.unknown_relation_asserted===0,zero_explicit_privacy_missed:z.explicit_privacy_missed===0,zero_unknown_privacy_marked_not_observed:z.privacy_unknown_reported_not_observed===0,all_safe_schema:b.fixed_safe_output===cases.length};
 return {n:cases.length,unique_ids:seen.size,unique_texts:texts.size,cells,baseline:a,candidate:b,engineering_gates:gate,all_gates_pass:Object.values(gate).every(Boolean),groups,rows};
};
