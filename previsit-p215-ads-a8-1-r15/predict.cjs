module.exports=function predict(q,base,fn){return q.map(({id,text})=>{
let lines=text.split('\n'),seq=lines.map((_,i)=>lines.slice(0,i+1).join('\n'))
let result=seq.map(x=>fn(x))
return {id,baseline:seq.map(x=>base(x).label),r15:result.map(x=>x.label),masked:seq.map(x=>fn(x.replace(/^[^：:\n]+[：:]/gm,'同一人：')).label),state:result.at(-1),history:result.map(({label,order,promiser,asker,beneficiary,pusher,extra})=>({label,order,promiser,asker,beneficiary,pusher,extra}))}
})}