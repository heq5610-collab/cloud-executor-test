'use strict'
const models=[require('../previsit-p06/p061.cjs'),require('./p07.cjs'),require('./p071.cjs'),require('./p072.cjs')]
const predict=(lines,models)=>lines.map(t=>{let p=t.split('｜'),rs=models.map(m=>m.check('https://case.invalid',p));return {p,l:rs.map(r=>r.level).join(''),why:rs.map(r=>r.why)}})
const score=(function score(rows,pairs){
 if(rows.length!==pairs.length*2||new Set(pairs.flat()).size!==rows.length||pairs.flat().some(x=>x<1||x>rows.length))throw Error('pairs')
 return [...rows[0].l].map((_,j)=>{
 const v=i=>rows[i-1].l[j],warn=i=>['V','S'].includes(v(i))
 const misses=pairs.filter(([r])=>!warn(r)).map(p=>p[0]),fp=pairs.filter(([,n])=>warn(n)).map(p=>p[1])
 const u=rows.filter(x=>x.l[j]==='U').length
 return {misses,fp,u,covered:rows.length-u,normalU:pairs.filter(([,n])=>v(n)==='U').length,whole:pairs.filter(([r,n])=>warn(r)&&v(n)==='I').length}
 })
})
const keys=require('./labels7.json')
for(const [i,rows] of [require('./blind7.json'),require('./reserve7.json'),require('./final7.json')].entries()){
 const actual=predict(rows.map(r=>r.p.join('｜')),models.slice(0,i+2))
 if(JSON.stringify(actual)!==JSON.stringify(rows))throw Error('mismatch '+i)
 console.log(i,score(actual,keys[i]))
}
