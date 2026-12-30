const p=require('./questions.json').map(require('./model.cjs'))
console.log(JSON.stringify(process.argv.includes('--score')?require('./score.cjs')(p,require('./reveal.json')):p,null,2))