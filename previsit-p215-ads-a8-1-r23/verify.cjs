// Run from this directory with node verify.cjs
const assert=require('node:assert/strict'), hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex')
const score=(key,rows)=>rows[0].map((_,i)=>{
let a=key.map(k=>{let {w,m}=rows.find(r=>r[i].id===k.id)[i];return {...k,fn:k.w&&!w,fp:!k.w&&w,bad:m!==k.m||w!==k.w,pred:m}})
let n=f=>a.filter(f).length
return {fn:n(x=>x.fn),fp:n(x=>x.fp),stages:['first','next'].map(s=>[n(x=>x.stage===s&&x.fn),n(x=>x.stage===s&&x.fp)]),matrixYN_U:[...'YNU'].map(t=>[...'YNU'].map(z=>n(x=>x.m===t&&x.pred===z))),joint:n(x=>!x.bad),pairs:key.length/2-new Set(a.filter(x=>x.bad).map(x=>x.pair)).size,errors:a.filter(x=>x.bad).map(x=>x.id)}
})
const models=[require('../previsit-p215-ads-a8-1-r22/extra-dev2.cjs'),require('./runtime.cjs'),require('./dev.cjs')]
for(const p of ['','reserve-']){
 const read=n=>require('./'+p+n+'.json')
 let q=read('questions'),k=read('key'),c=read('commitment'),r=read('predictions')
 assert.equal(hash(q),c.questions);assert.equal(hash(k),c.answers)
 if(p)k=k.map(([id,pair,stage,w,m])=>({id,pair,stage,w,m}))
 assert.equal(new Set(k.map(x=>x.id)).size,q.length)
 let rows=q.map(x=>models.map(fn=>{let {id,w,m}=fn(x);return {id,w,m}}))
 assert.deepEqual(rows.map(y=>y.slice(0,p?3:2)),r.rows)
 console.log(p||'primary (last column development only)',score(k,rows))
}