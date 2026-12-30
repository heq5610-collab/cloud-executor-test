module.exports=(pred,key,legacy=false)=>{
 if([pred,key].some(a=>a.length!==40||new Set(a.map(x=>x.id)).size!==40))throw Error('coverage')
 let counts={},pairs={},errors=[],exact=0
 let fields=legacy?['pressure','privatePay']:['threat','pressure','privatePay','borrow','extra','switchRisk']
 for(let a of key){
 let p=pred.find(x=>x.id===a.id),bad=[]
 let flag=(obj,f)=>['alert','first','next'].includes(f)?fields.some(k=>obj[k]):f==='common'?obj.pressure||obj.privatePay:obj[f]
 for(let f of [...fields,'alert','common',p.stage]){
 let c=counts[f]??={P:0,N:0,FN:0,FP:0,abstain:0},y=flag(a,f),v=flag(p,f)
 c[y?'P':'N']++
 if(v==null)c.abstain++
 if(v!==y){if(fields.includes(f))bad.push(f);if(y)c.FN++;else if(v)c.FP++}
 }
 if(bad.length)errors.push({id:a.id,pair:a.pair,bad});else exact++
 ;(pairs[a.pair]??=[]).push({ok:!bad.length,y:a.threat||a.pressure||a.privatePay||a.borrow||a.extra||a.switchRisk,stage:p.stage})
 }
 if(Object.keys(pairs).length!==20||Object.values(pairs).some(a=>a.length!==2||a[0].y===a[1].y||a[0].stage!==a[1].stage))throw Error('pairs')
 return {counts,exact,pairExact:Object.values(pairs).filter(a=>a.every(x=>x.ok)).length,errors}
}