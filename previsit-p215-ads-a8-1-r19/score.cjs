module.exports=(pred,key,roles=true)=>{
 if([pred,key].some(a=>a.length!==32||new Set(a.map(x=>x.id)).size!==32))throw Error('coverage')
 let counts={},pairs={},errors=[],exact=0,sets={urges:0,promises:0}
 for(let a of key){
 let p=pred.find(x=>x.id===a.id),bad=[]
 a={...a,alert:a.pressure||a.privatePay}
 for(let f of ['pressure','privatePay','alert']){
 let c=counts[f]??={P:0,N:0,FN:0,FP:0,abstain:0}
 c[a[f]?'P':'N']++
 if(p[f]==null)c.abstain++
 if(p[f]!==a[f]){bad.push(f);if(a[f])c.FN++;else if(p[f])c.FP++}
 }
 if(roles)for(let f of Object.keys(sets)){
 const canonical=v=>JSON.stringify([...new Set(v)].sort())
 if(canonical(a[f])===canonical(p[f]))sets[f]++;else bad.push(f)
 }
 if(bad.length)errors.push({id:a.id,pair:a.pair,bad});else exact++
 ;(pairs[a.pair]??=[]).push({ok:!bad.length,y:a.alert})
 }
 if(Object.keys(pairs).length!==16||Object.values(pairs).some(a=>a.length!==2||a[0].y===a[1].y))throw Error('pairs')
 return {counts,sets:roles?sets:null,exact,pairExact:Object.values(pairs).filter(a=>a.every(x=>x.ok)).length,errors}
}