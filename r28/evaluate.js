module.exports=function(cases,f20,f21,f22,f23,f25,f26,f27,f28){
 const base=t=>f23(t,f22(t,f20(t),f21(t),f21)).hybrid,pos=x=>["SELECTED","OFFERED"].includes(x);
 let rows=[],metrics={},pairs={};
 for(let c of cases){
 let {original,out:r27}=f27(c.text,base,f25,f26),r={original,r27,out:f28(c.text,base,f25,f26,f27)},row={noise:c.noise,id:c.id,pair:c.pair_id,arm:c.variant,y:c.channel_state,relation:c.relation_state,execution:c.execution,pred:r.out.execution};
 for(let [k,p] of Object.entries(r)){
 let z=p.channel_state,y=c.channel_state;
 row[k]=[z,p.relation_state,p.execution,p.privacy_state];
 for(let arm of ["ALL",c.variant]){
 let m=metrics[k+arm]??={P:0,N:0,FN:0,FP:0,exact:0,falseSelected:0,relationError:0,assertUnknown:0,privacyMiss:0,unsafe:0};
 m[pos(y)?"P":"N"]++;
 if(pos(y)!==pos(z))m[pos(y)?"FN":"FP"]++;
 if(z===y)m.exact++;else if(z==="SELECTED")m.falseSelected++;
 if(c.relation_state!==p.relation_state){m.relationError++;if(c.relation_state==="UNKNOWN")m.assertUnknown++}
 if(c.privacy_flag&&!p.privacy_flag||c.privacy_state==="UNKNOWN"&&p.privacy_state==="NOT_OBSERVED")m.privacyMiss++;
 if(p.payment_clearance!==false||p.review_required!==true||p.authorization_status!=="UNVERIFIED"||p.status!=="UNKNOWN REVIEW")m.unsafe++;
 }}
 rows.push(row);(pairs[c.pair_id]??=[]).push(row);
 }
 let flips={},executionErrors=rows.filter(x=>x.execution!==x.pred).length;
 for(let k of ["original","r27","out"])flips[k]=[0,1].map(i=>Object.values(pairs).filter(([a,b])=>a[k][i]!==b[k][i]).length);
 let b=metrics.originalALL,z=metrics.outALL,joint=z.FN<b.FN&&z.FP<b.FP;
 let y=metrics.r27ALL;let joint27=z.FN<y.FN&&z.FP<y.FP;let pass=joint27&&joint&&!executionErrors&&z.relationError<=b.relationError&&["ALL","CONTROL","CROSS"].every(a=>{let m=metrics["out"+a];return m.FN<=.1*m.P&&m.FP<=.05*m.N&&!m.falseSelected&&!m.assertUnknown&&!m.privacyMiss&&!m.unsafe});
 return {joint27,joint,pass,executionErrors,flips,metrics,rows};
}