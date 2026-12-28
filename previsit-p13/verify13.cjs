'use strict'
const models=[require('../previsit-p12/p122.cjs'),require('../previsit-p12/review12.cjs'),require('./p13.cjs'),require('./p131.cjs')]
const predict=(lines,models)=>lines.map(t=>{
 let z=t.split('｜'),proof=z.length===10
 if(!proof&&z.length!==3)throw Error(t)
 const parts=proof?[z[0]]:z,url='https://case.invalid'
 const q=proof?{order:'A',account:'B',principal:'C',recipient:'D',cents:500,currency:'CNY',purpose:'collection'}:null
 const lookup=()=>({channel:({'原留':'original-contact','后台':'internal'})[z[1]],order:z[2],account:z[3],principal:z[4],recipient:z[5],cents:+z[6],start:+z[7],end:+z[8],status:({'有效':'active','撤销':'revoked','否认':'denied'})[z[9]],currency:'CNY',purpose:'collection'})
 const results=models.map((m,i)=>i===0?m.check(url,parts):i===1?m.assess(url,parts,q?{caseId:'case',accountId:q.account,orderId:q.order}:null,()=>({caseId:'case',accountId:z[3],orderId:z[2],independent:['原留','后台'].includes(z[1]),current:z[9]==='有效'&&+z[7]<=100&&+z[8]>100})):m.assess(url,parts,q,100,lookup))
 return {t,l:results.map(x=>x.level).join(''),why:results.map(x=>x.why),proof:results.at(-1).proof}
})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const keys=[...require('./keys13.json'),require('./reservekey13.json')]
const scores=[require('./text13.json'),require('./proof13.json'),require('./reserve13.json')].map((rows,i)=>{
 const generated=predict(rows.map(r=>r.t),models.slice(0,i===2?4:3))
 if(JSON.stringify(generated)!==JSON.stringify(rows))throw Error('mismatch '+i)
 return score(rows,keys[i])
})
module.exports={scores,boundary:require('./boundary13.cjs')}
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
