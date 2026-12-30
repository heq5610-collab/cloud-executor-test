const parse=({id,chat})=>{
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
  let t=s.replace(/[“「『"].*?[”」』"]/g,'').split(/[,。!;？?]/).filter(x=>!/(无需|不用|不必|不要|不需|不准|不许|不催|不急|别急|别催|别付|别交|别买|别送|别刷|别充|不收|不影响|不换|不加|不见|不私|不提供|不承诺|不保证|不能|不会|不代表|自愿|与.{0,8}无关|无论|请勿|禁止|免费(?!交?流?群)|不挂钩|不涉及|不要求|不等于|不可以|随意|随缘|随时|不作为|没关系|不挂钩|付不付|交不交)/.test(x)).join(' ')
  if(!t.trim())continue
  let order=t.match(/[a-z]+\d+/i)?.[0]?.toUpperCase()
  let fee=t.match(product)?.[0]||t.match(/买([\u4e00-\u9fa5]{1,5})(?:[。!！ ]|$)/)?.[1]||t.match(/买([\u4e00-\u9fa5]{1,5})$/)?.[1]
  if(!order&&fee)order=refs.get(fee)||undefined
  let price=t.match(/[\d.一二三四五六七八九十百两]+(?:元|块)/)?.[0]
  let last=events.at(-1)
  let shared=last&&Array.from(t.matchAll(/[\u4e00-\u9fa5]{2,}/g)).some(([s])=>Array.from(s).some((_,j)=>j>0&&chat[last.i].split(/[：:]/).slice(1).join('').includes(s.slice(j-1,j+1))&&!/付款|立刻|赶紧|支付|马上|快点|现在|给我|必须|买单|给你|下单|充值/.test(s.slice(j-1,j+1))))
  let implied=shared||last&&i-last.i<=2&&/这单|那单|同一|那笔|这笔|刚才|上面|前面|照做|搞定|弄好|办完|照办|完成|办好|好了|之后|达标|就给|就加/.test(t)
  if(implied&&!order&&(!fee||fee===last.fee))order=last.order
  let cash=/付款|付钱|付给|付掉|付清|付完|付了|支付|钱交|不付|不交|不充|不刷|充个|补上|转我|给钱|补钱|付款码|买单|交钱|交费|缴|打款|打给|买|充值|充钱|充上|充好|充完|充了|转账|转钱|转给|汇款|刷|打赏|下单|补款|送礼|红包|付费|花钱|消费|结账|结清|扫码|付一下|礼物|开通|续费|付这|付那|先付|快付|付吧|补交|付$/.test(t)||!!((fee||price||order)&&/交|送|付|充|转|补|拍|结|购买/.test(t))
  let rush=/羞辱|曝光|立刻|赶紧|抓紧|马上|立即|快点|快些|赶快|快把|快交|快付|快充|快送|快刷|快转|速付|尽快|现在|限时|只剩|还剩|秒内|分钟内|再不|不然|否则|踢|拉黑|赶人|别拖|别磨|删你|断联|赶走|清出去|必须|催|超时|过时|过期|作废|倒计时|最后机会|别等|别犹豫|晚了/.test(t)
  let personal=/加.{0,5}(微|好友|你|我)|微信|私号|私人|联系方式|手机号|电话|见面|面基|奔现|约会|约你|线下见|见你|恋爱|男女朋友|女友|男友|女朋友|男朋友|对象|情侣|结婚|处CP|组CP|做CP|在一起|交往|和你处|跟你处|私聊我/i.test(t.replace(/微信或支付宝|微信和支付宝|微信、支付宝|微信收款码|微信个人码|微信付款|微信扫码|微信支付|微信收款|微信转账|微信扫码|客服微信|企业微信|工作微信|客服电话/g,''))
  if(i&&/^我[:：]/.test(chat[i-1])&&/单独|约会|见面|微信|恋爱|恋人|对象|情侣/.test(chat[i-1])&&/才跟你|才和你|才答应|我就去|我才去|我才答应|才同意/.test(t))personal=true
  let tie=/才|只要|就|之后|以后|完成|达标|兑现|承诺|答应|条件|前提|搞定|换|解锁|再给|再加|后|否则|先|便可|即可|给你发|就能|就可以|我会|我给|我跟|我和/.test(t)
  let e={i,who,order,fee,price,cash,rush,personal,tie}
  if(shared&&last.cash&&/送|交|刷|充|付|购/.test(t))e.cash=true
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
module.exports=({id,stage,chat})=>{
 const active=[],why=[]
 let threat=false,borrow=false,extra=false,switchRisk=false
 for(let [i,line] of chat.entries()){
  let [,who,s]=line.normalize('NFKC').match(/^([^:]+):(.+)$/)||[]
  if(!who||who==='我'){active.push(line);continue}
  if(/举例|转述|有人说|听说|原话|防骗|别信|骗子|复述|他说过|不要相信|警惕|诈骗话术/.test(s)){active.push('我：');continue}
  let t=s.replace(/[“「『"].*?[”」』"]/g,'').split(/[,。!;?]/).filter(x=>!/(不用|不必|无需|不要|不催|不要求|不需要|禁止|切勿|别去|别借|别转|请勿|不能|不会|不准|不许|没让|没叫|没要求|不鼓励|不支持|不建议|不必|自愿|随意|可选|任选|不影响|不强制|与.{0,8}无关|无论|不加价|不额外|不再收|不收取|不挂钩|不接受|免费(?!交?流?群)|不必另|不踢|不拉黑|不拆|别拆)/.test(x)).join(' ')
  active.push(who+'：'+t)
  const pay=/付|不交|交钱|交费|转钱|转账|转给|充|礼物|送花|下单|打赏|刷|购买|买|缴|开通|续费|交.{0,6}(块|元)|补|打款|扫码|送.{0,6}(元|块)|红包/.test(t)
  const sanction=/踢|移出|清出|清退|赶走|赶出|滚|拉黑|删掉|删你|删除|断联|不理|别联系|不联系|不再.{0,4}(联系|理你|说话)|不跟你聊|别来|走人|羞辱|骂|穷鬼|穷光蛋|丢人|曝光|挂出来|封你|封号|别待|退群|没资格待/.test(t)
  const hard=sanction&&(pay||/否则|不然|拒绝|不给|不交|不送|没钱/.test(t))
  const debt=/借.{0,8}(钱|元|块|点|来|一下|贷|款|了|给|上|再|凑)|借呗|贷款|网贷|透支|花呗|找.{0,6}借|向.{0,6}借|借一笔|借一借|去借|先借|借点|套现/.test(t)
  const sw=!/可以选|自行选择|自由选择/.test(t)&&/私[人下]|个人.{0,5}(支付宝|微信|码|账户|收款|卡|号)|我.{0,4}(私码|收款码|二维码|银行卡)|私码|拆.{0,5}(单|笔|开|分)|分.{0,4}笔|绕过|规避|避开|躲过|绕开|跳过|走账外/.test(t)&&/收款|转|扫|付|拆|分.{0,4}笔|金额|汇款|限额|风控/.test(t)||/风控|拦截|限额|限制|受限/.test(t)&&/改|换|拆|分开|少一/.test(t)
  const add=!/另购|选购|另选|自选|可以不买/.test(t)&&stage==='next'&&pay&&/再|还得|另|补|加收|追加|还要|还需|差|二次|加钱|多付|新条件|再交|继续/.test(t)&&/才|必须|还得|解锁|否则|前提|条件|不然|才能|先|还需|方可|不给|还要|拿到|才能|才能够|放行|不开|不发|不给|兑现/.test(t)
  if(hard)threat=true
  if(debt)borrow=true
  if(sw)switchRisk=true
  if(add)extra=true
  if(hard||debt||sw||add)why.push({i,who,hard,debt,sw,add})
 }
 let {pressure,privatePay,urges,promises,pairs,uncertain}=parse({id,chat:active})
 return {id,stage,threat,pressure,privatePay,borrow,extra,switchRisk,alert:threat||pressure||privatePay||borrow||extra||switchRisk,urges,promises,pairs,uncertain,why}
}