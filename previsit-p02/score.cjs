'use strict'
const {first,hold}=require('./keys.json')
const a=require('./predictions.json'),b=require('./holdout.json')
function score(k,levels){
 if(levels.length!==24||new Set(k.flat()).size!==24||k.flat().some(i=>!Number.isInteger(i)||i<1||i>24)||levels.some(v=>!['S','V','U','I'].includes(v)))throw Error('invalid')
 const alert=i=>['S','V'].includes(levels[i-1])
 const missed=k.filter(([i])=>!alert(i)).map(p=>p[0])
 const falseAlerts=k.filter(([,i])=>alert(i)).map(p=>p[1])
 const unknown=levels.filter(v=>v==='U').length
 return {missed,falseAlerts,unknown,covered:24-unknown,correctPairs:k.filter(([i,j])=>alert(i)&&levels[j-1]==='I').length}
}
module.exports={first:score(first,a.map(x=>x.level)),baseline:score(hold,b.map(x=>x.p1==='UNKNOWN'?'U':null)),holdOriginal:score(hold,b.map(x=>x.a.level)),holdRevision:score(hold,b.map(x=>x.b.level))}
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
