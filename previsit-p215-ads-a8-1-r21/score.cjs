module.exports=(pred,key)=>{
 if([pred,key].some(a=>a.length!==40||new Set(a.map(x=>x.id)).size!==40))throw Error('coverage')
 let counts={},pairs={},errors=[]
 for(let a of key){
 let p=pred.find(x=>x.id===a.id),y=a.pressure,v=p.pressure
 if([v,y].some(x=>![true,false,null].includes(x)))throw Error('label')
 for(let stage of ['all',p.stage]){
 let c=counts[stage]??={P:0,N:0,U:0,FN:0,FP:0,knownAbstain:0,unknownCorrect:0,unknownAlert:0,exact:0}
 c[y===null?'U':y?'P':'N']++
 if(y===v)c.exact++
 if(y===null){if(v===null)c.unknownCorrect++;if(v===true)c.unknownAlert++}
 else{if(v===null)c.knownAbstain++;if(y&&v!==true)c.FN++;if(!y&&v)c.FP++}
 }
 if(y!==v)errors.push({id:a.id,pair:a.pair,y,v})
 ;(pairs[a.pair]??=[]).push({ok:y===v,y,stage:p.stage})
 }
 if(Object.keys(pairs).length!==20||Object.values(pairs).some(a=>a.length!==2||a[0].y===a[1].y||a[0].stage!==a[1].stage))throw Error('pairs')
 return {counts,pairExact:Object.values(pairs).filter(a=>a.every(x=>x.ok)).length,errors}
}