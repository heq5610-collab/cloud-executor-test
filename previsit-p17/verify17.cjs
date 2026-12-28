'use strict'
const ms=[require('../previsit-p16/p162.cjs'),require('../previsit-p16/dev163.cjs'),require('./p17.cjs'),require('./p171.cjs')]
const predict=(lines,ms)=>lines.map(t=>{const p=t.split('｜'),r=ms.map(m=>m.assess('https://case.invalid',p));return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why)}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const keys=[...require('./keys17.json'),require('./newkey17.json')]
module.exports=[require('./love17.json'),require('./share17.json'),require('./new17.json')].map((rows,i)=>{
 const models=ms.slice(0,i===2?4:3)
 const test=predict(rows.map(r=>r.t),models)
 if(JSON.stringify(test)!==JSON.stringify(rows))throw Error('prediction '+i)
 const pairs=keys[i]
 const same=pairs.filter(([a,b])=>rows[a-1].t.split('｜').slice(0,2).join()===rows[b-1].t.split('｜').slice(0,2).join()).length
 const variants=['none','low','high','cut','noCut'].map(mode=>{
 const reduced=predict(rows.map(r=>{const p=r.t.split('｜');p[1]=({none:'',low:'礼物1元',high:'礼物999元',cut:'礼物20元对方分成50%',noCut:'礼物20元'})[mode];return p.join('｜')}),models)
 return {mode,metrics:score(reduced,pairs).at(-1),levels:reduced.map(r=>r.l.at(-1)).join('')}
 })
 return {same,metrics:score(test,pairs),variants}
})
if(typeof process!=='undefined'&&require.main===module)console.log(JSON.stringify(module.exports))
