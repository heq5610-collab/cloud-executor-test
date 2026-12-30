module.exports=function predict(q,r13,dev2,r14){
 return q.map(({id,text})=>{
 const lines=text.split('\n')
 function run(fn){return lines.map((_,i)=>fn(lines.slice(0,i+1).join('\n')).label)}
 return {id,r13:run(r13),dev2:run(dev2),r14:run(r14)}
 })
}