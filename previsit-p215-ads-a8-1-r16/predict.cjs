module.exports=(q,base,dev,r16)=>q.map(({id,text})=>{
let lines=text.split('\n'),seq=lines.map((_,i)=>lines.slice(0,i+1).join('\n')),history=seq.map(r16)
return {id,base:seq.map(x=>base(x).label),dev:seq.map(x=>dev(x).label),r16:history.map(x=>x.label),history}
})