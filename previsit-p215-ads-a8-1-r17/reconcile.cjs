// Research-only sidecar. Never infer actual payment from chat.
module.exports=function reconcile(text,ledger,verdict){
 const last=text.normalize('NFKC').split('\n').at(-1),refs=[...last.matchAll(/(?:交易号|原单号?)\s*[:#]?\s*([a-zA-Z0-9_-]+)/g)].map(x=>x[1])
 const ids=[...new Set(refs)],reasons=[]
 if(ledger.conflict)reasons.push('ledger-conflict')
 if(ledger.review.length)reasons.push('incomplete-source')
 const item=ids.length===1?ledger.accepted.find(z=>z.tx===ids[0]):null
 const repeat=/再付|再交|重付|重新支付|补款|重新交|再转|再充|补一下|再来|重复扣/.test(last)
 if(ids.length>1)reasons.push('multiple-references')
 if(!item&&ids.length===1)reasons.push('no-confirmed-match')
 if(!ids.length&&repeat)reasons.push('no-reference')
 if(item&&repeat)reasons.push(item.credit===item.paid?'fully-refunded-recheck':item.credit?'partial-refund-recheck':'previously-paid-recheck')
 return {risk:verdict.label,reasons,review:!!reasons.length,prior:item||null,currentMerchant:'UNKNOWN',autoFill:false}
}