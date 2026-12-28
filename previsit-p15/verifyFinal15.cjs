'use strict'
const ms=[require('../previsit-p14/p143.cjs'),require('./p15.cjs'),require('./p151.cjs'),require('./p152.cjs')]
const predict=(lines,ms)=>lines.map(t=>{const p=t.split('｜'),r=ms.map(m=>m.assess('https://case.invalid',p));return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),math:r.at(-1).math}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const f=require('./finalkey15.json')
const k=require('./keys15.json'),h=require('./holdkey15.json')
module.exports=[require('./money15.json'),require('./terms15.json'),require('./hold15.json'),require('./final15.json')].map((rows,i)=>{
 const test=predict(rows.map(x=>x.t),ms.slice(0,i===3?4:i===2?3:2))
 if(JSON.stringify(test)!==JSON.stringify(rows))throw Error('mismatch '+i)
 const due=i===0?Object.fromEntries(k.due.map((v,j)=>[j+1,v])):i===3?f.due:i===2?h.due:{}
 const correct=Object.entries(due).filter(([j,v])=>test[j-1].math?.due===Math.round(v*100)).length
 return {alerts:score(rows,i===3?f.pairs:i===2?h.pairs:k.pairs[i]),correct,total:Object.keys(due).length}
})
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
