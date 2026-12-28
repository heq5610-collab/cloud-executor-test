'use strict'
const ms=[require('../previsit-p11/p112.cjs'),require('../previsit-p11/dev113.cjs'),require('./p12.cjs'),require('./p121.cjs'),require('./p122.cjs')]
const predict=(lines,models)=>lines.map(line=>{const p=line.split('｜'),rs=models.map(m=>m.check('https://case.invalid',p));return {p,l:rs.map(x=>x.level).join(''),why:rs.map(x=>x.why),change:rs.at(-1).switched}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const k=require('./keys12.json'),h=require('./holdkey12.json')
module.exports=[require('./identity12.json'),require('./secret12.json'),require('./hold12.json'),require('./reserve12.json')].map((rows,i)=>{
 const test=predict(rows.map(x=>x.p.join('｜')),ms.slice(0,i===3?5:i===2?4:3))
 if(JSON.stringify(test)!==JSON.stringify(rows))throw Error('mismatch '+i)
 const z=require('./reservekey12.json'),truth=i===3?z.changes:i===2?h.changes:k.changes,seen=rows.flatMap((r,j)=>r.change?[j+1]:[])
 return {alerts:score(rows,i===3?z.pairs:i===2?h.pairs:k.pairs[i]),change:i===1?null:{seen,miss:truth.filter(n=>!seen.includes(n)),fp:seen.filter(n=>!truth.includes(n))}}
})
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
