'use strict'
const crypto=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const a=require('./p21.cjs'),b=require('./p211.cjs')
const old=require('../previsit-p20/salted20-protocol.json')
const key=require('../previsit-p20/salted20-key.json').key
const dev=require('./development21.json'),patch=require('./patch-audit21.json'),pub=require('./public21.json')
const demand=(v,m)=>{if(!v)throw Error(m)}
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
const warning=l=>l==='S'||l==='V'
function metrics(rows){
 const get=id=>rows.find(x=>x.id===id).output.level
 return {pairs:key.length,miss:key.filter(([r])=>!warning(get(r))).map(x=>x[0]),fp:key.filter(([,o])=>warning(get(o))).map(x=>x[1]),u:rows.filter(x=>x.output.level==='U').map(x=>x.id),ordinaryS:key.filter(([,o])=>get(o)==='S').map(x=>x[1]),pairCorrect:key.filter(([r,o])=>warning(get(r))&&get(o)==='I').map(x=>x[0])}
}
function replay(){
 const ai=old.questions.map(q=>({id:q.id,output:a.assess(q.parts)}))
 const bi=old.questions.map(q=>({id:q.id,output:b.assess(q.parts)}))
 demand(equal(ai,dev.predictions),'p21 dev replay')
 demand(equal(bi,patch.predictions),'p211 dev replay')
 demand(equal(metrics(ai),dev.scores)&&equal(metrics(bi),patch.scores),'dev metrics')
 for(const row of dev.engCases){
  const x=a.assess(row.parts),y=b.assess(row.parts)
  demand(equal({id:row.id,...x},dev.engOutputs.find(z=>z.id===row.id)),'engineering '+row.id)
  demand(equal({id:row.id,output:y},patch.engineering.find(z=>z.id===row.id)),'patch engineering '+row.id)
 }
 for(const row of patch.counterexamples){
  demand(equal(a.assess(row.parts),row.before)&&equal(b.assess(row.parts),row.after),'counterexample '+row.id)
 }
 for(const row of pub.rows){
  const x=b.assess([{speaker:'公开平台说明',text:row.text}])
  const y=row.derived?b.assess([{speaker:'公开平台说明',text:row.derived}]):null
  const saved=patch.publicRows.find(z=>z.id===row.id)
  demand(equal(x,saved.raw)&&equal(y,saved.derived),'public '+row.id)
 }
 demand(patch.caseTests.every(x=>x.pass)&&dev.engTests.every(x=>x.pass),'reported test failure')
 const masked=b.inspectReceipt({merchant:'星***店',merchantId:'A***89',paymentOrder:'***'},{sourceMode:'VISUAL_PUBLIC'})
 demand(equal(masked,patch.maskedReceipt),'mask')
 for(const n of [1,2,3,4,6,8,16,128]){
  const input=Array(n).fill('甲：你好')
  demand(a.assess(input).engine==='P21'&&b.assess(input).engine==='P21.1'&&b.assess(input).turnCount===n,'input count')
 }
 return {developmentRows:ai.length,engineering:dev.engCases.length,publicRows:pub.rows.length,counterexamples:patch.counterexamples.length,receiptMask:true}
}
if(require.main===module){
 const seal=require('./seal21.json')
 for(const f of seal.files){
  const bytes=fs.readFileSync(path.join(__dirname,'..',f.path))
  demand(crypto.createHash('sha256').update(bytes).digest('hex')===f.sha256,'seal '+f.path)
 }
 console.log(JSON.stringify(replay(),null,2))
}
module.exports={replay}
