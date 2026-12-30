const assert=require('node:assert/strict'),crypto=require('node:crypto')
const q=require('./questions.json'),k=require('./key.json'),pred=require('./predictions.json'),c=require('./commitment.json')
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex')
assert.equal(hash(q),c.questions)
assert.equal(hash(k),c.answers)
assert.equal(new Set(k.map(x=>x[0])).size,32)
const dev=require('../previsit-p215-ads-a8-1-r23/dev.cjs'), post=require('../previsit-p215-ads-a8-1-r23/post.cjs'),now=require('./r24.cjs')
const replay=now=>q.map(([id,lines])=>[id,...[dev,post,now].map(fn=>lines.map((_,i)=>{let {w,t}=fn({lines:lines.slice(0,i+1)});return t?[w,t]:[w]}))])
const score=(key,rows)=>[1,2,3].map(i=>{
const a=key.map(([id,pair,c,stage,order,y])=>{
const path=rows.find(r=>r[0]===id)[i], [w,t]=path.at(-1)
return {id,pair,c,stage,order,y,w,t,earlier:path.slice(0,-1).some(([v])=>v===1),err:w!==y}
})
function counts(b){
 const n=f=>b.filter(f).length
 return {pos:n(x=>x.y),negative:n(x=>!x.y),fn:n(x=>x.y&&x.w!==1),fp:n(x=>!x.y&&x.w===1),abstain:n(x=>x.w===-1),negativeEver:n(x=>!x.y&&(x.earlier||x.w===1)),positiveBeforeLast:n(x=>x.y&&x.earlier),typed:i===3?n(x=>x.y&&x.t.includes(x.c)):null,pairs:b.length/2-new Set(b.filter(x=>x.err).map(x=>x.pair)).size}
}
return {all:counts(a),first:counts(a.filter(x=>x.stage==='F')),next:counts(a.filter(x=>x.stage==='S')),unknownOrder:counts(a.filter(x=>!x.order)),classes:Object.fromEntries([...'PHDL'].map(c=>[c,counts(a.filter(x=>x.c===c))])),errors:a.filter(x=>x.err).map(x=>x.id)}
})
assert.deepEqual(replay(now),pred)
assert.deepEqual(score(k,pred),require('./metrics.json'))
console.log(score(k,pred))
console.log('development only',score(k,replay(require('./dev.cjs')))[2])
const dev24=require('./dev.cjs'), reserve=require('./reserve-questions.json'),answers=require('./reserve-key.json'),promise=require('./reserve-commitment.json')
assert.equal(hash(reserve),promise.questions);assert.equal(hash(answers),promise.answers)
const rows=reserve.map(([id,lines])=>[id,...[dev,post,now,dev24].map(fn=>lines.map((_,i)=>{let {w,t}=fn({lines:lines.slice(0,i+1)});return t?[w,t]:[w]}))])
assert.deepEqual(rows,require('./reserve-predictions.json'))
const result=score(answers,rows).concat(score(answers,rows.map(x=>[x[0],x[1],x[2],x[4]]))[2])
assert.deepEqual(result,require('./reserve-metrics.json'))
console.log('holdout',result)