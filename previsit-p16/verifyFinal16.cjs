'use strict'
const ms=[require('../previsit-p15/p152.cjs'),require('../previsit-p15/dev153.cjs'),require('./p16.cjs'),require('./p161.cjs'),require('./p162.cjs')]
const predict=(lines,ms)=>lines.map(t=>{const p=t.split('｜'),r=ms.map(m=>m.assess('https://case.invalid',p));return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),due:r.map(x=>x.math?.due??null)}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const k=require('./keys16.json'),h=require('./freshkey16.json')
const data=[require('./early16.json'),require('./late16.json'),require('./math16.json'),require('./fresh16.json'),require('./final16.json')]
const results=data.map((rows,i)=>{
 const test=predict(rows.map(r=>r.t),ms.slice(0,[3,3,2,4,5][i]))
 if(JSON.stringify(test)!==JSON.stringify(rows))throw Error(i)
 return score(rows,i===4?require('./finalkey16.json'):i===3?h.pairs:k.pairs[i])
})
const split=[true,false].map(early=>{
 const p=h.pairs.filter(([r])=>h.first.includes(r)===early)
 return score(p.flat().map(i=>data[3][i-1]),p.map((_,i)=>[2*i+1,2*i+2]))
})
module.exports={results,split,math:[0,1].map(j=>data[2].filter((r,i)=>r.due[j]===100*k.due[i]).length)}
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
