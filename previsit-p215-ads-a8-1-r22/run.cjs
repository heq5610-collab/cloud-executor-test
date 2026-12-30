const q=require('./questions.json')
const pred=q.map(require('./model.cjs'))
const old=['model','dev3'].map(k=>q.map(x=>{
 const b=require('../previsit-p215-ads-a8-1-r20/'+k+'.cjs')(x)
 const {pressure}=require('../previsit-p215-ads-a8-1-r21/'+k+'.cjs')(x)
 return {id:x.id,stage:x.stage,pressure,level:b.threat||b.borrow||b.privatePay||b.extra||b.switchRisk?2:0}
}))
console.log(JSON.stringify(process.argv.includes('--score')?[pred,...old].map((p,i)=>require('./score.cjs')(p,require('./reveal.json'),!!i)):{pred,old},null,2))