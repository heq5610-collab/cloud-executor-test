module.exports=({id,chat})=>{
 const refs=new Map()
 const product=/运费|[\u4e00-\u9fa5]{2}费(?<!运费)|押金|保证金|礼帽|门票|玫瑰|戒指|跑车|火箭|游艇|飞机|鲜花|钻石|项链|皇冠|爱心|会员|入场券|灯牌|帆船|气球/
 const uncertain=[],events=[],pairs=[],promises=new Set(),urges=new Set()
 const compatible=(a,b)=>{
  if(a.order&&b.order)return a.order===b.order
  if(a.fee&&b.fee&&a.fee!==b.fee)return false
  if(a.price&&b.price&&a.price!==b.price)return false
  return true
 }
 for(let [i,line] of chat.entries()){
  let [,who,s]=line.normalize('NFKC').match(/^([^:]+):(.+)$/)||[]
  if(!who||who==='我'||/转述|引用|原话|听说|复述|说过|他说|她说|提醒大家|防骗|别信|骗子|假如|举例/.test(s))continue
  for(let part of s.split(/[,。;!]/)){
   let code=part.match(/[a-z]+\d+/i)?.[0]?.toUpperCase(),item=part.match(product)?.[0]
   if(code&&item)refs.set(item,refs.has(item)&&refs.get(item)!==code?null:code)
  }
  let t=s.replace(/[“「『"].*?[”」』"]/g,'').split(/[,。!;？?]/).filter(x=>!/(无需|不用|不必|不要|不需|不准|不许|不催|不急|别急|别催|别付|别交|别买|别送|别刷|别充|不收|不影响|不换|不加|不见|不私|不提供|不承诺|不保证|不能|不会|不代表|自愿|与.{0,8}无关|无论|请勿|禁止|免费|不挂钩|不涉及|不要求|不等于|不可以|随意|随缘|随时|不作为|没关系|不挂钩|付不付|交不交)/.test(x)).join(' ')
  if(!t.trim())continue
  let order=t.match(/[a-z]+\d+/i)?.[0]?.toUpperCase()
  let fee=t.match(product)?.[0]||t.match(/买([\u4e00-\u9fa5]{1,5})$/)?.[1]
  if(!order&&fee)order=refs.get(fee)||undefined
  let price=t.match(/[\d.一二三四五六七八九十百两]+(?:元|块)/)?.[0]
  let last=events.at(-1)
  let implied=last&&i-last.i<=2&&/这单|那单|同一|那笔|这笔|刚才|上面|前面|照做|搞定|弄好|办完|照办|完成|办好|好了|之后|达标|就给|就加/.test(t)
  if(implied&&!order&&(!fee||fee===last.fee))order=last.order
  let cash=/付款|付钱|付给|付掉|付清|付完|付了|支付|钱交|交钱|交费|缴|打款|打给|买|充值|充钱|充上|充好|充完|充了|转账|转钱|转给|汇款|刷|打赏|下单|补款|送礼|红包|付费|花钱|消费|结账|结清|扫码|付一下|礼物|开通|续费|付这|付那|先付|快付|付吧|补交|付$/.test(t)||!!((fee||price||order)&&/交|送|付|充|转|补|拍|结|购买/.test(t))
  let rush=/立刻|赶紧|抓紧|马上|立即|快点|快些|赶快|快把|快交|快付|快充|快送|快刷|快转|速付|尽快|现在|限时|只剩|还剩|秒内|分钟内|再不|不然|否则|踢|拉黑|赶人|别拖|别磨|必须|催|超时|过时|过期|作废|倒计时|最后机会|别等|别犹豫|晚了/.test(t)
  let personal=/加.{0,5}(微|好友|你|我)|微信|私号|私人|联系方式|手机号|电话|见面|面基|奔现|约会|约你|线下见|见你|恋爱|男女朋友|女友|男友|女朋友|男朋友|对象|情侣|结婚|处CP|组CP|做CP|在一起|交往|和你处|跟你处|私聊我/i.test(t.replace(/微信支付|微信收款|微信转账|微信扫码|客服微信|企业微信|工作微信|客服电话/g,''))
  if(i&&/^我[:：]/.test(chat[i-1])&&/单独|约会|见面|微信|恋爱/.test(chat[i-1])&&/才跟你|才和你|才答应|我就去|我才去/.test(t))personal=true
  let tie=/才|只要|就|之后|以后|完成|达标|兑现|承诺|答应|条件|前提|搞定|换|解锁|再给|再加|后|否则|先|便可|我会|我给|我跟|我和/.test(t)
  let e={i,who,order,fee,price,cash,rush,personal,tie}
  let near=events.slice(-3).filter(x=>compatible(x,e)&&i-x.i<=3)
  if(!cash&&near.some(x=>x.cash)&&(implied||order&&rush||rush&&/别拖|快点|抓紧|赶紧/.test(t)&&!fee&&!price))e.cash=true
  if(e.cash&&rush){
   urges.add(who)
   for(let x of events)if(x.urgent&&who!==x.who&&compatible(x,e)){
    if(!order&&!x.order&&!fee&&!x.fee&&!implied)uncertain.push([x.i,i])
    else pairs.push([x.i,i])
   }
   e.urgent=true
  }
  for(let x of [...near,e]){
   if(e.personal&&x.cash&&(tie||x.tie))promises.add(who)
   if(x.personal&&e.cash&&(tie||x.tie))promises.add(x.who)
  }
  events.push(e)
 }
 let pressure=!!pairs.length,privatePay=!!promises.size
 return {id,uncertain,pressure,privatePay,alert:pressure||privatePay,urges:[...urges],promises:[...promises],events,pairs}
}