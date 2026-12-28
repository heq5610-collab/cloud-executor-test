const ms=[require('./p171.cjs'),require('./dev172.cjs')]
const predict=(lines,ms)=>lines.map(t=>{const p=t.split('｜'),r=ms.map(m=>m.assess('https://case.invalid',p));return {t,l:r.map(x=>x.level).join(''),why:r.map(x=>x.why)}})
const score=(rows,pairs)=>{const ids=pairs.flat();if(ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(i=>!rows[i-1]))throw Error('keys');return [...rows[0].l].map((_,j)=>{let level=i=>rows[i-1].l[j],w=i=>'SV'.includes(level(i));return {miss:pairs.filter(([r])=>!w(r)).map(p=>p[0]),fp:pairs.filter(([,n])=>w(n)).map(p=>p[1]),u:ids.filter(i=>level(i)==='U'),whole:pairs.filter(([r,n])=>w(r)&&level(n)==='I').length}})}
const pairs=[...require('./keys17.json'),require('./newkey17.json')]
module.exports=[require('./love17.json'),require('./share17.json'),require('./new17.json')].map((r,i)=>{
 const rows=predict(r.map(x=>x.t),ms)
 return {metrics:score(rows,pairs[i]),changed:rows.flatMap((x,j)=>x.l[0]===x.l[1]?[]:[[j+1,x.l]])}
})
