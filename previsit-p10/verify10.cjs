'use strict'
const ms=[require('../previsit-p09/p091.cjs'),require('../previsit-p09/guard9b.cjs'),require('./p10.cjs'),require('./p101.cjs')]
const pred=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),events:r[2].ledger.at(-1)}})
const pred1=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),events:r[3].ledger.at(-1)}})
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
const metric=(rows,keys)=>{let data=[];for(let [i,tags] of Object.entries(keys)){let r=rows[i-1],a=[...r.p.at(-1).matchAll(/(\d+)元/g)].map(m=>100*Number(m[1]));if(a.length!==2||tags.length!==2)throw Error(i);tags.forEach((tag,j)=>{let x=r.events[j];data.push([x?.cents===a[j],...[0,1,2].map(k=>x?.tag[k]===tag[k])])})}return {n:data.length,correct:[0,1,2,3].map(j=>data.filter(r=>r[j]).length),all:data.filter(r=>r.every(Boolean)).length}}
const k=require('./key10.json'),h=require('./key101.json')
const result=[require('./events10.json'),require('./codes10.json'),require('./audit10.json')].map((rows,i)=>{
 const out=(i===2?pred1:pred)(rows.map(x=>x.p.join('｜')),ms.slice(0,i===2?4:3))
 if(JSON.stringify(out)!==JSON.stringify(rows))throw Error('mismatch '+i)
 const gold=i===2?h.tags:Object.fromEntries(Array.from({length:20},(_,j)=>[j+1,k.tags.slice(j*2,j*2+2)]))
 return {alerts:(i===2?score1:score)(out,i===2?h.pairs:k.pairs[i]),events:i===1?null:metric(out,gold)}
})
console.log(JSON.stringify(result))
module.exports=result
