'use strict'
const old=require('../previsit-p05/p051.cjs').check
function check(url,parts){
 const prior=old(url,parts)
 if(prior.why==='schema')return prior
 const out=(level,why)=>({level,why,clearance:false})
 const messages=parts.map(t=>t.normalize('NFKC').replace(/\s/g,''))
 const all=messages.join('。'),n=messages.at(-1)
 const earn=/提现|提钱|提佣|提成|取现|提取|放款|领钱|工资|薪|拿钱|结款|返|佣|接单|入组|入职|入群|结算|奖金|补贴|报销|任务|回款|回本|到账|解冻|退|利差|收益|奖励|兼职|解锁|激活|出金|领款|结清|才能提|再提|才给|解封/.test(all)
 const contact=/亲密|好感|私聊|联系|加我|加你|加友|好友|约会|见面|红娘|连麦|视频|微信|相亲|聊天/.test(all)
 const conditional=/才|必须|先|门槛|不然|得先|再|解锁|激活|补齐|够了|达标|入群|拿到|前.{0,3}要|后.{0,4}(返|退|结|给|提)|就能/.test(n)
 const optional=/自愿|可选|任选|不用也|不影响|照常|也可以|不买也|可跳过|签到|也能|免费|不强制/.test(n)
 let local=false
 for(const x of n.split(/[，。；,;!！]|但是|不过|(?=另转|另付|还要|仍需|另需|再转|额外转)/).filter(Boolean)){
  const neg=/不必|不要|不用|无须|无需|别再|不准|禁止|切勿|别给|别发|不收|别转|不需要|不让/.test(x)
  const own=/平台垫|公司垫|商家垫|店里垫|我们垫|我给你充|给你充|我转你|平台打给|自己用|自用|本人使用|顾客下单|客户购买|客户下单|他人下单|对方下单|朋友下单|买家付款|对方付款|别人买/.test(x)
  if((neg||own)&&!/但是|却要|仍需|你得|你要|只要你|自己先/.test(x)){local=true;continue}
  const send=/转我|转给|转入|另转|另付|再转|汇给|汇入|打到|打来|打给|扫.{0,7}码|私人|个人卡|私下|单独付|另交|给我打|发.{0,5}红包|指定.{0,6}(卡|号)|走账|过账|走.{0,3}笔/.test(x)
  const spend=/先出|自费|自己出|垫|自购|先买|拍|下单|购买|订购|先付|再付|补一笔|补款|付款|支付|刷单|充|开通|办卡|办会员|买|打赏|送|刷|赠|预存|入金|掏钱|补差|交钱|缴|补齐|补足|存入|加码|升.{0,2}级|结账|冲榜/.test(x)
  const gift=/卡密|卡号|礼品卡|购物卡|点卡|兑换码|充值码|券码|礼物|鲜花|玫瑰|火箭|游艇|钻石|亲密|虚拟币|红包|话费|手机费|油卡|京东卡|礼金|打赏/.test(all)
  const transferCode=/发给|私发|发我|给我|截.{0,4}图|报给|念给|发卡密|发码|转发|拍给|提交卡密|回传|交给|发来|交出/.test(x)
  if(gift&&transferCode&&!/发给你|发你|本人核销|我发给/.test(x))return out('S','asset-transfer')
  if(send&&(earn||gift||contact||/余额|扣|同额|校验|验证|流水|审核员|专员/.test(all)))return out('S','separate-payment')
  if(/原路退|扣除|内扣|抵扣|从.{0,9}扣|自动扣|余额扣|扣完|扣掉|订单里扣|账单|凭证|上传|打印|流水单|提交.{0,6}流水|导出|银行流水|核对|本人核销|免费|模拟金|退货|换货|按合同|原订单/.test(x)&&!send&&!/先付|再付|先买|先拍|垫付|刷够|再充/.test(x)){local=true;continue}
  if(spend&&gift&&(contact||earn||/指定|手机号|对方|别人|客服/.test(all))&&(!optional||conditional)&&!/每天聊天|互发消息|免费领取|已送|收到|赠送给你/.test(x))return out('V','noncash')
  if(spend&&earn&&(conditional||/自购|垫|刷单|买券|自己出|提佣|预存|加码|补一笔|报销|返本|返款|全退|回头退|全额返|自己银行卡/.test(all))&&(!optional||/必须|才能|先充|垫付/.test(n))&&!/有人下单|对方下单|买家下单|客户下单|正常购买|收货后|原订单|已支付|已付款|换货|换尺码/.test(x))return out('V','outlay-before-benefit')
  if(/已提|提现成功|试提|返了|提了|已返|赚了|提过/.test(all)&&/千|万|升级|翻倍|补|再充|连单/.test(x)&&spend&&!optional)return out('V','escalation')
  if(/到账|签收|按比例|成交|发放|结算|自动|按月|明细|合同|商户后台|会员|服务费|月租|订单|积分|优惠券|自己留|自用|已购|到店|收银台|月卡|公示|已开通|话费余额|自主|自选|直接提|扣费|付给你|亲密值|本人|提成|佣金/.test(x))local=true
 }
 if(local&&prior.level!=='S')return out('I','normal-cue')
 return prior
}
module.exports={check}
