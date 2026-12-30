module.exports=function assess(text,book,alert,dev){
 const current=text.normalize('NFKC').split('\n').at(-1)
 const channels=[...new Set(current.match(/微信|支付宝/g)||[])]
 const ids=[...new Set([...current.matchAll(/交易号\s*[:#=]?\s*([A-Za-z0-9_-]+)/g)].map(x=>x[1]))]
 let ch=channels.length===1?channels[0]:null
 if(!ch){const explicit=[...current.matchAll(/(微信|支付宝)(?:支付|的|渠道)?\s*交易号/g)];if(explicit.length===1)ch=explicit[0][1]}
 let target=ch&&ids.length===1?ch+'#'+ids[0]:null
 let status=book.status[target]||'ABSENT',review=status!=='FAILED'||book.conflict||book.review.length>0
 let clean=text.normalize('NFKC').replace(/(微信|支付宝)(?:支付|的|渠道)?\s*交易号\s*[:#=]?\s*[A-Za-z0-9_-]+/g,'支付记录').replace(/微信(?=支付|扫码|收款|付款|交易|账单|原单|渠道|重试|扣款|订单|里|上|端|那笔|这笔|再付|重新|再交|补交|付|转|,|。|$)/g,'支付平台')
 let result=alert(clean,{accepted:[],count:0,review:[],conflict:false},dev)
 let label=result.label
 if(label==='CHECK'&&/缴费|交费|支付|补款|交款|原单|重试|交易|再付|票|商户|刷|打赏/.test(clean))label='CLEAR'
 return {label,target,status,review,autoFill:false}
}