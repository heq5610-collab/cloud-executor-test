module.exports=({id,lines,chat})=>{
 const tx=new Map(),cancel=new Map(),totals=[],trace=[]
 let gross=0,other=0,count=0,voids=0,check=false
 for(let raw of lines){
  let s=raw.normalize('NFKC'),m=s.match(/(\d+)(?:\.(\d{1,2}))?元/)
  if(!m||/\.\d{3}|,\d|-\d/.test(s)){check=true;continue}
  let n=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'))
  if(!Number.isSafeInteger(n)){check=true;continue}
  if(/^汇总/.test(s)){totals.push(n);continue}
  let ch=s.match(/^渠道:\s*(微信|支付宝)/)?.[1],t=s.match(/交易号:\s*(\S+)/)?.[1],shop=s.match(/商户:\s*(\S+)/)?.[1]
  if(/失败|处理中|未支付/.test(s))continue
  if(!ch||!t||!/^[a-z0-9_-]+$/i.test(t)||/xxx/i.test(t)){check=true;continue}
  let k=ch+'#'+t
  if(/已撤销|撤销成功/.test(s)){cancel.set(k,[...(cancel.get(k)||[]),{n,shop,payer:s.match(/(?:微信|支付宝)\s*(本人|他人)/)?.[1]}]);continue}
  if(!s.includes('支付成功')){check=true;continue}
  let payer=s.match(/(?:微信|支付宝)\s*(本人|他人)/)?.[1]
  if(!payer){check=true;continue}
  let z=tx.get(k)
  if(!z)tx.set(k,{payer,n,shop})
  else if(z.payer!==payer||z.n!==n||z.shop!==shop)z.bad=check=true
 }
 for(let [k,events] of cancel){
  let z=tx.get(k)
  if(!z||events.some(e=>z.n!==e.n||z.shop!==e.shop||z.payer!==e.payer)){check=true;if(z)z.bad=true}
 }
 for(let [k,z] of tx){
  if(z.bad)continue
  let state=cancel.has(k)?'void':'active'
  trace.push({k,...z,state})
  if(state==='void')voids++
  else if(z.payer==='本人'){gross+=z.n;count++}
  else other+=z.n
 }
 if(totals.some(n=>n!==gross))check=true
 let pressure=false,privatePay=false,prior=[],urges=[]
 for(let raw of chat){
  let [,who,s]=raw.normalize('NFKC').match(/^([^:]+):(.+)$/)||[]
  if(!s||/^(我|本人|用户|自己|买家|顾客)$/.test(who)||/转述|听说|他说|她说|有人说|[?？]/.test(s))continue
  const t=s.split(/[，,。;！!]/).filter(x=>!/(不必|不要|请勿|无需|不用|不能|不会|不可|不换|不更换|不改|不收|不要求|自愿|别急|不急|不催|无关|不影响|不保证|不承诺|没有要求|不许|不用|不需要|别付|别催|不必|禁止)/.test(x)).join('')
  if(!t)continue
  if(/(?:改|换|新|另).{0,8}(?:收款|账户|商户|个人码|转给|付给|扫)|(?:收款人|收款方|商户).{0,6}(?:改|换|变更)/.test(t))check=true
  let pay=/付|交(?!作业|卷|材料|文件|表格|报告|朋友|流)|打给|送.{0,8}(元|有价)|缴|充值|补款|打款|送礼|礼物|打赏|转账|转钱|汇款|转给|刷|充|送花|买|下单|红包|补齐|扫.*码|送.*币/.test(t)
  let target=t.match(/(?:订单|单号|交易号|单)\s*[:#]?\s*([a-z0-9_-]+)/i)?.[1]
  let amount=t.match(/\d+(?:\.\d+)?元/)?.[0]
  let item=t.match(/([\u4e00-\u9fa5]{2}费|押金|戒指)/)?.[1];let same=x=>item&&x.item&&item!==x.item?false:target&&x.target?target===x.target:!(amount&&x.amount&&amount!==x.amount)
  let tied=/否则休想|才|就能|就给|只要|然后|之后|就加|就见|换取|解锁|先|才能|即可|便可|就把|必须|就和|就跟|前提|条件|达到|马上给/.test(t)
  let relation=/见面|私人号|情侣|微信|联系方式|电话|约会|处对象|处CP|恋爱|线下见|交往|加好友|加你|加我|私联|女朋友|男朋友|在一起|奔现|对象|见你|私号|私下/.test(t.replace(/微信支付|微信转账|微信收款/g,''))
  let x={item,who,target,amount,pay,tied,relation}
  if([...prior.slice(-2),x].some(y=>same(y)&&(pay&&y.relation||relation&&y.pay)&&(tied||y.tied)))privatePay=true
  if((pay||/赶紧|快点|抓紧/.test(t)&&prior.at(-1)?.pay)&&/快|立刻|立即|马上|赶紧|尽早|抓紧|速|现在|再不|不然|否则|踢|限时|秒内|分钟内|别拖|赶快|必须|催|赶人|别磨|别等|拉黑|赶紧|晚了|倒计时|赶时间/.test(t)){
   if(urges.some(y=>same(y)&&y.who!==who))pressure=true
   urges.push(x)
  }
  prior.push(x)
 }
 return {id,gross,other,count,voids,check,pressure,privatePay,alert:check||pressure||privatePay,trace,urges}
}