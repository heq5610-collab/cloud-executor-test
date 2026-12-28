const predict=(lines,ms)=>lines.map(t=>{const p=t.split('｜'),r=ms.map(m=>m.assess('https://case.invalid',p));return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why)}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const rows=require('./final17.json')
const ms=[require('../previsit-p16/dev163.cjs'),require('./p171.cjs'),require('./dev172.cjs')]
if(JSON.stringify(rows)!==JSON.stringify(predict(rows.map(x=>x.t),ms)))throw Error('replay')
const pairs=require('./finalkey17.json')
if(!pairs.every(([a,b])=>rows[a-1].t.split('｜').slice(0,2).join()===rows[b-1].t.split('｜').slice(0,2).join()))throw Error('pairs')
module.exports=score(rows,pairs)
