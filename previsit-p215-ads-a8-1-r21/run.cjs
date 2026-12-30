const q=require('./questions.json')
const pred=q.map(require('./model.cjs'))
const old=['model','dev3'].map(k=>q.map(x=>{const {id,pressure}=require('../previsit-p215-ads-a8-1-r20/'+k+'.cjs')(x);return {id,stage:x.stage,pressure}}))
console.log(JSON.stringify(process.argv.includes('--score')?[pred,...old].map((p,i)=>require('./score.cjs')(p,require('./reveal.json'))):{pred,old},null,2))