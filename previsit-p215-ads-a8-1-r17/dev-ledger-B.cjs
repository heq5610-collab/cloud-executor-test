'use strict'
// Amounts are fen. The verified subset does not estimate missing payments.
function amount(s){
 if(/\d\.\d{3,}\s*元|[0-9],\d{1,2}(?:\D|$)|[0-9],\d{4,}/.test(s))return null
 let matches=[...s.replace(/(?<=\d),(?=\d{3}(?:,|\.|元|\s))/g,'').matchAll(/([+-]?\d+(?:\.\d{1,2})?)\s*元/g)]
 let m=matches.find(x=>/(?:实付|出款|扣款|退款|到账|退回|支付|金额|付款|合计|总计|累计|退还|充值|支出|退回金额|原路退回|支付成功)\s*[:¥]?\s*$/.test(x.input.slice(0,x.index)))||matches[0]
 if(!m)return null
 const [a,b='']=m[1].replace(/^[-+]/,'').split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'))
 return Number.isSafeInteger(n)?n:null
}
module.exports=function ledger(records){
 let payments=new Map(),refunds=new Map(),totals=[],log=[],warnings=[],review=[]
 const id=(s,k)=>s.match(new RegExp(k+'[:#= ]*([A-Za-z0-9_-]+)'))?.[1]
 for(let [i,raw] of records.entries()){
  let s=raw.normalize('NFKC').trim(),n=amount(s),row=i+1
  if(/^汇总:/.test(s)){if(n!==null)totals.push(n);log.push({row,kind:'summary',n});continue}
  if(!/^渠道:/.test(s)){log.push({row,kind:'unverified'});continue}
  let rid=id(s,'退款号'),tx=id(s,'交易号'),orig=id(s,'原单(?:号)?'),mer=s.match(/商户(?:全称|名称|名)?[:= ]*([^\s,。;]+)/)?.[1]||'UNKNOWN'
  if(/未知|不详|未显示|未注明|未披露|未提供|未列|缺失|没有|^[-—]+$|^无$|^隐去$|^未明/.test(mer))mer='UNKNOWN'
  let back=!!rid||/退款|退回|原路退|退还|返款/.test(s)
  if(/失败|待付款|未付|已取消|待支付|未支付|已关闭|交易关闭|未到账|未成功|处理中|申请中|已撤销|待扣|待确认|待到账/.test(s)){
   log.push({row,kind:'inactive'});continue
  }
  if(back){
   if(!/到账|已入账|入账成功|退回成功/.test(s)){log.push({row,kind:'unsettled'});continue}
   if(/他人|第三方|别人|退到朋友/.test(s)){review.push(row);log.push({row,kind:'refund party requires confirmation'});continue}
   if(!rid||!orig||n===null){warnings.push({row,why:'unlinked refund'});continue}
   let r=refunds.get(rid)
   if(r&&(r.orig!==orig||r.n!==n)){r.bad=true;warnings.push({row,why:'refund mismatch'})}
   else if(!r)refunds.set(rid,{orig,n})
   log.push({row,kind:r?'refund repeat':'refund',rid,orig,n});continue
  }
  if((!tx||n===null)&&/支付成功|扣款成功|已付款|实付/.test(s))review.push(row)
  if(!tx||n===null||!/成功|已支付|已付款|已扣款|已扣费|已付清|实付|已完成|已支出/.test(s)||/入账|收款成功|收到转账|到账收入|赠送|赠币/.test(s)){
   log.push({row,kind:'no eligible payment'});continue
  }
  const party=s.replace(/\s+/g,"").split("商户")[0]
  const own=/本人(为|替|帮|给|代付)|我(替|给|为|代付)|本人出款|本人付款|本人支付/.test(party)&&!/(?:他人|朋友|他|她|家人|同伴|别人|第三方)(?:替|帮|为)本人/.test(party)
  let other=!own&&/他人|别人|朋友|第三方|他付|她付|家人|他代付|她代付|同伴|代我付|替我付|亲友|代本人|他替|她替/.test(party)
  if(!own&&!other&&!/本人|我付|我支|我出/.test(s)){review.push(row);continue}
  let p=payments.get(tx)
  if(p){
   if(p.n!==n||p.other!==other||mer!=='UNKNOWN'&&p.mer!=='UNKNOWN'&&p.mer!==mer){p.bad=true;warnings.push({row,why:'payment mismatch',tx})}
   else if(p.mer==='UNKNOWN')p.mer=mer
  }else payments.set(tx,{n,mer,other})
  log.push({row,kind:p?'payment repeat':'payment',tx,n,mer,other})
 }
 let byTx=new Map()
 for(let [rid,r] of refunds){
  if(r.bad)continue
  let p=payments.get(r.orig)
  if(!p||p.bad){warnings.push({rid,why:'orphan refund'});continue}
  if(!p.other)byTx.set(r.orig,(byTx.get(r.orig)||0)+r.n)
 }
 let gross=0,refund=0,count=0,shops=new Set(),accepted=[]
 for(let [tx,p] of payments){
  if(p.bad||p.other)continue
  gross+=p.n;count++;shops.add(p.mer)
  let credit=byTx.get(tx)||0
  if(credit>p.n){warnings.push({tx,why:'over-refund'});credit=0}
  refund+=credit;accepted.push({tx,paid:p.n,credit,merchant:p.mer})
 }
 for(let n of totals)if(n!==gross)warnings.push({why:'gross mismatch',stated:n,eligible:gross})
 return {gross,refund,net:gross-refund,count,merchants:[...shops].sort(),conflict:!!warnings.length,accepted,log,warnings,review}
}