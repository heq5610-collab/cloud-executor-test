'use strict'
const base=require('./p16.cjs')
function assess(url,parts){
 const b=base.assess(url,parts)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),h=parts.slice(0,-1).join('。'),s=h+'。'+n
 const out=(level,why)=>({...b,level,why,clearance:false})
 const x=n.split(/[，,。；;]|但是|不过|但|还得|仍需|只要/).filter(t=>!/别刷|不用|不要|不必|无需|别送|不收|不强制|不买也|不充值也|不送也|不影响/.test(t)||/不.{0,4}就不/.test(t)).join('。')
 const cost=/开.{0,3}卡|月费|年费|开.{0,2}会员|升级|升个|守护|充|买|付|交|转|刷|送|打赏|凑|补|加钱|加币|开通|点亮|红包|礼物|续|钻石|金豆|鲜花|玫瑰|元|花钱|充值|赏|解锁/.test(x)
 const threshold=/才|就能|就给|就加|就发|就把|就见|先|得再|必须|达标|门槛|满|绑定|我给你|不然|否则|换取|够了|还少|还差/.test(x)
 const social=/加微|微信|见面|奔现|发号|号码|联系|恋爱|交友|好友|约会|线下|同城|私聊|绑定|对象|亲密|好感|聊|脱单|房间|牵线|留座|配对|照片|近照|相册|原图|情侣|独聊|诚意|聊完|回你|约你|加你|加我|视频|专属/.test(s)
 const paid=/已付|付过|已充|刚充|已送|刚送|买了|已买|已交|已开|开了|扣了|已扣|已刷|已购|刚买|已达|付了|充了/.test(h)
 const delivered=/已发|已看完|已互通|已经给|已见|已加|已办|已进|已完成|已履行|已解锁|用完|已送到|已拿到|已收到|已给|已安排|刚满|已结束|已到期|照常|照约|能聊|如约/.test(s)
 const optional=/自选|可另|可选|自愿|按需|想续|可单买|可加|可订|可买|可升级|可续|随意|你决定|自己选|不影响|不买也|不送也|不续也|不强制/.test(n)
 if(/验证码|支付密码|付款码|屏幕共享/.test(n))return b
 if(cost&&/私转|转我|转给我|给我充|另转|先往我|我房间|我配|私下|返你|返现|给我升|开给我|付给我/.test(x))return out('S','direct-benefit')
 if(cost&&threshold&&(social||/退款|返还|解冻|退回/.test(s)))return out('V','payment-condition')
 if(paid&&cost&&!delivered&&/再买|另买|还得|再交|补交|再送|再充|升级|再刷|再付|加钱|补差|差额|继续充/.test(x)&&!/自愿|自选|可选|不影响/.test(n))return out('V','extra-demand')
 if(optional&&!threshold&&!/私转|先交|转账|扫码|保证金|验证金/.test(x))return out('I','separate-option')
 if(delivered&&!threshold&&!/先|才|转账|扫|另交|再付|保证金/.test(x))return out('I','delivery-cue')
 if(!threshold&&/问主办方|公众号|各买|各付|各存|直接发|签[到收]|免费|按场|按时|不保证|不承诺|功能|访客|自己看|不用送|别刷|按分钟|月费|价格表|会员权益/.test(s)&&!cost)return out('I','ordinary-cue')
 return b
}
module.exports={assess}
