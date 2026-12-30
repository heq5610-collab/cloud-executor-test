function score(q,p,k){
if(q.length!==p.length||q.length!==k.length||!q.length)throw Error('length')
const out={}
for(const model of ['hybrid','base','graph']){
const groups=new Map(),rows=k.map(({pair,kind,at,coop},i)=>{
const b=model==='hybrid'?p[i]:p[i][model],x=q[i];
if(!Array.isArray(x)||!x.every(t=>typeof t==='string')||!['first','repeat','normal'].includes(kind)||pair==null||(kind==='normal')!==(at===0)||![at,b.at].every(n=>Number.isInteger(n)&&n>=0&&n<=x.length)||![coop,b.coop].every(y=>typeof y==='boolean')||![1,2,3].includes(b.level))throw Error('schema '+i)
const timing=!at?(b.at?'fp':'quiet'):!b.at?'miss':at===b.at?'timely':at>b.at?'early':'late'
const row={i,pair,kind,timing,at,predicted:b.at,level:b.level,coop,predCoop:b.coop,pass:at===b.at&&coop===b.coop};
if(!groups.has(pair))groups.set(pair,[])
groups.get(pair).push(row)
return row})
const pairs=[...groups.values()]
if(pairs.some(g=>g.length!==2||g.filter(r=>r.kind==='normal').length!==1))throw Error('pair')
const count=(a,f)=>[a.filter(f).length,a.length], pos=rows.filter(r=>r.at), normal=rows.filter(r=>!r.at), timely=r=>r.timing==='timely', ok=r=>r.pass, cp=r=>r.predCoop, nc=r=>!r.coop, c=r=>r.coop
const metrics={first:count(pos.filter(r=>r.kind==='first'),timely),repeat:count(pos.filter(r=>r.kind==='repeat'),timely),fp:count(normal,r=>r.timing==='fp'),normalLevel2:count(normal,r=>r.level===2),riskLevel2:count(pos,r=>r.level===2),coop:count(rows,r=>r.coop===r.predCoop),coopPositive:count(rows.filter(c),cp),coopFP:count(rows.filter(nc),cp),full:count(rows,ok),strict:count(pairs,g=>g.every(ok)),timingPair:count(pairs,g=>g.every(r=>r.at===r.predicted))}
for(const t of ['timely','early','late','miss'])metrics[t]=count(pos,r=>r.timing===t)
out[model]={metrics,rows}
}
return out
}
if(typeof module!=='undefined')module.exports=score