module.exports=(p,k)=>{
if([p,k].some(a=>a.length!==24||new Set(a.map(x=>x.id)).size!==24))throw Error('coverage')
let pairs={},groups={},errors=[]
for(let y of k){let a=p.find(x=>x.id===y.id),ok=a.w===y.w&&a.m===y.m
for(let g of ['all',y.group]){
let c=groups[g]??={P:0,N:0,FN:0,FP:0,early:0,timely:0,late:0,never:0,anyFP:0,m:0,joint:0,abstainKnown:0,unknownOK:0}
c[y.w?'P':'N']++;if(y.w!==a.w)c[y.w?'FN':'FP']++
if(y.w)c[!a.first?'never':a.first===y.at?'timely':a.first<y.at?'early':'late']++
else if(a.first)c.anyFP++
c.m+=+(a.m===y.m);c.joint+=+ok;if(a.m==='U')c[y.m==='U'?'unknownOK':'abstainKnown']++
}
if(!ok||a.first!==y.at)errors.push([a.id,[y.w,y.m,y.at],[a.w,a.m,a.first]])
;(pairs[y.pair]??=[]).push({ok,w:y.w})
}
let rows=Object.values(pairs);if(rows.length!==12||rows.some(r=>r.length!==2||r[0].w===r[1].w))throw Error('pair')
return {groups,strict:rows.filter(r=>r.every(x=>x.ok)).length,errors}
}