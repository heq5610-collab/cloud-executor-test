const fs=require('fs')
const p=require('./predict.cjs')(require('./questions.json'),require('./baseline.cjs')([]),require('./model.cjs'))
console.log(JSON.stringify(process.argv.includes('--score')?require('./score.cjs')(p,require('./reveal.json')):p,null,2))
