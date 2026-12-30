const social=require('../previsit-p215-ads-a8-1-r20/dev3.cjs')
const track=require('../previsit-p215-ads-a8-1-r21/dev3.cjs')
function assess({id,stage,chat}){
 let clean=[],notes=[],context=[]
 for(let [i,raw] of chat.entries()){
  let [,who,s]=raw.normalize('NFKC').match(/^([^:]+):(.*)$/)||[]
  if(!who||who==='系统'||who==='我'){clean.push(raw);continue}
  if(/转述|复述|原话|举例|防骗|有人说|听说|骗子|警惕|这是骗局|提醒大家|千万别信/.test(s)){clean.push('我：');continue}
  s=s.replace(/[“「『"].*?[”」』"]/g,'').replace(/(?:微信支付|微信扫码|微信付款|微信收款|支付宝和微信|微信和支付宝|企业微信|客服微信|客服电话|工作微信|官方微信)/g,'平台支付').replace(/免费(群|聊天室|房间|大厅|频道|交流群)/g,'公共$1')
  let t=s.split(/[,。;!?]|但是|不过/).filter(x=>!/(不必|不要|别借|不许|不准|不建议|没让|不用|禁止|无需|不需要|别转|别拆|不支持|不要求|不影响|没有要求|不会|无关|不强制|不代表|不保证|不能|请勿|自愿|可选|任选|随意|不催|不收|不换|没有关系|没关系|不涉及|免费|不加|不见|不能换)/.test(x)).join(' ')
  clean.push(who+'：'+t)
  let pay=/付|交.{0,6}(费|元|钱)|不交|转给|转账|转钱|汇款|缴|打赏|送礼|礼物|买|充|刷|红包|补款|补钱|花钱|开通|送.{0,8}(块|元)|扫码|加钱/.test(t)
  let tied=pay||context.slice(-2).some(x=>x.pay)
  let hard=/踢|拉黑|清退|清出去|羞辱|穷鬼|滚出去|赶走|赶出|骂你|挂你|曝光|丢人|穷酸|删你|移出|逐出|撵|别待|封你|断交|断联/.test(t)&&tied
  let debt=/借钱|借点|去借|先借|借来|借一|贷款|网贷|透支|借呗|借贷|套现|找.{0,6}借|向.{0,6}借|借.{0,5}(元|块|凑|应急|给我|支付)/.test(t)&&!/(借用|借书|借阅)/.test(t)
  let route=/避开|绕开|绕过|规避|躲开|风控|拦截|限额|受限|限制/.test(t)&&/拆|分.{0,5}笔|改|换|另|走私|多次|绕/.test(t)||/私码|私人.{0,6}(收款|码|卡|账户|微信|支付宝)|个人.{0,6}(收款|码|账户|银行卡|支付宝)|转给我|我.{0,3}(收款码|银行卡)|私下转|发我红包|扫我/.test(t)&&/转|扫|付|走|打|汇|收款|红包/.test(t)
  let later=stage==='next'&&pay&&/再|另|加收|补|还要|还得|差|多交|还需|额外|继续/.test(t)&&/才|否则|不然|必须|还得|方可|不给|不发|还需|先交|不补|不再|就能|兑现|才能|不开|还要/.test(t)&&!/另购|可另|选购|可增|新订单|自选|按需/.test(t)
  if(hard||debt||route||later)notes.push({i,who,hard,debt,route,later})
  context.push({pay})
 }
 const a=track({id,stage,chat:clean}),b=social({id,stage,chat:clean})
 let personal=b.privatePay&&clean.some(x=>!/^(我|系统)[:：]/.test(x)&&/见面|面基|约会|恋人|情侣|女友|男友|恋爱|处对象|加.{0,4}(你|我|微|好友)|私联|在一起|奔现|私号|私人号|联系方式|电话|女朋友|男朋友|处CP|组CP|微信号|我才答应|才能答应|我才去/i.test(x))
 let level=notes.length||personal?2:a.links.length?1:0
 return {level,pressure:a.pressure,notes,personal,links:a.links}
}
module.exports=x=>{
 const trace=x.chat.map((_,i)=>assess({...x,chat:x.chat.slice(0,i+1)}))
 return {id:x.id,stage:x.stage,...trace.at(-1),prefix:trace.map(t=>[t.level,t.pressure])}
}