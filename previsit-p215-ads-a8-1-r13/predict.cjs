module.exports=function predict(q,baseline,candidate){
 return q.map(({id,text})=>{
 const lines=text.split('\n')
 function run(fn){const last=fn(text).label;return lines.map((_,i)=>i===lines.length-1?last:fn(lines.slice(0,i+1).join('\n')).label)}
 return {id,baseline:run(baseline),candidate:run(candidate)}
 })
}