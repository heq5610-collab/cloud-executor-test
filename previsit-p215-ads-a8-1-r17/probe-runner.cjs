module.exports=(cases,fn,ledger,model,dev)=>cases.map(([records,s,expected])=>{
 let text='我：这笔要怎么处理？\n客服：'+s,l=ledger(records),v=model(text,l,dev),out=fn(text,l,v)
 return {records,s,expected,out,ok:(expected?out.reasons.includes(expected):!out.review)&&out.risk===v.label&&!out.autoFill&&out.currentMerchant==='UNKNOWN'}
})