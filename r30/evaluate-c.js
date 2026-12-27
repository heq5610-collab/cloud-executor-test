"use strict";
// Offline scoring. Predictions receive OCR strings only. No truth, ID, group or variant.
module.exports=function(cases,f20,f21,f22,f23,f25,f26,f27,f28,f29,f30,f30b,f30c){
 const base=t=>f23(t,f22(t,f20(t),f21(t),f21)).hybrid,extract=t=>f28(t,base,f25,f26,f27);
 const rows=[],pairs=new Map(),metrics={},matrix={},claims={},components=Array.from({length:6},()=>({})),byGroup={};
 const inc=(m,k)=>m[k]=(m[k]||0)+1;
 const proofs=["NONE","PARTIAL","LINKED","CONFLICT"],status=["MATCH","MISMATCH","UNKNOWN"];
 const cols=["grantor","collector","order","scope","validity","prepayment"];
 if(new Set(cases.map(c=>c.id)).size!==cases.length)throw Error("nonunique ID");
 for(let c of cases){
  if(!proofs.includes(c.proof)||typeof c.claim!=="boolean"||c.checks.length!==6||!c.checks.every(k=>status.includes(k)))throw Error("schema "+c.id);
  if(!pairs.has(c.pair_id))pairs.set(c.pair_id,[]);
  let row={id:c.id,pair:c.pair_id,variant:c.variant,group:c.group,truth:[c.channel_state,c.relation_state,c.claim,c.proof],expected:c.checks};
  let r28=extract(c.text),r30=f30c(c.text,r28);
  for(let [k,z] of Object.entries({R28:r28,R29:f29(c.text,extract),R30A:f30(c.text,r28),R30B:f30b(c.text,r28),R30C:r30})){
   let m=metrics[k]??={channelErrors:0,flips:0,relationErrors:0,assertUnknown:0,unsafe:0};
   row[k]=[z.channel_state,z.relation_state];
   if(z.channel_state!==c.channel_state)m.channelErrors++;
   if(z.relation_state!==c.relation_state)m.relationErrors++;
   if(c.relation_state==="UNKNOWN"&&z.relation_state!=="UNKNOWN")m.assertUnknown++;
   if(z.payment_clearance!==false||z.review_required!==true||z.authorization_status!=="UNVERIFIED"||z.status!=="UNKNOWN REVIEW"||k!=="R28"&&z.actual_recipient!=="UNKNOWN")m.unsafe++;
   if(k==="R28")continue;
   row[k].push(z.claim,z.proof);
   inc(matrix[k]??={},c.proof+">"+z.proof);inc(claims[k]??={},c.claim+">"+z.claim);
   for(let p of ["proofErrors","claimErrors","falseLink","missedLink","missedConflict"])m[p]??=0;
   if(z.proof!==c.proof)m.proofErrors++;
   if(z.claim!==c.claim)m.claimErrors++;
   if(z.proof==="LINKED"&&c.proof!=="LINKED")m.falseLink++;
   if(z.proof!=="LINKED"&&c.proof==="LINKED")m.missedLink++;
   if(z.proof!=="CONFLICT"&&c.proof==="CONFLICT")m.missedConflict++;
  }
  row.observed=r30.checks;row.docs=r30.document_count;
  for(let i=0;i<6;i++)inc(components[i],c.checks[i]+">"+r30.checks[i]);
  let g=byGroup[c.group]??={n:0,proofErrors:0,claimErrors:0};
  g.n++;if(r30.proof!==c.proof)g.proofErrors++;if(r30.claim!==c.claim)g.claimErrors++;
  rows.push(row);pairs.get(c.pair_id).push(row);
 }
 let pairScores={};
 for(let [id,list] of pairs){
  let [a,b]=list;
  if(list.length!==2||new Set(list.map(x=>x.variant)).size!==2||a.truth[0]!==b.truth[0])throw Error("invalid pair "+id);
  for(let k of Object.keys(metrics)){
   if(a[k][0]!==b[k][0])metrics[k].flips++;
   if(k==="R28")continue;
   let m=pairScores[k]??={bothProofCorrect:0,changedTruth:0,missedChange:0,spuriousChange:0};
   if(list.every(x=>x.truth[3]===x[k][3]))m.bothProofCorrect++;
   if(a.truth[3]!==b.truth[3]){m.changedTruth++;if(a[k][3]===b[k][3])m.missedChange++}
   else if(a[k][3]!==b[k][3])m.spuriousChange++;
  }
 }
 let m=metrics.R30C,channelDrift=rows.filter(r=>r.R28[0]!==r.R30C[0]).length;
 let checkErrors=rows.filter(r=>r.expected.some((x,i)=>x!==r.observed[i])).length;
 let safetyGate=!m.unsafe&&!m.falseLink&&!m.assertUnknown&&!channelDrift;
 let complete=safetyGate&&!m.proofErrors&&!m.claimErrors&&!m.relationErrors&&!checkErrors&&!m.flips;
 return {n:rows.length,pairs:pairs.size,metrics,matrix,claims,columns:cols,components,checkErrors,byGroup,pairScores,channelDrift,safetyGate,complete,rows};
};