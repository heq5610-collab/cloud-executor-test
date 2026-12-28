'use strict'
const models=[require('../previsit-p04/final.cjs'),require('./p05.cjs'),require('./p051.cjs')]
const batches=[...require('./blind.json'),require('./reserve.json')]
const keys=require('./labels.json')
function score(rows,k){
 if(rows.length!==2*k.length||new Set(k.flat()).size!==rows.length||k.flat().some(i=>i<1||i>rows.length)||rows.some(r=>r.levels.length!==rows[0].levels.length||/[^USIV]/.test(r.levels)))throw Error('invalid')
 return [...rows[0].levels].map((_,i)=>{
  const v=n=>rows[n-1].levels[i],warn=n=>'SV'.includes(v(n))
  const abstain=rows.filter(r=>r.levels[i]==='U').length
  return {normalU:k.filter(([,n])=>v(n)==='U').length,riskU:k.filter(([r])=>v(r)==='U').length,miss:k.filter(([r])=>!warn(r)).map(p=>p[0]),falseAlarm:k.filter(([,n])=>warn(n)).map(p=>p[1]),abstain,covered:rows.length-abstain,pairs:k.filter(([r,n])=>warn(r)&&v(n)==='I').length}
 })
}
module.exports=batches.map((rows,j)=>{
 if(rows.length!==[32,24,32][j])throw Error('size')
 for(const r of rows){
  const results=models.slice(0,j===2?3:2).map(m=>m.check('https://case.invalid',r.p))
  if(results.map(a=>a.level).join('')!==r.levels||results.some((a,i)=>a.why!==r.reason[i]||a.clearance!==false))throw Error('prediction')
 }
 const output=score(rows,keys[j])
 for(const o of output)if(o.normalU+o.riskU!==o.abstain||o.covered+o.abstain!==rows.length)throw Error('counts')
 return output
})
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
