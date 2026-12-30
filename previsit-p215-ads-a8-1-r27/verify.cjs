const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'), get=f=>JSON.parse(read(f+'.json'))
const sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const run=(q,models)=>q.map(([id,lines])=>[id,...models.map(fn=>lines.map((_,i)=>{let {w,t,who}=fn({lines:lines.slice(0,i+1)});return [w,t,who||'']}))])
const score=(q,key,rows)=>[1,2,3].map(i=>{
let a=key.map(([id,pair,c,stage,t,who])=>{
let p=rows.find(r=>r[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
return {id,pair,c,stage,t,at,last,ok,typed:!!t&&ok&&p[t-1][1].join()===c&&p[t-1][2]===who}
})
function tab(b){let n=f=>b.filter(f).length
return {pos:n(x=>x.t),neg:n(x=>!x.t),early:n(x=>x.t&&x.at&&x.at<x.t),timely:n(x=>x.t&&x.at===x.t),late:n(x=>x.t&&x.at>x.t),never:n(x=>x.t&&!x.at),anyFP:n(x=>!x.t&&x.at),endFN:n(x=>x.t&&x.last!==1),endFP:n(x=>!x.t&&x.last===1),reject:n(x=>x.last===-1),typed:n(x=>x.typed),pairs:b.length/2-new Set(b.filter(x=>!x.ok).map(x=>x.pair)).size}}
return {all:tab(a),groups:Object.fromEntries([...'PHDLFS'].map(g=>[g,tab(a.filter(x=>x.c===g||x.stage===g))])),errors:a.filter(x=>!x.ok)}
})

const models=[require('../previsit-p215-ads-a8-1-r26/r26.cjs'),require('../previsit-p215-ads-a8-1-r26/post2.cjs'),require('./r27.cjs'),require('./dev.cjs')]
for(const p of ['','extra-']){
 const q=get(p+'questions'),k=get(p+'key'),c=get(p+'commitment')
 assert.equal(sha(p+'questions.json'),c.questions)
 assert.equal(sha(p+'key.json'),c.answers)
 assert.equal(new Set(q.map(x=>x[0])).size,q.length)
 assert.deepEqual(q.map(x=>x[0]).sort(),k.map(x=>x[0]).sort())
 const r=run(q,p?models.slice(1):models.slice(0,3))
 assert.deepEqual(r,get(p+'predictions'))
 assert.deepEqual(score(q,k,r),get(p+'metrics'))
 const pr=run(q,[models[1],models[2],require('./post.cjs')])
 assert.deepEqual({metrics:score(q,k,pr)[2],rows:pr.map(x=>[x[0],x[3]])},get('counterexamples').postRegression[p?1:0])
 if(!p){
 const rr=run(q,models.slice(1))
 assert.deepEqual({rows:rr.map(x=>[x[0],x[3]]),metrics:score(q,k,rr)[2]},get('regression'))
 }
}
for(const [f,h] of Object.entries(get('seal').sha256))assert.equal(sha(f),h)
console.log('OK')