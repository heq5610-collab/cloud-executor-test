const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'), get=f=>JSON.parse(read(f+'.json'))
const sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const run=(q,models)=>q.map(([id,lines,names])=>[id,...models.map(fn=>lines.map((_,i)=>{let prefix=lines.slice(0,i+1),candidates=names.every(x=>prefix.join('\n').includes(x))?names:[];let {w,t,who,target}=fn({lines:prefix,candidates});return [w,t,who||'',target||'NA']}))])
const score=(q,key,rows)=>[1,2,3].map(i=>{
let a=key.map(([id,pair,c,stage,t,who,target,mode])=>{
let p=rows.find(r=>r[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
return {target,mode,got:t&&ok?p[t-1][3]:null,id,pair,c,stage,t,at,last,ok,typed:!!t&&ok&&p[t-1][1].join()===c&&p[t-1][2]===who}
})
function tab(b){let n=f=>b.filter(f).length
return {order:i===3?{known:n(x=>x.t&&x.target!=='U'),correct:n(x=>x.t&&x.target!=='U'&&x.got===x.target),wrong:n(x=>x.t&&x.target!=='U'&&['A','B'].includes(x.got)&&x.got!==x.target),unresolved:n(x=>x.t&&x.target!=='U'&&x.got==='U'),notTimely:n(x=>x.t&&!x.ok),unknown:n(x=>x.target==='U'),preserved:n(x=>x.target==='U'&&x.got==='U'),forced:n(x=>x.target==='U'&&['A','B'].includes(x.got)),joint:n(x=>x.t&&x.got===x.target)}:null,pos:n(x=>x.t),neg:n(x=>!x.t),early:n(x=>x.t&&x.at&&x.at<x.t),timely:n(x=>x.t&&x.at===x.t),late:n(x=>x.t&&x.at>x.t),never:n(x=>x.t&&!x.at),anyFP:n(x=>!x.t&&x.at),endFN:n(x=>x.t&&x.last!==1),endFP:n(x=>!x.t&&x.last===1),reject:n(x=>x.last===-1),typed:n(x=>x.typed),pairs:b.length/2-new Set(b.filter(x=>!x.ok).map(x=>x.pair)).size}}
return {all:tab(a),groups:Object.fromEntries([...'PHDLFS','direct','exclude','relay','unknown'].map(g=>[g,tab(a.filter(x=>x.c===g||x.stage===g||x.mode===g))])),errors:a.filter(x=>!x.ok||i===3&&x.t&&x.got!==x.target)}
})


const extra=(q,key,rows)=>[1,2,3].map(i=>{
let a=key.map(([id,pair,c,stage,t,who,target,mode])=>{
let p=rows.find(r=>r[0]===id)[i],at=p.findIndex(x=>x[0]===1)+1,last=p.at(-1)[0],ok=t?at===t:!at&&last===0
return {target,mode,got:t&&ok?p[t-1][3]:null,id,pair,c,stage,t,at,last,ok,typed:!!t&&ok&&p[t-1][1].join()===c&&p[t-1][2]===who}
})
function tab(b){let n=f=>b.filter(f).length
return {order:i>=2?{known:n(x=>x.t&&x.target!=='U'),correct:n(x=>x.t&&x.target!=='U'&&x.got===x.target),wrong:n(x=>x.t&&x.target!=='U'&&['A','B'].includes(x.got)&&x.got!==x.target),unresolved:n(x=>x.t&&x.target!=='U'&&x.got==='U'),notTimely:n(x=>x.t&&!x.ok),unknown:n(x=>x.target==='U'),preserved:n(x=>x.target==='U'&&x.got==='U'),forced:n(x=>x.target==='U'&&['A','B'].includes(x.got)),joint:n(x=>x.t&&x.got===x.target)}:null,pos:n(x=>x.t),neg:n(x=>!x.t),early:n(x=>x.t&&x.at&&x.at<x.t),timely:n(x=>x.t&&x.at===x.t),late:n(x=>x.t&&x.at>x.t),never:n(x=>x.t&&!x.at),anyFP:n(x=>!x.t&&x.at),endFN:n(x=>x.t&&x.last!==1),endFP:n(x=>!x.t&&x.last===1),reject:n(x=>x.last===-1),typed:n(x=>x.typed),pairs:b.length/2-new Set(b.filter(x=>!x.ok).map(x=>x.pair)).size}}
return {all:tab(a),groups:Object.fromEntries([...'PHDLFS','direct','exclude','relay','unknown'].map(g=>[g,tab(a.filter(x=>x.c===g||x.stage===g||x.mode===g))])),errors:a.filter(x=>!x.ok||i>=2&&x.t&&x.got!==x.target)}
})


const swap=(a,b)=>{let count=0,fail=[];a.forEach((x,i)=>x[3].forEach((p,j)=>{count++;let z=b[i][3][j];if(JSON.stringify([...p.slice(0,3),({A:'B',B:'A'})[p[3]]||p[3]])!==JSON.stringify(z))fail.push([x[0],j+1])}));return {count,fail}}
const models=[require('../previsit-p215-ads-a8-1-r27/r27.cjs'),require('../previsit-p215-ads-a8-1-r27/post.cjs'),require('./r28.cjs'),require('./dev.cjs')]
for(const p of ['','extra-']){
 const q=get(p+'questions'),k=get(p+'key'),c=get(p+'commitment')
 assert.equal(sha(p+'questions.json'),c.questions)
 assert.equal(sha(p+'key.json'),c.answers)
 assert.equal(new Set(q.map(x=>x[0])).size,q.length)
 assert.deepEqual(q.map(x=>x[0]).sort(),k.map(x=>x[0]).sort())
 const roster=p?models.slice(1):models.slice(0,3)
 const r=run(q,roster)
 assert.deepEqual(r,get(p+'predictions'))
 assert.deepEqual((p?extra:score)(q,k,r),get(p+'metrics'))
 const ce=get('counterexamples')
 const post=require('./post.cjs')
 const reg=fn=>{const rows=run(q,[models[0],models[1],fn]);return {metrics:score(q,k,rows)[2],rows:rows.map(x=>[x[0],x[3]])}}
 assert.deepEqual(reg(post),ce.postRegression[p?1:0])
 if(!p){
 assert.deepEqual(reg(models[3]),get('regression'))
 for(const [f,fn] of [['dev',models[3]],['post',post]])assert.deepEqual(run(ce.tests,[fn]).map(x=>x[1].at(-1)),ce[f])
 }
 const rev=run(q.map(([i,l,n])=>[i,l,[...n].reverse()]),roster)
 const check=idx=>swap(...[r,rev].map(z=>z.map(x=>[x[0],null,null,x[idx]])))
 assert.deepEqual(p?[check(2),check(3)]:[check(3)],get('engineering')[p?'extra':'main'])
}
for(const [f,h] of Object.entries(get('seal').sha256))assert.equal(sha(f),h)
console.log('OK')