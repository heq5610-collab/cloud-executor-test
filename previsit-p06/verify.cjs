'use strict'
function score(rows,pairs){
 if(rows.length!==pairs.length*2||new Set(pairs.flat()).size!==rows.length||pairs.flat().some(x=>x<1||x>rows.length))throw Error('pairs')
 return [...rows[0].l].map((_,j)=>{
 const v=i=>rows[i-1].l[j],warn=i=>['V','S'].includes(v(i))
 const misses=pairs.filter(([r])=>!warn(r)).map(p=>p[0]),fp=pairs.filter(([,n])=>warn(n)).map(p=>p[1])
 const u=rows.filter(x=>x.l[j]==='U').length
 return {misses,fp,u,covered:rows.length-u,normalU:pairs.filter(([,n])=>v(n)==='U').length,whole:pairs.filter(([r,n])=>warn(r)&&v(n)==='I').length}
 })
}
const sets=[...require('./predictions.json'),require('./reserve.json')]
const models=[require('../previsit-p05/p051.cjs'),require('./p06.cjs'),require('./p061.cjs')]
const keys=require('./keys.json')
module.exports=sets.map((rows,j)=>{
 if(rows.length!==[32,24,32][j])throw Error('size')
 for(const r of rows){
 const tested=models.slice(0,j===2?3:2).map(m=>m.check('https://case.invalid',r.p))
 if(tested.map(t=>t.level).join('')!==r.l||tested.some((t,i)=>t.why!==r.why[i]||t.clearance!==false))throw Error('mismatch')
 }
 return score(rows,keys[j])
})
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
