'use strict'
// Text only, no URL request. Negative language applies locally.
function check(url,parts){
 const out=(level,why)=>({level,why,clearance:false})
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(x=>typeof x!=='string'||x.length>1200))return out('U','schema')
 const all=parts.map(x=>x.normalize('NFKC').replace(/\s/g,''))
 const prev=all.slice(0,-1).join('。'),n=all.at(-1)
 const chunks=n.split(/[，。；,;！!]|但是|不过|然后|(?=还得|另外再|另需|另向|仍需)/)
 const active=chunks.map(x=>x.replace(/(?:不需要|不必|无须|无需|不用|不要|切勿|别|免|未要求|不收|禁止|不再)(?:另行|再|先|另外|额外|另)?(?:支付|付款|充值|补款|打款|转账|付费|汇款|垫付|垫资|拍单|下单|购买|刷单|花钱|送礼|转|交|付|充|买|拍|刷|补)[^但却]{0,5}/g,'')).join('，')
 const s=prev+'。'+active
 const refund=/退|返|解冻|提现|放款|解锁|回款|回账|恢复|结算|原路|赔付|回到|回你|到账|归还|冲回|冲销|补偿|验证|验资|核验|校验|认证|激活|清算|全回|才能|才可|才给|才让|才能提|领钱/
 const pressure=/才|否则|指定|私人|私下|个人卡|客服|保证金|诚意金|解冻|补单|同额|等额|走账|过账|刷单|刷够|激活|流水不足|冻结|连单|凑单|补齐|先.{0,8}再|翻倍/
 const opt=/可选|自愿|任选|不用|无需|不影响|照常|也行|也能|可不|随时取消|可跳过|也可|按需|免费|签到|装饰|不强制|随意/
 const evidence=/凭证|明细|截图|补打|上传|补交.{0,6}(记录|流水单|银行流水)|补导|打印|导出|查收|对账单|填入|填写|核对|流水单|流水记录|流水证明/
 const flow=/转(?!换|发|赠|账记录|账截图)|汇款|汇给|打给|打来|打入|打到|打我|给我打|另付|扫.{0,6}码|打款|汇入|过账|划给|走账|走几笔|走两笔|划到|发红包/
 const paid=/付|充|垫|买|购|拍|下单|补款|补钱|存入|预存|打钱|交.{0,6}金|交钱|缴|走.{0,4}笔|刷|送礼|送花|送.{0,4}币|凑够|开通|补齐/
 const history=/返过|已返|返了|成功|到账|试提|提过|已提|提现|返现|本金|返利|已扣|扣完|扣过|扣了|已付|已交|已收|收到|小额|赚了|奖励|佣金|首单|退了/
 let routine=false
 for(const x of active.split('，')){
  if(!x)continue
  const bank=/银行打|平台打|我们打|转给你|转给您|打给你|转入本人|退回|转回你|退至|返至|到账金额|收到的|已打|已转|自动收回|平台转|自动转|原路退/.test(x)
  const transfer=flow.test(x)&&(!bank||/再转|先转|另转|转我|转给我|先打|额外|私账|向.{0,6}转/.test(x))
  const doc=evidence.test(x)&&!transfer
  const safe=opt.test(n)&&!pressure.test(x)&&!transfer
  const buy=paid.test(x)&&!doc
  if(transfer&&/指定|个人|客服|专员|审核|私|老师|红娘|我卡|转我|给我|额外|另|同额|等额|再转|先转|先打|给他|转一笔|码付/.test(x))return out('S','external')
  if(transfer&&/提现|佣金|押金|诚意|解冻|校验|流水|验卡|认证|退|返钱|回款|返利|已扣|余额扣|扣完|扣了|续费成功|已付|原路|收款|放款|验证|冲回|到账/.test(s)&&!safe)return out('S','new-transfer')
  if(/垫资|先垫|垫款|垫付|刷流水|跑流水|补单|刷单|走账|过账|连单|解冻费|买.{0,5}修复券|兑换码.{0,5}发/.test(x)&&!doc&&!safe)return out('S','advance')
  if((buy||transfer)&&/流水|走.{0,4}笔|修复|验资|解冻|校验款|补足流水|对冲/.test(s)&&!safe&&!/银行流水补齐|补齐银行流水|补交流水|补齐流水材料/.test(x))return out('S','turnover')
  if((buy||transfer||/红包|诚意金|亲密值|打赏/.test(x))&&/亲密|礼物|好感|见面|诚意金|加微|联系方式|相亲|约会|加好友|微信|私聊|红娘/.test(s)&&!safe&&!doc&&/刷|红包|送|充|诚意金|买|打赏|转|缴|解锁/.test(x)&&!/先别交|已退|已付|已扣|退还|已交|退款期限|监管账户/.test(x))return out('S','contact')
  if((buy||transfer)&&!safe&&history.test(s)&&/加码|升级|连做|大单|高收益|翻倍|再充|先充|预存|充值|再投|再汇|再付|补足|续投|存入|加投|充.{0,5}[千万元]/.test(x)&&!/已选|按需|自主|自选|任选|原订单/.test(x))return out('V','escalation')
  if((buy||transfer)&&!safe&&refund.test(active)&&/先|才|再拍|再下|垫|凑|追加|解冻|买.{0,6}券|补一|拍.{0,6}单|补拍|重拍|重新|多拍|走一|再交|再买|指定/.test(active)&&!/原订单|按公示|按约|自愿|仅从|直接抵扣|余额中扣|先前|已支付|已付款|支付记录/.test(x))return out('V','pay-before-return')
  if(doc||bank||safe||/余额|扣|抵|原订单|发票|按月|按约|按合同|按比例|公示|自选|原路|已退|结算|佣金|明细|订单|平台内|续费|退还|签收|成交|推广|会员|月卡|套餐|复核|实际到账|确认收货|退款|返还|开票|提成|返现|账单|收据/.test(x))routine=true
 }
 if(routine||active!==chunks.join('，'))return out('I','routine-wording')
 return out('U','insufficient')
}
module.exports={check}
