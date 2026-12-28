'use strict'
const files=['predictions.json','hold.json','audit.json']
const models=['../previsit-p03/revision.cjs','./rules.cjs','./revision.cjs','./final.cjs'].map(n=>require(n).check)
const keys=require('./keys.json')
function score(rows,k){
 if(rows.length!==24||k.length!==12||new Set(k.flat()).size!==24||k.flat().some(i=>i<1||i>24)||rows.some(r=>r.levels.length!==rows[0].levels.length||/[^USIV]/.test(r.levels)))throw Error('invalid')
 return [...rows[0].levels].map((_,i)=>{
  const v=n=>rows[n-1].levels[i],warn=n=>'SV'.includes(v(n))
  const abstain=rows.filter(r=>r.levels[i]==='U').length
  return {miss:k.filter(([r])=>!warn(r)).map(p=>p[0]),falseAlarm:k.filter(([,n])=>warn(n)).map(p=>p[1]),abstain,covered:24-abstain,pairs:k.filter(([r,n])=>warn(r)&&v(n)==='I').length}
 })
}
module.exports=files.map((f,j)=>{
 const {url,rows}=require('./'+f)
 for(const r of rows){
  const levels=models.slice(0,j+2).map(fn=>fn(url,r.p).level).join('')
  if(levels!==r.levels)throw Error('prediction mismatch '+f)
 }
 return score(rows,keys[j])
})
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
