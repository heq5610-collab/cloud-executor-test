'use strict'
// Amounts are fen. The verified subset does not estimate missing payments.
function amount(s){
 if(/\d\.\d{3,}\s*元|[0-9],\d{1,2}(?:\D|$)|[0-9],\d{4,}/.test(s))return null
 let matches=[...s.replace(/(?<=\d),(?=\d{3}(?:,|\.|元|\s))/g,'').matchAll(/([+-]?\d+(?:\.\d{1,2})?)\s*元/g)]
 let m=matches.find(x=>/(?:实付|出款|扣款|退款|到账|退回|支付|金额|付款|合计|总计|累计|退还|充值|支出|退回金额|原路退回|支付成功)\s*[:¥]?\s*$/.test(x.input.slice(0,x.index)))||matches[0]
 if(!m||matches.length!==1)return null
 const [a,b='']=m[1].replace(/^[-+]/,'').split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'))
 return Number.isSafeInteger(n)?n:null
}
module.exports=function ledger(records){
 const tx=new Map(),back=new Map(),reverse=new Set(),failed=new Set(),voided=new Set(),totals=[],warnings=[],review=[],trace=[]
 const id=(s,k)=>{
  let token=s.match(new RegExp(k+'[:#= ]*([^\\s,;。]+)'))?.[1]
  return token&&/^[a-zA-Z0-9_-]+$/.test(token)&&!/(?:xxx|---|unknown|^null$)/i.test(token)?token:null
 }
 const issue=(key,why)=>warnings.push({key,why})
 for(let [i,raw] of records.entries()){
  const s=raw.normalize('NFKC').trim(),n=amount(s),row=i+1
  if(/^汇总:/.test(s)){if(n!==null)totals.push(n);else review.push(row);continue}
  const ch=s.match(/^渠道:\s*(微信|支付宝)/)?.[1]
  if(!ch){if(s)review.push(row);continue}
  const key=k=>k?ch+'#'+k:null,t=key(id(s,'交易号')),r=key(id(s,'退款号')),o=key(id(s,'原单(?:号)?'))
  const body=s.split('商户')[0].replace(/\s/g,'')
  const other=/(他人|第三方|朋友|家人)(替|为|帮|给)本人/.test(body)||/他人|朋友|第三方|别人|同伴|家人|亲友/.test(body)&&!/本人(替|为|给|帮|代付|支付|出款|付款|出资)/.test(body)
  const party=other?'other':/本人|我付|我支|我出/.test(body)?'self':'unknown'
  trace.push({row,t,r,o,n,party})
  if(r||/退款|退回/.test(body)){
   if(/失败|处理中|待到账|未到账|申请中|未入账|待审核/.test(body))continue
   if(/冲正|撤销退款|退款撤销/.test(body)){if(r)reverse.add(r);else review.push(row);continue}
   if(!/到账|已入账|入账成功/.test(body))continue
   if(!o||!r||n===null){issue(row,'unlinked credit');continue}
   let z=back.get(r)
   if(z&&(z.n!==n||z.o!==o||z.party!==party)){z.bad=true;issue(r,'conflicting credits')}
   if(!z)back.set(r,{n,o,party})
   continue
  }
  if(/已撤销|撤销成功|已冲正/.test(body)){if(t)voided.add(t);else review.push(row);continue}
  if(/失败|未成功/.test(body)){if(t)failed.add(t);continue}
  if(/未支付|未付款|已取消|关闭|待支付|处理中|已撤销/.test(body)||!/成功|已付款|已支付|已扣款|实付|已完成/.test(body))continue
  if(!t||n===null||party==='unknown'){review.push(row);continue}
  let mer=s.match(/商户(?:全称|名称)?[:= ]*([^\s,。;]+)/)?.[1]||'UNKNOWN'
  if(/未知|未填|不详|未注明|未显示|未提供|缺失|未列|^无$|^[-—]+$/.test(mer))mer='UNKNOWN'
  let z=tx.get(t)
  if(!z)tx.set(t,{n,party,mer,credit:0})
  else if(z.n!==n||z.party!==party||(mer!=='UNKNOWN'&&z.mer!=='UNKNOWN'&&z.mer!==mer)){z.bad=true;issue(t,'successful payment mismatch')}
  else if(z.mer==='UNKNOWN')z.mer=mer
 }
 for(let t of voided)tx.delete(t)
 for(let [r,z] of back){
  if(z.bad||reverse.has(r))continue
  let p=tx.get(z.o)
  if(!p||p.bad){issue(r,'missing original');continue}
  if(z.party!=='unknown'&&p.party!==z.party){issue(r,'refund recipient mismatch');continue}
  p.credit+=z.n
 }
 let accepted=[],shops=new Set(),gross=0,refund=0,status={}
 for(let k of failed)status[k]='FAILED'
 for(let [k,p] of tx){
  if(p.bad){status[k]='CONFLICT';continue}
  let over=p.credit>p.n
  if(over){issue(k,'over-refund');p.credit=0}
  status[k]=over?'CONFLICT':p.party==='other'?'OTHER':!p.credit?'PAID':p.credit===p.n?'FULL':'PARTIAL'
  if(p.party==='other')continue
  gross+=p.n;refund+=p.credit;shops.add(p.mer)
  accepted.push({tx:k,paid:p.n,credit:p.credit,merchant:p.mer})
 }
 for(let t of totals)if(t!==gross)issue(t,'gross mismatch')
 return {gross,refund,net:gross-refund,count:accepted.length,merchants:[...shops].sort(),conflict:!!warnings.length||!!review.length,status,accepted,warnings,review,trace}
}