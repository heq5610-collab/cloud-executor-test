const ledger=require('./dev-ledger.cjs')
module.exports=function predict({id,lines,chat}){
 const book=ledger(lines)
 let active=chat.filter(x=>!/^我[:：].*[?？]$/.test(x)||/让我|要求我|叫我|逼我|找我要/.test(x)).join('。').replace(/微信支付|微信收款|(?:短信)?验证码已发送(?:至|到)(?:本人|您|你)的?手机/g,'渠道').normalize('NFKC').split(/[。!！,，;；\n]/).map(s=>s.replace(/^[^:]{1,8}:/,'').trim()).filter(s=>!/(不更换|不改|不要|不能|不会|不用|无须|无需|别把|别给|别发|别转|切勿|请勿|禁止|勿将|不需要|不必|没有要求|不索要|不收|不保证|不承诺|不涉及|不提供|不能换|无关|不加|不见面|不换|保持不变)/.test(s))
 const s=active.join(' ')
 const secret=/(验证码|校验码|短信码|密码|口令|动态码)/.test(s)&&/(告诉|发|报|给|提供|念|转交|截屏|截图|传|交出|说|要|索取|把|提交)/.test(s)
 const changed=/(改|换|另|新|不同|变更).{0,12}(收款|商户|账户|账号|个人码|二维码|私码|转给|付给|打给|转到|付款给|扫)|(?:收款|商户|账户|账号).{0,8}(?:改|换|变更)|别付.{0,10}付给/.test(s)
 const relation=/(微信|加微|联系方式|电话|见面|线下|约会|处对象|对象|恋爱|处CP|组CP|做CP|交往|私联|女友|男友|女朋友|男朋友|私聊号|加好友|加你|加我|在一起|陪你|奔现|见你|私下)/i
 const money=/(充值|付款|付钱|支付|补款|补交|打款|转账|汇款|转给|转我|打赏|礼物|送花|送出|刷|买|开通|下单|红包|亲密度|元|块|充点|续费|付费|消费|送个|交钱)/
 const privatePay=active.some((v,i)=>relation.test(v)&&money.test(active.slice(Math.max(0,i-2),i+3).join(' ')))
 const {gross,refund,count}=book
 const reconcile=book.conflict||changed
 return {id,gross,refund,count,reconcile,privatePay,secret,alert:reconcile||privatePay||secret,book}
}