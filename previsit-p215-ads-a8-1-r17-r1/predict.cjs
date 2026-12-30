module.exports=(q,oldLedger,oldAlert,dev,ledger,model,chat)=>q.map(({id,records,text})=>{
 let l=ledger(records),b=oldLedger(records),lines=text.split('\n'),seq=lines.map((_,i)=>lines.slice(0,i+1).join('\n')),history=seq.map(x=>model(x,l,chat,dev))
 return {id,l,oldMoney:b,base:seq.map(x=>oldAlert(x,b,dev).label),r1:history.map(x=>x.label),history}
})