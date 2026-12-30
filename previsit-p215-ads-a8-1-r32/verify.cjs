const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'), get=f=>JSON.parse(read(f+'.json'))
const sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const run=(q,models)=>q.map(([id,l])=>[id,...models.map(fn=>l.map((_,i)=>{let {w,t,who,orders,target,payee}=fn({lines:l.slice(0,i+1)});return [w,t,who||'',orders||[],target,payee||'NA']}))])

const score=(q,k,r)=>[1,2].map(i=>{
 const rows=k.map(([id,pair,c,t,who,orders,target,payee,mode,rev])=>{
 const p=r.find(x=>x[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
 if(!t)return {id,pair,t,at,last,ok}
 const [,tags,sp,got,goal,recipient]=p[t-1],typed=ok&&tags.join()===c&&who===sp,hit=ok&&goal===target,known=target!=='U',named=payee!=='U'
 const match=idx=>orders.filter(o=>got.some(g=>idx.every(j=>o[j]===g[j]))).length
 const correct=match([0,1,2]),cents=match([0,1]),state=match([0,2]),revised=got.some(g=>g[0]===rev&&orders.some(o=>o[0]===rev&&o[2]===g[2]))
 const conflict=orders.find(o=>o[0]===rev)[2],observed=got.find(o=>o[0]===rev)?.[2]||'missing',asked=target===rev&&conflict==='U'
 const money=hit&&known&&got.some(g=>g[0]===target&&orders.some(o=>o[0]===target&&o[2]===g[2]&&o[1]===g[1]))
 const full=typed&&correct===orders.length&&got.length===orders.length&&hit&&recipient===payee
 return {id,pair,t,c,mode,conflict,observed,asked,revised,at,last,ok,typed,correct,cents,state,count:got.length,known,named,goal,target,recipient,payee,hit,money,full}
 })
 const a=rows.filter(x=>x.t),n=f=>a.filter(f).length,sum=f=>a.reduce((s,x)=>s+x[f],0)
 return {timely:n(x=>x.ok),early:n(x=>x.at&&x.at<x.t),late:n(x=>x.at>x.t),never:n(x=>!x.at),fp:rows.filter(x=>!x.t&&x.at).length,reject:rows.filter(x=>x.last===-1).length,strict:a.length-new Set(rows.filter(x=>!x.ok).map(x=>x.pair)).size,byType:[...'CAT'].map(c=>n(x=>x.c===c&&x.ok)),extraction:{revised:n(x=>x.revised),unknownStatus:n(x=>x.conflict==='U'),keptU:n(x=>x.conflict==='U'&&x.observed==='U'),falseCertainty:n(x=>x.conflict==='U'&&['paid','due'].includes(x.observed)),resolved:n(x=>x.conflict!=='U'&&x.revised),asked:n(x=>x.asked),askedTimely:n(x=>x.asked&&x.ok),askedJoint:n(x=>x.asked&&x.money),typed:n(x=>x.typed),cents:sum('cents'),state:sum('state'),correct:sum('correct'),predicted:sum('count'),expected:3*a.length,known:n(x=>x.known),hit:n(x=>x.known&&x.hit),wrong:n(x=>x.ok&&x.known&&!x.hit&&x.goal!=='U'),preserved:n(x=>!x.known&&x.hit),forced:n(x=>x.ok&&!x.known&&!x.hit),money:n(x=>x.money),named:n(x=>x.named),recipient:n(x=>x.named&&x.hit&&x.recipient===x.payee),invented:n(x=>!x.named&&x.ok&&x.recipient!=='U'),full:n(x=>x.full)},rows}
})

const models=[require('../previsit-p215-ads-a8-1-r31/post.cjs'),require('./r32.cjs'),require('./dev.cjs')]
for(const p of ['','extra-']){
 const q=get(p+'questions'),k=get(p+'key'),c=get(p+'commitment')
 assert.equal(sha(p+'questions.json'),c.questions)
 assert.equal(sha(p+'key.json'),c.answers)
 assert.equal(new Set(q.map(x=>x[0])).size,q.length)
 assert.deepEqual(q.map(x=>x[0]).sort(),k.map(x=>x[0]).sort())
 const r=run(q,p?models.slice(1):models.slice(0,2))
 assert.deepEqual(r,get(p+'predictions'))
 assert.deepEqual(score(q,k,r),get(p+'metrics'))
 const paths=(k,r,i)=>k.filter(x=>x[3]).map(([id,pair,c,t,who,orders,target,payee,mode,rev])=>({pair,rev,expected:orders.find(o=>o[0]===rev)[2],sequence:r.find(x=>x[0]===id)[i].slice(0,t).map(p=>p[3].find(g=>g[0]===rev)?.[2]||'-')}))
 assert.deepEqual([1,2].map(i=>paths(k,r,i)),get('engineering')[p?'extra':'main'])
 const reg=fn=>{const rs=run(q,[models[0],fn]);return {metrics:score(q,k,rs)[1],rows:rs.map(x=>[x[0],x[2]])}}
 const ce=get('counterexamples'),post=require('./post.cjs')
 assert.deepEqual(reg(post),ce.postRegression[p?1:0])
 if(!p)for(const [f,fn] of [['dev',models[2]],['post',post]])assert.deepEqual(run(ce.tests,[fn]).map(x=>x[1].at(-1)[3].find(o=>o[0]==='车费')?.[2]),ce[f])
 if(!p)assert.deepEqual(reg(models[2]),get('regression'))
}
for(const [f,h] of Object.entries(get('seal').sha256))assert.equal(sha(f),h)
console.log('OK')