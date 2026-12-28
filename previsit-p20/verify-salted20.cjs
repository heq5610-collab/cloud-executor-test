'use strict'
const crypto=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const protocol=require('./salted20-protocol.json')
const observed=require('./salted20-predictions.json')
const revealed=require('./salted20-key.json')
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex')
const demand=(v,msg)=>{if(!v)throw Error(msg)}
const alert=l=>l==='V'||l==='S'
function replay(){
 demand(hash(protocol.questions)===protocol.inputHash,'input commitment')
 demand(hash({salt:revealed.salt,key:revealed.key})===protocol.keyHash,'key commitment')
 demand(observed.inputHash===protocol.inputHash,'prediction input')
 const ids=protocol.questions.map(q=>q.id)
 const key=revealed.key
 demand(ids.length===16&&new Set(ids).size===16&&key.length===8,'count')
 demand(key.every(x=>x.length===2)&&new Set(key.flat()).size===16&&key.flat().every(x=>ids.includes(x)),'key balance')
 demand(key.every((x,i)=>i===0||key[i-1][0]<x[0]),'key ordering')
 const models=protocol.models.map(p=>require(path.join(__dirname,'..',p)))
 const rows=protocol.questions.map(({id,parts})=>({id,parts,output:models.map(m=>{
   const {level,why,object}=m.assess('https://case.invalid',parts)
   demand(/^[ISVU]$/.test(level),'invalid level')
   return {level,why,...(object?{object}:{})}
 })}))
 demand(hash(rows)===hash(observed.rows),'replay mismatch')
 const result={}
 for(const [i,name] of protocol.modelOrder.entries()){
   const level=id=>rows.find(r=>r.id===id).output[i].level
   const miss=key.filter(([r])=>!alert(level(r))).map(x=>x[0])
   const fp=key.filter(([,o])=>alert(level(o))).map(x=>x[1])
   const u=ids.filter(id=>level(id)==='U')
   const ordinaryS=key.filter(([,o])=>level(o)==='S').map(x=>x[1])
   const pairedCorrect=key.filter(([r,o])=>alert(level(r))&&level(o)==='I').map(x=>x[0])
   result[name]={pairs:8,miss,fp,u,ordinaryS,pairedCorrect}
 }
 return result
}
if(require.main===module){
 const out=replay()
 demand(hash(out)===hash(require('./salted20-results.json').metrics),'metric mismatch')
 const seal=require('./seal20.json')
 for(const f of seal.files){
  const data=fs.readFileSync(path.join(__dirname,'..',f.path))
  demand(crypto.createHash('sha256').update(data).digest('hex')===f.sha256,'seal '+f.path)
 }
 console.log(JSON.stringify(out,null,2))
}
module.exports={replay}
