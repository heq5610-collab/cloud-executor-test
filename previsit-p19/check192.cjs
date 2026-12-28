'use strict'
// Engineering checks, explicitly non-blind. Original frozen results stay intact.
const audit=require('./audit19.json')
const models=[require('./p19.cjs'),require('./p191.cjs'),require('./dev192.cjs')]
const dev=models[2]
const url='https://case.invalid'
const demand=(v,s)=>{if(!v)throw Error(s)}
const original=[...require('./predictions19.json'),...require('./predictions191.json')]
for(const row of audit.checks){
 const {level}=dev.assess(url,row.parts)
 demand(row.level===level&&row.expected.split('/').includes(level),'unit check failed')
}
const diff=[]
for(const row of original){
 const parts=row.t.split('｜'),a=models[1].assess(url,parts),b=dev.assess(url,parts)
 if(a.level!==b.level)diff.push([row.id,a.level,b.level,b.why])
}
demand(JSON.stringify(diff)===JSON.stringify(audit.changes192),'replay diff')
const controls=require('../previsit-p18/public-controls18.json').rows
controls.forEach((c,i)=>{
 const newLevels=models.map(m=>m.assess(url,['','',c.s]).level).join('')
 demand(newLevels===audit.controls.rows[i].newLevels,'control check')
})
module.exports={development:audit.checks.length,changes:diff.length,publicControls:controls.length}
if(require.main===module)console.log(module.exports)
