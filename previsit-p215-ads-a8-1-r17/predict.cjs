module.exports=(q,base,dev,ledger,fn)=>q.map(({id,records,text})=>{
 let money=ledger(records),ls=text.split('\n'),seq=ls.map((_,i)=>ls.slice(0,i+1).join('\n')),history=seq.map(x=>fn(x,money,dev))
 return {id,money,base:seq.map(x=>base(x).label),dev:seq.map(x=>dev(x).label),r17:history.map(x=>x.label),history}
})