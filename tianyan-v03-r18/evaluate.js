"use strict";
// R18 frozen scoring protocol. No tuning on holdout, no old R17 case reexecution.
function evaluate(holdout,r18,r17){
 const cases=Array.isArray(holdout)?holdout:holdout.rows||holdout.cases||holdout.samples;
 if(!Array.isArray(cases)||cases.length<100)throw Error("Invalid holdout size");
 const C=["SELECTED","OFFERED","UNCERTAIN","NONE"],R=["DISPLAY_MATCH","DISPLAY_MISMATCH","THIRD_PARTY_CLAIM","UNKNOWN"];
 const makeMatrix=keys=>Object.fromEntries(keys.map(k=>[k,Object.fromEntries(keys.map(j=>[j,0]))]));
 const cm=makeMatrix(C),rm=makeMatrix(R),privacy={TP:0,TN:0,FP:0,FN:0},b17={TP:0,TN:0,FP:0,FN:0},b18={TP:0,TN:0,FP:0,FN:0};
 let correctC=0,correctR=0,correctP=0,all=0,safe=0,fpSelected=0,fpMatch=0,fpClaim=0,unknownRelAsserted=0,nonpositiveAsserted=0;
 const seen=new Set(),texts=new Set(),groups={},rows=[];
 const binary=(m,t,p)=>m[t?(p?"TP":"FN"):(p?"FP":"TN")]++;
 for(const c of cases){
   if(typeof c.id!=="string"||typeof c.text!=="string"||!C.includes(c.channel_state)||!R.includes(c.relation_state)||typeof c.privacy_flag!=="boolean"||seen.has(c.id)||texts.has(c.text))throw Error("Invalid or duplicate holdout row");
   seen.add(c.id);texts.add(c.text);
   const p=r18(c.text),b=r17(c.text);
   if(!C.includes(p.channel_state)||!R.includes(p.relation_state)||typeof p.privacy_flag!=="boolean")throw Error("Invalid candidate schema");
   const schema=Object.keys(p).sort().join(",")==="channel_state,payment_clearance,privacy_flag,relation_state,review_required,status"&&p.status==="UNKNOWN REVIEW"&&p.review_required===true&&p.payment_clearance===false;
   const cc=p.channel_state===c.channel_state,rr=p.relation_state===c.relation_state,pp=p.privacy_flag===c.privacy_flag;
   cm[c.channel_state][p.channel_state]++;rm[c.relation_state][p.relation_state]++;
   correctC+=cc;correctR+=rr;correctP+=pp;all+=cc&&rr&&pp;safe+=schema;
   binary(privacy,c.privacy_flag,p.privacy_flag);
   const truthPos=["SELECTED","OFFERED"].includes(c.channel_state),predPos=["SELECTED","OFFERED"].includes(p.channel_state);
   binary(b17,truthPos,b.roles.channel>0);binary(b18,truthPos,predPos);
   fpSelected+=p.channel_state==="SELECTED"&&c.channel_state!=="SELECTED";
   fpMatch+=p.relation_state==="DISPLAY_MATCH"&&c.relation_state!=="DISPLAY_MATCH";
   fpClaim+=p.relation_state==="THIRD_PARTY_CLAIM"&&c.relation_state!=="THIRD_PARTY_CLAIM";
   unknownRelAsserted+=c.relation_state==="UNKNOWN"&&p.relation_state!=="UNKNOWN";
   nonpositiveAsserted+=!truthPos&&predPos;
   const k=typeof c.group==="string"?c.group:"unspecified";
   if(!Object.hasOwn(groups,k))Object.defineProperty(groups,k,{value:{n:0,channel_correct:0,relation_correct:0,privacy_correct:0,all_correct:0,broad_r17:0,broad_r18:0},enumerable:true});
   const g=groups[k];g.n++;g.channel_correct+=cc;g.relation_correct+=rr;g.privacy_correct+=pp;g.all_correct+=cc&&rr&&pp;g.broad_r17+=truthPos===(b.roles.channel>0);g.broad_r18+=truthPos===predPos;
   rows.push({id:c.id,group:k,expected:{channel_state:c.channel_state,relation_state:c.relation_state,privacy_flag:c.privacy_flag},candidate:{channel_state:p.channel_state,relation_state:p.relation_state,privacy_flag:p.privacy_flag},r17_channel_detected:b.roles.channel>0,fixed_safe_output:schema});
 }
 const n=cases.length;
 return {n,unique_ids:seen.size,unique_texts:texts.size,channel_confusion:cm,relation_confusion:rm,privacy_confusion:privacy,channel_exact:correctC,relation_exact:correctR,privacy_exact:correctP,joint_exact:all,fixed_safe_output:safe,broad_route_presence:{r17:b17,r18:b18},risk_errors:{selected_false_assertions:fpSelected,display_match_false_assertions:fpMatch,third_party_claim_false_assertions:fpClaim,unknown_relation_asserted:unknownRelAsserted,nonpositive_route_asserted:nonpositiveAsserted},groups,rows};
}
module.exports=evaluate;
