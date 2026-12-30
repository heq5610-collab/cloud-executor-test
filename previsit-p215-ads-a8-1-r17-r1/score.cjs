module.exports=function score(p,k,q){
 if([p,k,q].some(a=>a.length!==32||new Set(a.map(x=>x.id)).size!==32))throw Error('ids')
 const F=['gross','refund','net','count','merchants','conflict'],count=(a,f)=>a.filter(f).length,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 let rows=k.map(x=>{
  let y=p.find(z=>z.id===x.id),last=y.history.at(-1),text=q.find(z=>z.id===x.id).text,models={}
  for(let [m,l] of [['base',y.oldMoney],['r1',y.l]]){
   let seq=y[m],end=seq.at(-1),first=seq.indexOf('ALERT')+1||null
   models[m]={end,first,ok:end===(x.label==='R'?'ALERT':'CLEAR'),wrong:F.filter(f=>!eq(l[f],x[f]))}
  }
  return {...x,text,models,predStatus:last.status,predReview:last.review,match:last.status===x.status,reviewOK:last.review===x.review}
 })
 let pairs=[...new Set(rows.map(x=>x.pair))].map(t=>rows.filter(x=>x.pair===t))
 if(pairs.length!==16||pairs.some(([x,y,...rest])=>!y||rest.length||x.text!==y.text||x.label!==y.label||x.onset!==y.onset||x.status===y.status))throw Error('pair')
 let R=pairs.filter(t=>t[0].label==='R'),N=pairs.filter(t=>t[0].label==='N'),metrics={}
 for(let m of ['base','r1']){
  let ok=x=>x.models[m].ok,ledger=x=>!x.models[m].wrong.length
  let hits=count(R,t=>t.every(ok)),fp=count(N,t=>t.some(x=>x.models[m].end==='ALERT')),reject=count(pairs,t=>t.some(x=>x.models[m].end==='CHECK'))
  metrics[m]={hits,fp,reject,missRate:1-hits/R.length,fpRate:fp/N.length,rejectRate:reject/pairs.length,onTime:count(R,t=>t.every(x=>x.onset===x.models[m].first)),disturb:count(N,t=>t.some(x=>x.models[m].first)),allMoney:count(rows,ledger),fields:Object.fromEntries(F.map(f=>[f,count(rows,x=>!x.models[m].wrong.includes(f))]))}
 }
 let complete=x=>x.models.r1.ok&&!x.models.r1.wrong.length&&x.match&&x.reviewOK
 return {metrics,link:{match:count(rows,x=>x.match),pairOK:count(pairs,t=>t.every(x=>x.match)),need:count(rows,x=>x.review),miss:count(rows,x=>x.review&&!x.predReview),falseAlarm:count(rows,x=>!x.review&&x.predReview),joint:count(rows,complete),jointPairs:count(pairs,t=>t.every(complete))},rows}
}