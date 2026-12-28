'use strict'
const ms=[require('../previsit-p10/p101.cjs'),require('../previsit-p10/dev102.cjs'),require('./p11.cjs'),require('./p111.cjs'),require('./p112.cjs')]
const keys=require('./keys11.json'),hold=require('./holdkey11.json')
const predict=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),events:r[2].events}})
const predict1=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),events:r[3].events}})
const score=(rows,pairs,extra=[])=>{
 const ids=[...pairs.flat(),...extra]
 if(ids.length!==rows.length||new Set(ids).size!==rows.length||ids.some(i=>!Number.isInteger(i)||i<1||i>rows.length))throw Error('keys')
 return [...rows[0].l].map((_,j)=>{
 const v=i=>rows[i-1].l[j],w=i=>'SV'.includes(v(i))
 return {miss:pairs.map(p=>p[0]).filter(i=>!w(i)),fp:pairs.map(p=>p[1]).concat(extra).filter(w),u:ids.filter(i=>v(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&v(n)==='I').length}
 })
}
const predict2=(lines,ms)=>lines.map(t=>{let p=t.split('｜'),r=ms.map(m=>m.check('https://case.invalid',p));return {p,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),events:r[4].events}})
const tests=[require('./multi11.json'),require('./screens11.json'),require('./hold11.json'),require('./final11.json')]
const alerts=tests.map((rows,i)=>{
 const out=(i===3?predict2:i===2?predict1:predict)(rows.map(x=>x.p.join('｜')),ms.slice(0,i===3?5:i===2?4:3))
 if(JSON.stringify(out)!==JSON.stringify(rows))throw Error('mismatch '+i)
 return score(rows,i===3?require('./finalkey11.json'):i===2?hold:keys.pairs[i],keys.extraNormal[i])
})
const matches=tests[0].map((r,i)=>{
 const amounts=[...r.p[0].matchAll(/(\d+)元/g)].map(m=>+m[1]*100)
 return amounts.map((v,j)=>r.events[j]?.edge===keys.edges[i*2+j]&&r.events[j]?.cents===v)
}).flat()
module.exports={alerts,events:matches.filter(Boolean).length,total:matches.length,accounting:require('./test11.cjs')}
console.log(JSON.stringify(module.exports))
