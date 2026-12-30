module.exports=(p,k,legacy=false)=>{
 if([p,k].some(a=>a.length!==36||new Set(a.map(x=>x.id)).size!==36))throw Error('coverage')
 let counts={},pairs={},errors=[]
 for(let a of k){
 let b=p.find(x=>x.id===a.id),y=a.level===2,z=b.level===2,s=a.pressure===b.pressure,t=a.level===b.level
 for(let g of ['all',b.stage,a.pressure===null?'uncertain':'known']){
 let c=counts[g]??={P:0,N:0,FN:0,FP:0,level:0,pressure:0,joint:0,abstain:0}
 c[y?'P':'N']++
 if(y&&!z)c.FN++
 if(!y&&z)c.FP++
 if(!legacy&&t)c.level++
 if(s)c.pressure++
 if(!legacy&&s&&t)c.joint++
 if(b.pressure===null)c.abstain++
 }
 if(!s||(legacy?y!==z:!t))errors.push({id:a.id,pair:a.pair,expected:[a.level,a.pressure],predicted:[b.level,b.pressure]})
 ;(pairs[a.pair]??=[]).push({ok:s&&t,pause:y===z,y,stage:b.stage})
 }
 let v=Object.values(pairs)
 if(v.length!==18||v.some(a=>a.length!==2||a[0].stage!==a[1].stage||a[0].y===a[1].y))throw Error('pairs')
 if(legacy)for(let c of Object.values(counts))c.level=c.joint=null
 return {counts,strict:legacy?null:v.filter(a=>a.every(t=>t.ok)).length,pausePairs:v.filter(a=>a.every(t=>t.pause)).length,errors}
}