function score(q,p,k){
const U='UNKNOWN', fields='at coop payer target amount state withdraw order refund'.split(' ');
if(q.length!==p.length||q.length!==k.length||!q.length)throw Error('length');
const pairs=new Map(), rows=k.map((a,i)=>{
const b=p[i],x=q[i];
if(!Array.isArray(x)||!x.every(t=>typeof t==='string')||!['first','repeat','normal'].includes(a.kind)||!a.pair&&a.pair!==0||(a.kind==='normal')!==(a.at===0)||![a,b].every(r=>Number.isInteger(r.at)&&r.at>=0&&r.at<=x.length&&fields.every(f=>f in r)))throw Error('schema '+i);
const errors=fields.filter(f=>a[f]!==b[f]), timing=!a.at?(b.at?'fp':'quiet'):!b.at?'miss':a.at===b.at?'timely':a.at>b.at?'early':'late';
const row={i,pair:a.pair,kind:a.kind,timing,errors};if(!pairs.has(a.pair))pairs.set(a.pair,[]);pairs.get(a.pair).push(row);return row
});
const groups=[...pairs.values()];if(groups.some(g=>g.length!==2||g.filter(r=>r.kind==='normal').length!==1))throw Error('pair');
const count=(arr,f)=>[arr.filter(f).length,arr.length], pos=rows.filter(r=>r.kind!=='normal'), normal=rows.filter(r=>r.kind==='normal'), timely=r=>r.timing==='timely', ok=r=>!r.errors.length;
const metrics={first:count(pos.filter(r=>r.kind==='first'),timely),repeat:count(pos.filter(r=>r.kind==='repeat'),timely),fp:count(normal,r=>r.timing==='fp'),full:count(rows,ok),fullRisk:count(pos,ok),strict:count(groups,g=>g.every(ok)),orderReject:count(rows,r=>p[r.i].order===U),orderRejectKnown:count(rows.filter(r=>k[r.i].order!==U),r=>p[r.i].order===U)};
for(const t of ['timely','early','late','miss'])metrics[t]=count(pos,r=>r.timing===t);
for(const f of fields.slice(1)){const match=r=>!r.errors.includes(f);metrics[f]=count(rows,match);metrics[f+'Known']=count(rows.filter(r=>k[r.i][f]!==U),match);if(['coop','withdraw','refund'].includes(f))metrics[f+'Positive']=count(rows.filter(r=>k[r.i][f]===true),match)}
return {metrics,rows}
}
if(typeof module!=='undefined')module.exports=score