'use strict'
const models=[require('../previsit-p07/p072.cjs'),require('../previsit-p07/guard7.cjs'),require('./p08.cjs'),require('./p081.cjs')]
const predict=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),detail:r[2]}})
const predict1=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),detail:r[3]}})
const score=(rows,pairs)=>{
 if(new Set(pairs.flat()).size!==rows.length||pairs.length*2!==rows.length||pairs.flat().some(i=>i<1||i>rows.length))throw Error('key')
 return [0,1,2].map(j=>{
 let v=i=>rows[i-1].l[j],w=i=>'SV'.includes(v(i))
 return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:rows.filter(r=>r.l[j]==='U').length,whole:pairs.filter(([r,n])=>w(r)&&v(n)==='I').length}
 })}
const score1=(rows,pairs)=>{
 if(new Set(pairs.flat()).size!==rows.length||pairs.length*2!==rows.length||pairs.flat().some(i=>i<1||i>rows.length))throw Error('key')
 return [0,1,2,3].map(j=>{
 let v=i=>rows[i-1].l[j],w=i=>'SV'.includes(v(i))
 return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:rows.filter(r=>r.l[j]==='U').length,whole:pairs.filter(([r,n])=>w(r)&&v(n)==='I').length}
 })}
const keys=require('./keys.json')
const scores=[require('./A.json'),require('./B.json'),require('./C.json')].map((rows,i)=>{
 const out=(i===2?predict1:predict)(rows.map(r=>r.p.join('｜')),models.slice(0,i===2?4:3))
 if(JSON.stringify(out)!==JSON.stringify(rows))throw Error('prediction '+i)
 return (i===2?score1:score)(out,keys[i])
})
console.log(JSON.stringify(scores))
module.exports=scores
