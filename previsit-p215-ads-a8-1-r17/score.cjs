module.exports=(p,k,q)=>{
 if([p,k,q].some(a=>a.length!==32||new Set(a.map(x=>x.id)).size!==32))throw Error("ids")
 let F=['gross','refund','net','count','merchants','conflict'],eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),count=(a,f)=>a.filter(f).length
 let rows=k.map(x=>{
 let y=p.find(t=>t.id===x.id),rec=q.find(t=>t.id===x.id).records,wrong=F.filter(f=>!eq(y.money[f],x[f]))
 let models={}
 for(let m of ['base','dev','r17']){
 let z=y[m],last=z.at(-1),first=z.indexOf('ALERT')+1||null
 models[m]={last,first,ok:last===(x.label==='R'?'ALERT':'CLEAR')}
 }
 return {...x,rec,wrong,models,review:y.history.at(-1).amountReview}
 })
 let risk=rows.filter(x=>x.label==='R'),pairs=risk.map(r=>[r,rows.find(n=>n.group===r.group&&n.pair===r.pair&&n.label==='N')])
 if(pairs.length!==16||new Set(pairs.map(t=>t[1])).size!==16||pairs.some(([r,n])=>!n||!eq(n.rec,r.rec)||F.some(f=>!eq(r[f],n[f]))))throw Error('ledger pair')
 let stats=[]
 for(let g of ['ALL','首付前',...new Set(k.map(x=>x.group))]){
 let t=pairs.filter(([x])=>g==='ALL'||(g==='首付前'?x.group.includes('首付'):x.group===g)),r=t.map(a=>a[0]),n=t.map(a=>a[1]),scores={}
 for(let m of ['base','dev','r17']){
 let hits=count(r,x=>x.models[m].ok),fp=count(n,x=>x.models[m].last==='ALERT'),reject=count(t.flat(),x=>x.models[m].last==='CHECK')
 scores[m]={hits,fp,reject,missRate:1-hits/r.length,fpRate:fp/n.length,rejectRate:reject/t.flat().length,hitRate:hits/r.length,onTime:count(r,x=>x.models[m].first===x.onset),early:count(r,x=>x.models[m].first&&x.models[m].first<x.onset),late:count(r,x=>x.models[m].first>x.onset),disturb:count(n,x=>x.models[m].first),pairs:count(t,z=>z.every(x=>x.models[m].ok))}
 }
 stats.push({g,n:r.length,scores,correct:Object.fromEntries(F.map(f=>[f,count(r,x=>!x.wrong.includes(f))])),allMoney:count(r,x=>!x.wrong.length),joint:count(t,z=>z.every(x=>x.models.r17.ok&&!x.wrong.length)),conflicts:count(r,x=>x.conflict),missedConflicts:count(r,x=>x.conflict&&x.wrong.includes('conflict')),falseConflicts:count(r,x=>!x.conflict&&x.wrong.includes('conflict'))})
 }
 return {stats,rows}
}