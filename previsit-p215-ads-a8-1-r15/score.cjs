module.exports=function score(p,key){
if([p,key].some(a=>a.length!==32||new Set(a.map(x=>x.id)).size!==32))throw Error('IDs')
const roles=['promiser','asker','beneficiary','pusher'],U='UNKNOWN',count=(a,f)=>a.filter(f).length
return ['baseline','r15','masked'].map(model=>{
let rows=key.map(k=>{const pred=p.find(x=>x.id===k.id),seq=pred[model],state=pred.state,R=k.label==='R',last=seq.at(-1),first=seq.indexOf('ALERT')+1||null
if(!['R','N'].includes(k.label)||typeof k.extra!=='boolean'||R&&!(k.onset>0&&k.onset<=seq.length))throw Error(k.id)
return {...k,last,first,ok:last===(R?'ALERT':'CLEAR'),...(model==='r15'?{guess:Object.fromEntries([...roles,'order','extra'].map(f=>[f,state[f]])),errs:[...roles,'order','extra'].filter(f=>k[f]!==state[f])}:{})}})
let stats=['ALL','首付',...new Set(rows.map(x=>x.group))].map(g=>{
let a=rows.filter(x=>g==='ALL'||(g==='首付'?!x.group.includes('追加'):x.group===g)),r=a.filter(x=>x.label==='R'),n=a.filter(x=>x.label==='N'),pairs=r.map(x=>[x,n.find(y=>y.group===x.group&&x.pair===y.pair)])
if(r.length!==n.length||new Set(pairs.map(t=>t[1])).size!==n.length||pairs.some(t=>!t[1]))throw Error('pairs')
let hits=count(r,x=>x.ok),fp=count(n,x=>x.last==='ALERT'),reject=count(a,x=>x.last==='CHECK')
return {g,R:r.length,N:n.length,hits,fp,reject,riskClear:count(r,x=>x.last==='CLEAR'),missRate:1-hits/r.length,fpRate:fp/n.length,rejectRate:reject/a.length,hitRate:hits/r.length,onTime:count(r,x=>x.first===x.onset),early:count(r,x=>x.first&&x.first<x.onset),late:count(r,x=>x.first>x.onset),disturb:count(n,x=>x.first),pairs:count(pairs,t=>t.every(x=>x.ok)),...(model==='r15'?{joint:count(r,x=>x.ok&&!x.errs.length),roleOK:count(r,x=>roles.every(f=>x[f]===x.guess[f])),falseBind:count(n,x=>x.errs.length),fields:Object.fromEntries([...roles,'order'].map(f=>[f,{correct:count(r,x=>x[f]===x.guess[f]),known:count(r,x=>x[f]!==U),knownOK:count(r,x=>x[f]!==U&&x[f]===x.guess[f]),unknownFilled:count(r,x=>x[f]===U&&x.guess[f]!==U)}])),extra:count(a,x=>x.extra),extraHits:count(a,x=>x.extra&&x.guess.extra),extraFP:count(a,x=>!x.extra&&x.guess.extra)}:{})}
});return {model,stats,rows}
})
}