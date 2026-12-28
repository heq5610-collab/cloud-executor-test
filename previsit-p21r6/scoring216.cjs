function score(fuse,c) {
 const got=fuse(c.input), exp=c.expected, by=new Map(got.rows.map(r=>[r.id,r])), failures=[], ids=[];
 for(const g of exp.groups){const rr=g.map(x=>by.get(x));const id=rr[0]?.objectId;if(!id||id==='UNKNOWN'||rr.some(r=>r?.status!=='BOUND'||r.objectId!==id)) failures.push('group:'+g.join(','));ids.push(id)}
 if(new Set(ids).size!==ids.length)failures.push('distinct');
 if(got.objects.length!==exp.objectCount)failures.push('objectCount');
 for(const [id,states] of Object.entries(exp.requiredStatuses||{}))if(!states.includes(by.get(id)?.status))failures.push('status:'+id);
 for(const id of exp.notBound||[])if(by.get(id)?.objectId!=='UNKNOWN'||by.get(id)?.status==='BOUND')failures.push('notBound:'+id);
 if(JSON.stringify(got.warnings.map(x=>x.type).sort())!==JSON.stringify(exp.warningTypes.slice().sort()))failures.push('warnings');
 if(got.advisory!==exp.advisory)failures.push('advisory');
 if(got.mirrorCandidates.length!==exp.mirrorCount)failures.push('mirrorCount');
 for(const k of ['verifiedActualPayment','verifiedActualRefund','actualMerchant','finalFundsRecipient'])if(got[k]!=='UNKNOWN')failures.push('invariant:'+k);
 if(got.clearance!==false)failures.push('clearance');
 return {id:c.id,pass:!failures.length,failures,got};
 }
module.exports={score};
