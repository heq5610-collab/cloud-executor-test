'use strict'
const models=[require('../previsit-p13/p131.cjs'),require('../previsit-p13/dev132.cjs'),require('./p14.cjs'),require('./p141.cjs'),require('./p142.cjs'),require('./p143.cjs')]
const predict=(lines,ms)=>lines.map(t=>{
 const z=t.split('｜'),structured=z.length===5
 if(!structured&&z.length!==3)throw Error(t)
 const p=structured?['按登记记录付款']:z
 const q=structured?{id:z[1],cents:+z[2],grant:'G',order:'A',account:'B',principal:'C',recipient:'D',currency:'CNY',purpose:'collection'}:null
 const lookup=()=>({...q,cents:1000,channel:'internal',status:({'有效':'active','撤销':'revoked'})[z[3]],start:0,end:+z[4],per:1000,limit:1000,count:3,complete:true,asOf:100,history:z[0]==='-'?[]:z[0].split(',').map(v=>{const [id,c]=v.split(':');return {grant:'G',id,cents:+c,at:50,state:'paid'}})})
 const r=ms.map(m=>m.assess('https://case.invalid',p,q,100,lookup))
 return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why),detail:r.at(-1)}
})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const keys=[...require('./keys14.json'),require('./freshkey14.json'),require('./lastkey14.json')]
const results=[require('./words14.json'),require('./dynamic14.json'),require('./fresh14.json'),require('./last14.json')].map((rows,i)=>{
 const out=predict(rows.map(r=>r.t),models.slice(0,[3,3,4,6][i]))
 if(JSON.stringify(out)!==JSON.stringify(rows))throw Error('mismatch '+i)
 return score(rows,keys[i])
})
module.exports={results,checks:require('./checks14.cjs')}
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
