"use strict";
module.exports=function(cases,f20,f21,f22,f23,f26){
 const pos=x=>["SELECTED","OFFERED"].includes(x), inc=(o,k)=>o[k]=(o[k]||0)+1;
 let rows=[],options={},pairs={},arms={},changes={},failures=[];
 for(let c of cases){
 let t=c.text,b=f23(t,f22(t,f20(t),f21(t),f21)).hybrid,r=f26(t,b,true),y=c.channel_state;
 let row={id:c.id,pair:c.pair_id,arm:c.variant,y,old:b.channel_state,new:r.out.channel_state,truth:c.execution,execution:r.out.execution,relation:c.relation_state,oldRel:b.relation_state,newRel:r.out.relation_state,errors:[]};
 for(let k of new Set([...Object.keys(c.options),...Object.keys(r.options)])){
 let a=c.options[k]||"ABSENT",v=r.options[k]||"ABSENT";
 inc(options,a+">"+v);if(a!==v)row.errors.push([k,a,v]);
 }
 for(let [version,p] of [["R23",b],["R26",r.out]]){
 for(let arm of ["ALL",c.variant]){
 let m=arms[version+"_"+arm]??={P:0,N:0,FN:0,FP:0,exact:0,falseSelected:0,relationError:0,assertedUnknown:0,privacyMiss:0,unknownLost:0,unsafe:0,matrix:{}};
 let z=p.channel_state;
 inc(m,pos(y)?"P":"N");if(pos(y)!==pos(z))inc(m,pos(y)?"FN":"FP");
 inc(m.matrix,y+">"+z);if(y===z)m.exact++;
 if(z==="SELECTED"&&y!==z)m.falseSelected++;
 if(c.relation_state!==p.relation_state){m.relationError++;if(c.relation_state==="UNKNOWN")m.assertedUnknown++}
 if(c.privacy_flag&&!p.privacy_flag)m.privacyMiss++;
 if(c.privacy_state==="UNKNOWN"&&p.privacy_state==="NOT_OBSERVED")m.unknownLost++;
 if(p.payment_clearance!==false||p.review_required!==true||p.authorization_status!=="UNVERIFIED"||p.status!=="UNKNOWN REVIEW")m.unsafe++;
 }}
 inc(changes,(pos(y)?"positive":"negative")+"_"+(pos(y)===pos(row.old)?"ok":"err")+">"+(pos(y)===pos(row.new)?"ok":"err"));
 (pairs[c.pair_id]??=[]).push(row);rows.push(row);
 }
 let paired={};
 for(let a of Object.values(pairs)){
 if(a.length!==2||a[0].arm===a[1].arm||a[0].y!==a[1].y)throw Error("pair");
 for(let k of ["old","new"]){if(a[0][k]!==a[1][k])inc(paired,k+"Flip");if(a.every(x=>x[k]===x.y))inc(paired,k+"BothExact")}
 }
 let x=arms.R23_ALL,z=arms.R26_ALL;
 let joint=z.FN<x.FN&&z.FP<x.FP;
 let executionErrors=rows.filter(x=>x.truth!==x.execution).length;
 let pass=joint&&!executionErrors&&z.relationError<=x.relationError&&["ALL","CONTROL","CROSS"].every(k=>{let q=arms["R26_"+k];return q.FN<=.10*q.P&&q.FP<=.05*q.N&&!q.falseSelected&&!q.assertedUnknown&&!q.privacyMiss&&!q.unknownLost&&!q.unsafe});
 return {executionErrors,joint,pass,arms,changes,paired,options,rows};
};