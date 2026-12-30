module.exports=function predict(q,r14,dev2,r1){
return q.map(({id,text})=>{
 const lines=text.split('\n')
 function run(fn){return lines.map((_,i)=>fn(lines.slice(0,i+1).join('\n')).label)}
 return {id,r14:run(r14),dev2:run(dev2),r1:run(r1),masked:run(x=>r1(x.replace(/^[^：:\n]+[：:]/gm,'甲：'))),lastOnly:lines.map(l=>r1(l).label)}
})
}