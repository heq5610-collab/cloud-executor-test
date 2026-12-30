const r=require('../previsit-p215-ads-a8-1-r13/model.cjs'),dev=require('../previsit-p215-ads-a8-1-r13/dev2.cjs')(require('../previsit-p215-ads-a8-1-r13/baseline.cjs')([]),r)
const p=require('./predict.cjs')(require('./questions.json'),r,dev,require('./model.cjs'))
console.log(JSON.stringify(process.argv.includes('--score')?require('./score.cjs')(p,require('./reveal.json')):p,null,2))