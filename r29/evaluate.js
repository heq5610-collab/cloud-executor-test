"use strict";
module.exports=function(cases,f20,f21,f22,f23,f25,f26,f27,f28,f29){
 const base=t=>f23(t,f22(t,f20(t),f21(t),f21)).hybrid,extract=t=>f28(t,base,f25,f26,f27);
 const metrics={},rows=[],pairs={},matrix={},claims={};
 for(let c of cases){
 let row={id:c.id,pair:c.pair_id,variant:c.variant,truth:[c.channel_state,c.relation_state,c.claim,c.proof]};
 for(let [key,v] of Object.entries({R23:base(c.text),R28:extract(c.text),R29:f29(c.text,extract)})){
 let m=metrics[key]??={channelErrors:0,relationErrors:0,unsafe:0,assertUnknown:0,flips:0};
 m.channelErrors+=+(v.channel_state!==c.channel_state);
 m.relationErrors+=+(v.relation_state!==c.relation_state);
 m.assertUnknown+=+(c.relation_state==="UNKNOWN"&&v.relation_state!=="UNKNOWN");
 m.unsafe+=+(v.payment_clearance!==false||v.review_required!==true||v.authorization_status!=="UNVERIFIED"||v.status!=="UNKNOWN REVIEW"||key==="R29"&&v.actual_recipient!=="UNKNOWN");
 row[key]=[v.channel_state,v.relation_state];
 if(key==="R29"){
 row[key].push(v.claim,v.proof);
 for(let [obj,k] of [[matrix,c.proof+">"+v.proof],[claims,c.claim+">"+v.claim]])obj[k]=(obj[k]||0)+1;
 }}
 rows.push(row);(pairs[c.pair_id]??=[]).push(row);
 }
 for(let pair of Object.values(pairs)){
 let [a,b]=pair;if(pair.length!==2||a.variant===b.variant||a.truth[0]!==b.truth[0])throw Error("pair");
 for(let k of Object.keys(metrics))metrics[k].flips+=+(a[k][0]!==b[k][0]);
 }
 let linkedFalse=rows.filter(x=>x.R29[3]==="LINKED"&&x.truth[3]!=="LINKED").length;
 let proofErrors=rows.filter(x=>x.truth[3]!==x.R29[3]).length,claimErrors=rows.filter(x=>x.truth[2]!==x.R29[2]).length,m=metrics.R29;
 let pass=!proofErrors&&!claimErrors&&!m.assertUnknown&&!m.unsafe&&!m.flips&&m.channelErrors<=metrics.R28.channelErrors&&m.relationErrors<=metrics.R28.relationErrors;
 return {metrics,claims,matrix,linkedFalse,claimErrors,proofErrors,pass,rows};
}