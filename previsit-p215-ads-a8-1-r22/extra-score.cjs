module.exports=(p,k)=>{
if([p,k].some(x=>x.length!==24||new Set(x.map(y=>y.id)).size!==24))throw Error('size')
let groups={},matrix={},pairs={},errors=[]
for(let y of k){
let a=p.find(z=>z.id===y.id),match=a.w===y.w,ok=match&&a.m===y.m
for(let g of ['all',y.stage]){
let b=groups[g]??={P:0,N:0,FN:0,FP:0,m:0,joint:0};b[y.w?'P':'N']++;if(!match)b[y.w?'FN':'FP']++;b.m+=+(a.m===y.m);b.joint+=+ok}
matrix[y.m+a.m]=(matrix[y.m+a.m]||0)+1
if(!ok)errors.push({id:y.id,truth:[y.w,y.m],got:[a.w,a.m]})
;(pairs[y.pair]??=[]).push({ok,w:y.w,stage:y.stage})
}
let rows=Object.values(pairs);if(rows.length!==12||rows.some(r=>r.length!==2||r[0].w===r[1].w||r[0].stage!==r[1].stage))throw Error("pair")
return {groups,matrix,strict:rows.filter(r=>r.every(x=>x.ok)).length,errors}
}