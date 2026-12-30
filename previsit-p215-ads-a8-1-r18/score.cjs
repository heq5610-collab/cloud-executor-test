module.exports=(pred,key)=>{
 const flags=['check','privatePay','pressure','alert'],nums=['gross','other','count','voids']
 const summary={},pairs={},errors=[]
 if(pred.length!==32||key.length!==32||[pred,key].some(a=>new Set(a.map(x=>x.id)).size!==32))throw Error('coverage')
 for(let f of flags)summary[f]={P:0,N:0,FN:0,FP:0,abstain:0}
 for(let f of [...nums,'joint'])summary[f]=0
 for(let a of key){
  let p=pred.find(x=>x.id===a.id),bad=[]
  a={...a,alert:a.check||a.privatePay||a.pressure}
  for(let f of nums)if(p[f]===a[f])summary[f]++;else bad.push(f)
  if(!bad.length)summary.joint++
  for(let f of flags){
   let t=summary[f]
   t[a[f]?'P':'N']++
   if(p[f]==null)t.abstain++
   if(p[f]!==a[f]){bad.push(f);if(a[f])t.FN++;else if(p[f])t.FP++}
  }
  if(bad.length)errors.push({id:a.id,bad})
  ;(pairs[a.pair]??=[]).push(!bad.length)
 }
 if(Object.keys(pairs).length!==16||Object.values(pairs).some(x=>x.length!==2))throw Error('pair')
 return {summary,pairExact:Object.values(pairs).filter(x=>x.every(Boolean)).length,errors}
}