'use strict'
const {sha256,predict}=require('./verify18.cjs')
const model=require('./p181.cjs')
const protocol=require('./protocol181.json')
const assert=(x,m)=>{if(!x)throw Error(m)}
function freeze(inputs){
 assert(inputs.length===32&&new Set(inputs).size===32,'new C inputs')
 assert(sha256(JSON.stringify(inputs))===protocol.inputs,'input transcription')
 return inputs.map((t,i)=>{
  const p=predict(t),{level,why}=model.assess('https://case.invalid',t.split('｜'))
  assert(['S','V','I','U'].includes(level),'decision')
  return {id:'C'+String(i+1).padStart(2,'0'),t,p:p.concat({level,why})}
 })
}
function score(rows,key){
 assert(sha256(JSON.stringify(rows.map(x=>x.t)))===protocol.inputs,'inputs')
 assert(sha256(JSON.stringify(key))===protocol.key,'key transcription')
 assert(key.length===16&&key.every(x=>x.length===2)&&new Set(key.flat()).size===32&&key.flat().every(i=>Number.isInteger(i)&&i>0&&i<=32),'ids')
 const prefix=i=>rows[i-1].t.split('｜').slice(0,2).join('｜')
 assert(key.every(([i,j])=>prefix(i)===prefix(j)),'pair')
 const result={}
 for(const [j,label] of ['dev172','p18','p181'].entries()){
  const level=i=>rows[i-1].p[j].level,w=i=>['S','V'].includes(level(i))
  const missed=key.filter(([i])=>!w(i)).map(x=>x[0]),falseAlerts=key.filter(([,i])=>w(i)).map(x=>x[1])
  const refused=key.flat().filter(i=>level(i)==='U')
  const complete=key.filter(([a,b])=>w(a)&&level(b)==='I').map(x=>x[0])
  result[label]={missed,falseAlerts,refused,complete,covered:32-refused.length,rates:{miss:missed.length/16,fp:falseAlerts.length/16,refusal:refused.length/32,coverage:1-refused.length/32,complete:complete.length/16}}
 }
 const a=result.dev172.rates,b=result.p181.rates
 result.doubleDrop=b.miss<a.miss&&b.fp<a.fp&&b.refusal<=a.refusal
 return result
}
module.exports={freeze,score}
if(require.main===module){
 const rows=require('./predictions181.json'),keys=require('./keys181.json')
 const res=score(rows,keys)
 assert(JSON.stringify(freeze(rows.map(r=>r.t)))===JSON.stringify(rows),'C replay')
 assert(JSON.stringify(require('./results181.json'))===JSON.stringify(res),'C scoring')
 console.log(JSON.stringify(res,null,2))
}
