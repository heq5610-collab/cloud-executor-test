'use strict'
const ms=[require('../previsit-p08/p08.cjs'),require('../previsit-p08/p081.cjs'),require('./p09.cjs'),require('./p091.cjs')]
const keys=require('./keys9.json')
const predict=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),flow:r[2].ledger.at(-1).map(x=>[x.dir,x.amounts.map(m=>m.cents)])}})
const predict1=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),flow:r[3].ledger.at(-1).map(x=>[x.dir,x.amounts.map(m=>m.cents)])}})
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
const results=[require('./roles9.json'),require('./refund9.json'),require('./confirm9.json')].map((rows,i)=>{
 const a=(i===2?predict1:predict)(rows.map(x=>x.p.join('｜')),ms.slice(0,i===2?4:3))
 if(JSON.stringify(a)!==JSON.stringify(rows))throw Error('mismatch '+i)
 return (i===2?score1:score)(a,keys[i])
})
console.log(JSON.stringify(results))
module.exports=results
