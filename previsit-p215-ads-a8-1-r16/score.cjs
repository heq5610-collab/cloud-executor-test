module.exports=function score(p,k){
if([p,k].some(a=>a.length!==32||new Set(a.map(x=>x.id)).size!==32))throw Error('ids')
const F=['promiser','asker','beneficiary','pusher'],U='UNKNOWN',count=(a,f)=>a.filter(f).length
return ['base','dev','r16'].map(model=>{
let rows=k.map(x=>{
let y=p.find(z=>z.id===x.id),v=y[model],last=v.at(-1),first=v.indexOf('ALERT')+1||null,R=x.label==='R',r={...x,last,first,ok:last===(R?'ALERT':'CLEAR')}
if(model==='r16'){
 let z=y.history.at(-1)
 r.guess=z;r.wrong=F.filter(f=>x[f]!==z[f])
 r.bound=z.at.asker===x.at.asker
 r.joint=r.ok&&!r.wrong.length&&r.bound&&z.extra===x.extra
 r.firstSeen=Object.fromEntries(F.map(f=>[f,x[f]===U?null:y.history.findIndex(w=>w[f]===x[f])+1||null]))
 r.premature=F.filter(f=>y.history.some((w,i)=>w[f]!==U&&(!x.at[f]||i+1<x.at[f])))
}
return r
})
let stats=['ALL','首付',...new Set(rows.map(x=>x.group))].map(g=>{
let a=rows.filter(x=>g==='ALL'||(g==='首付'?!x.group.includes('追加'):x.group===g)),r=a.filter(x=>x.label==='R'),n=a.filter(x=>x.label==='N'),pairs=r.map(x=>[x,n.find(y=>y.group===x.group&&y.pair===x.pair)])
if(r.length!==n.length||pairs.some(t=>!t[1])||new Set(pairs.map(t=>t[1])).size!==n.length)throw Error('pairs')
let hits=count(r,x=>x.ok),fp=count(n,x=>x.last==='ALERT'),reject=count(a,x=>x.last==='CHECK')
return {g,R:r.length,N:n.length,hits,fp,reject,riskClear:count(r,x=>x.last==='CLEAR'),missRate:(r.length-hits)/r.length,fpRate:fp/n.length,rejectRate:reject/a.length,onTime:count(r,x=>x.first===x.onset),early:count(r,x=>x.first&&x.first<x.onset),late:count(r,x=>x.first>x.onset),disturb:count(n,x=>x.first),pairs:count(pairs,t=>t.every(x=>x.ok)),...(model==='r16'?{joint:count(r,x=>x.joint),roles:count(r,x=>!x.wrong.length),bound:count(r,x=>x.bound),falseBinding:count(n,x=>x.wrong.length||!x.bound),fields:Object.fromEntries(F.map(f=>[f,{correct:count(r,x=>x[f]===x.guess[f]),known:count(r,x=>x[f]!==U),knownOK:count(r,x=>x[f]!==U&&x[f]===x.guess[f]),firstExact:count(r,x=>x[f]!==U&&x.firstSeen[f]===x.at[f]),earlyFill:count(r,x=>x.premature.includes(f)),unknownFilled:count(r,x=>x[f]===U&&x.guess[f]!==U)}])),extra:count(a,x=>x.extra),extraHits:count(a,x=>x.extra&&x.guess.extra),extraFP:count(a,x=>!x.extra&&x.guess.extra)}:{})}
})
return {model,stats,rows}
})}