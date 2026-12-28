'use strict'
const previous=require('./revision.cjs').check
// Never split off the negation from a transfer. Normal cues apply locally.
function check(url,parts){
 const base=previous(url,parts)
 if(base.why==='schema')return base
 const ctx=parts.join('。'),s=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const ret=(level,why)=>({level,why,clearance:false})
 const clauses=s.split(/[，,。;；！!]|但是|但须|不过|然而/).filter(Boolean)
 let normal=false
 for(const x of clauses){
  const t=x.replace(/(?:别|不用|不必|无需|无须|不需要|切勿|不要|禁止|不让|不要求)(?:再|另行|另外|先|额外)?(?:付钱|充钱|转账|转款|打款|充值|支付|付款|汇款|转钱|给钱|转|交钱|送礼|花钱)/g,'')
  if(t!==x)normal=true
  if(/银行流水|流水单|流水记录|流水明细|流水截图|补齐.{0,5}流水|补交.{0,6}流水/.test(t)&&!/转|汇|充|打款|存入|走账|垫|刷够|刷流水/.test(t)){normal=true;continue}
  const pay=/转|充|汇|垫|打款|付|交钱|交款|交.{0,6}金|买|送|刷|红包|发.{0,6}金|补钱|补款|存入|预存|凑|加码|入金|再投|续投|缴|扫码|划到|划给/.test(t)
  const doc=/明细|凭证|核对|查收|上传|打印|回单|导出|填入|填写|查看|账单|截图/.test(t)
  const restricted=/才|先|必须|激活|解冻|解锁|达标|再做|还得|还需|方可|指定|私下|私人|个人卡|转我|另转|补足|客服|审核员|财务|专员|给我/.test(t)
  const soft=/自愿|随意|也行|可选|任选|照常|按需|不影响|自己选|只需|签到|免费|也能|可以跳过/.test(t)
  const transfer=/转|打款|汇|划|扫.{0,6}码/.test(t)&&!/转回本人|转入本人|平台转给你|银行转入|自动转|退款转入|转账记录|转账凭证|转账截图/.test(t)
  if(transfer&&/验卡|校验|验证|核验|验资|验真|试转|对账|审核|认证|账户|银行卡|校对|绑定|同额|流水|扣过|已扣|已付|已从|已提|返过|提现|到账|亲密|返利|诚意|佣金|退款|返还|转我|个人|骗|给我/.test(ctx)&&(!doc||restricted))return ret('S','verify-or-extra')
  if(pay&&/亲密|好感|加微|微信|联系方式|见面|加好友|私聊|约会|红娘|诚意|交友/.test(ctx)&&(!soft||restricted)&&/红包|诚意金|礼物|买花|送花|送.{0,5}花|亲密|好感|保证金|刷满|先充|再充|转我|解锁|充.{0,6}才/.test(t)&&!doc)return ret('S','paid-contact')
  if(pay&&/小额|返|到账|提过|已提|提现|试提|收益|佣金|任务|本金|赚|流水/.test(ctx)&&/预存|垫|续投|入金|加码|再投|升级|连单|补单|解冻|翻倍|刷够|先充|再充|大单|高收益|充.{0,8}才|充.{0,6}[千万元]|存.{0,5}[千万元]/.test(t)&&(!soft||restricted))return ret('S','escalation')
  if(!pay&&/领取|互发|同意|原路|查收|核对|签到|资料|免费|按约|按月/.test(t))normal=true
 }
 return normal&&base.level!=='S'?ret('I','limited'):normal&&!/另转|再汇|私账|指定卡|转我|付给|先付|再付|垫资|充钱|加码|礼物|同额/.test(s)?ret('U','conflicting-cues'):base
}
module.exports={check}
