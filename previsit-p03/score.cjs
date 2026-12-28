'use strict'
function score(pred,y,pairs=[]){
 if(pred.length!==24||y.length!==24||pred.some(v=>!['U','I','V','S'].includes(v))||y.some(v=>!['N','R','U'].includes(v)))throw Error('input')
 const warn=i=>['S','V'].includes(pred[i])
 const ids=fn=>y.flatMap((t,i)=>fn(t,i)?[i+1]:[])
 return {R:ids(t=>t==='R').length,N:ids(t=>t==='N').length,U:ids(t=>t==='U').length,miss:ids((t,i)=>t==='R'&&!warn(i)),fp:ids((t,i)=>t==='N'&&warn(i)),unknownAlerts:ids((t,i)=>t==='U'&&warn(i)),abstain:pred.filter(x=>x==='U').length,covered:pred.filter(x=>x!=='U').length,correctPairs:pairs.length?pairs.filter(([r,n])=>warn(r-1)&&pred[n-1]==='I').length:null}
}
const a=require('./frozen.json').data,b=require('./hold.json'),k=require('./keys.json')
for(const pairs of [k.pairs,k.hold])if(pairs.length!==12||new Set(pairs.flat()).size!==24||pairs.flat().some(i=>i<1||i>24))throw Error('pairs')
const y=b.map((_,i)=>k.hold.some(([r])=>r===i+1)?'R':'N')
const first=[0,1,2].map(i=>{let labels=k.labels.map(x=>x[i]),pairs=i===2?k.pairs:[]
return {p02:score(a.map(r=>r.base),labels,pairs),p03:score(a.map(r=>r.levels[i]),labels,pairs)}})
const second=[0,1,2].map(i=>score(b.map(r=>r.levels[i]),y,k.hold))
module.exports={first,second}
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
