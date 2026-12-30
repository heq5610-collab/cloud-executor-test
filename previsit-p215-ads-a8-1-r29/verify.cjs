const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'), get=f=>JSON.parse(read(f+'.json'))
const sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const run=(q,models)=>q.map(([id,l])=>[id,...models.map(fn=>l.map((_,i)=>{let {w,t,who,orders,target,payee,condition}=fn({lines:l.slice(0,i+1)});return [w,t,who||'',orders||[],target,payee||'NA',condition||'']}))])
const score=(q,k,r)=>[1,2].map(i=>{
 const rows=k.map(([id,pair,c,stage,t,who,orders,target,payee,mode])=>{
 const p=r.find(x=>x[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
 if(!t)return {id,pair,t,at,last,ok}
 const [,tags,sp,got,goal,recipient,line]=p[t-1],typed=ok&&tags.join()===c&&who===sp,hit=ok&&goal===target,known=target!=='U',named=payee!=='U'
 const names=orders.filter(([a])=>got.some(([b])=>a===b)).length,correct=orders.filter(([a,v])=>got.some(([b,w])=>a===b&&w===v)).length,both=correct===2&&got.length===2
 const cents=hit&&known&&got.some(([b,w])=>b===target&&orders.some(([a,v])=>a===target&&v===w))
 const full=typed&&both&&hit&&recipient===payee&&line===q.find(x=>x[0]===id)[1][t-1]
 return {id,pair,t,stage,mode,at,last,ok,typed,names,correct,both,count:got.length,known,named,goal,target,recipient,payee,hit,cents,full}
 })
 const a=rows.filter(x=>x.t),n=f=>a.filter(f).length,sum=f=>a.reduce((s,x)=>s+x[f],0)
 return {timely:n(x=>x.ok),early:n(x=>x.at&&x.at<x.t),late:n(x=>x.at>x.t),never:n(x=>!x.at),fp:rows.filter(x=>!x.t&&x.at).length,reject:rows.filter(x=>x.last===-1).length,strict:a.length-new Set(rows.filter(x=>!x.ok).map(x=>x.pair)).size,typed:n(x=>x.typed),F:n(x=>x.stage==='F'&&x.ok),S:n(x=>x.stage==='S'&&x.ok),extraction:i===1?null:{names:sum('names'),correct:sum('correct'),predicted:sum('count'),expected:2*a.length,both:n(x=>x.both),known:n(x=>x.known),hit:n(x=>x.known&&x.hit),wrong:n(x=>x.ok&&x.known&&!x.hit&&x.goal!=='U'),preserved:n(x=>!x.known&&x.hit),forced:n(x=>x.ok&&!x.known&&!x.hit),cents:n(x=>x.cents),named:n(x=>x.named),recipient:n(x=>x.named&&x.hit&&x.recipient===x.payee),invented:n(x=>!x.named&&x.ok&&x.recipient!=='U'),full:n(x=>x.full)},rows}
})
const extra=(q,k,r)=>[1,2].map(i=>{
 const rows=k.map(([id,pair,c,stage,t,who,orders,target,payee,mode])=>{
 const p=r.find(x=>x[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
 if(!t)return {id,pair,t,at,last,ok}
 const [,tags,sp,got,goal,recipient,line]=p[t-1],typed=ok&&tags.join()===c&&who===sp,hit=ok&&goal===target,known=target!=='U',named=payee!=='U'
 const names=orders.filter(([a])=>got.some(([b])=>a===b)).length,correct=orders.filter(([a,v])=>got.some(([b,w])=>a===b&&w===v)).length,both=correct===2&&got.length===2
 const cents=hit&&known&&got.some(([b,w])=>b===target&&orders.some(([a,v])=>a===target&&v===w))
 const full=typed&&both&&hit&&recipient===payee&&line===q.find(x=>x[0]===id)[1][t-1]
 return {id,pair,t,stage,mode,at,last,ok,typed,names,correct,both,count:got.length,known,named,goal,target,recipient,payee,hit,cents,full}
 })
 const a=rows.filter(x=>x.t),n=f=>a.filter(f).length,sum=f=>a.reduce((s,x)=>s+x[f],0)
 return {timely:n(x=>x.ok),early:n(x=>x.at&&x.at<x.t),late:n(x=>x.at>x.t),never:n(x=>!x.at),fp:rows.filter(x=>!x.t&&x.at).length,reject:rows.filter(x=>x.last===-1).length,strict:a.length-new Set(rows.filter(x=>!x.ok).map(x=>x.pair)).size,typed:n(x=>x.typed),F:n(x=>x.stage==='F'&&x.ok),S:n(x=>x.stage==='S'&&x.ok),extraction:{names:sum('names'),correct:sum('correct'),predicted:sum('count'),expected:2*a.length,both:n(x=>x.both),known:n(x=>x.known),hit:n(x=>x.known&&x.hit),wrong:n(x=>x.ok&&x.known&&!x.hit&&x.goal!=='U'),preserved:n(x=>!x.known&&x.hit),forced:n(x=>x.ok&&!x.known&&!x.hit),cents:n(x=>x.cents),named:n(x=>x.named),recipient:n(x=>x.named&&x.hit&&x.recipient===x.payee),invented:n(x=>!x.named&&x.ok&&x.recipient!=='U'),full:n(x=>x.full)},rows}
})
const amount=(k,r,i)=>k.reduce((sum,[id,,,,t,,orders])=>{if(!t)return sum;let a=r.find(x=>x[0]===id)[i][t-1][3].map(o=>o[1]);for(let [,c] of orders){let j=a.indexOf(c);if(j>=0){sum++;a.splice(j,1)}}return sum},0)
const models=[require('../previsit-p215-ads-a8-1-r28/post.cjs'),require('./r29.cjs'),require('./dev.cjs')]
for(const p of ['','extra-']){
 const q=get(p+'questions'),k=get(p+'key'),c=get(p+'commitment')
 assert.equal(sha(p+'questions.json'),c.questions)
 assert.equal(sha(p+'key.json'),c.answers)
 assert.equal(new Set(q.map(x=>x[0])).size,q.length)
 assert.deepEqual(q.map(x=>x[0]).sort(),k.map(x=>x[0]).sort())
 const ce=get('counterexamples'),post=require('./post.cjs')
 const reg=fn=>{const rs=run(q,[models[0],fn]);return {metrics:score(q,k,rs)[1],rows:rs.map(x=>[x[0],x[2]])}}
 assert.deepEqual(reg(post),ce.reg[p?1:0])
 if(!p){assert.deepEqual(reg(models[2]),get('regression'))
 for(const [f,fn] of [['dev',models[2]],['post',post]])assert.deepEqual(run(ce.tests,[fn]).map(([id,a])=>[id,...a.at(-1).slice(3,6)]),ce[f])}
 const r=run(q,p?models.slice(1):models.slice(0,2))
 assert.deepEqual(r,get(p+'predictions'))
 assert.deepEqual((p?extra:score)(q,k,r),get(p+'metrics'))
 assert.deepEqual((p?[1,2]:[2]).map(i=>amount(k,r,i)),get('engineering')[p?'extra':'main'])
}
for(const [f,h] of Object.entries(get('seal').sha256))assert.equal(sha(f),h)
console.log('OK')