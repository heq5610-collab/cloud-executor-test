module.exports=function score(pred,key){
if(pred.length!==48||key.length!==48||new Set(key.map(x=>x.id)).size!==48||new Set(pred.map(x=>x.id)).size!==48)throw Error("ids")
return ['r14','dev2','r1','masked','lastOnly'].map(model=>{
let rows=key.map(k=>{let seq=pred.find(x=>x.id===k.id)[model];if(!seq.length||seq.some(x=>!['CHECK','CLEAR','ALERT'].includes(x)))throw Error('label')
return {...k,last:seq.at(-1),first:seq.indexOf('ALERT')+1||null,ok:seq.at(-1)===(k.label==='R'?'ALERT':'CLEAR')}})
let stats=['ALL',...new Set(rows.map(x=>x.group))].map(group=>{
let a=rows.filter(x=>group==='ALL'||x.group===group),r=a.filter(x=>x.label==='R'),n=a.filter(x=>x.label==='N'),pairs=[...new Set(a.map(x=>x.group+'|'+x.pair))].map(p=>a.filter(x=>x.group+'|'+x.pair===p))
if(pairs.some(p=>p.length!==2||new Set(p.map(x=>x.label)).size!==2)||r.length+n.length!==a.length)throw Error("pairs")
let hits=r.filter(x=>x.last==='ALERT').length,fp=n.filter(x=>x.last==='ALERT').length,reject=a.filter(x=>x.last==='CHECK').length
return {onTime:r.filter(x=>x.first===x.onset).length,early:r.filter(x=>x.first&&x.first<x.onset).length,late:r.filter(x=>x.first>x.onset).length,never:r.filter(x=>!x.first).length,group,R:r.length,N:n.length,hits,fp,reject,riskCheck:r.filter(x=>x.last==='CHECK').length,riskClear:r.filter(x=>x.last==='CLEAR').length,missRate:(r.length-hits)/r.length,fpRate:fp/n.length,rejectRate:reject/a.length,alertRate:hits/r.length,pairOK:pairs.filter(p=>p.every(x=>x.ok)).length,everR:r.filter(x=>x.first).length,everN:n.filter(x=>x.first).length}
})
return {model,stats,rows}
})
}