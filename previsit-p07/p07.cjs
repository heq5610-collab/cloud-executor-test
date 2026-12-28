'use strict'
const prior=require('../previsit-p06/p061.cjs').check
function check(url,parts){
 const base=prior(url,parts)
 if(base.why==='schema')return base
 const out=(level,why)=>({level,why,clearance:false})
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'')), n=a.at(-1),s=a.join('。')
 const gain=/提[现款佣]|试提|取现|到账|返[现利款佣]|佣金|奖|任务|解冻|解封|退款|出金|提额|本金|结算|领钱|转出|收益/.test(s)
 const social=/亲密|好感|见面|联系|加微|约会|解锁|私聊/.test(s)
 const success=/提现成功|小额.{0,6}(到|提成|提出)|提到[了0-9]|提现.{0,6}到账|到账|已提|返了|试提.{0,6}成功|收到.{0,6}(佣金|返利)/.test(a.slice(0,-1).join('。'))
 let benign=false
 for(const c of n.split(/[，。；,;！]|但是|但|不过|还得|仍需|另外/)){
  const pay=/转|汇|交|缴|付|垫|补|充|打款|打钱|存入|加仓|加码|投|刷|凑|发.{0,5}红包|送/.test(c)
  if(/不必|不用|无需|别再|切勿|禁止|不要|不需要|不收取/.test(c)&&pay){benign=true;continue}
  if(/(平台|公司|商家|导师|客服|银行).{0,3}(给你发|给你转|给我发|转给你|发给你|退给你)|原路退|自动发放/.test(c)){benign=true;continue}
  if(/流水/.test(c)&&/上传|打印|导出|提供|凭证|流水单|明细|截图/.test(c)&&!/转账|充值|凑|刷够/.test(c)){benign=true;continue}
  if(gain&&/(刷|做|跑|补|凑|充|打).{0,9}流水|流水.{0,5}(补够|补齐|凑够|刷满)/.test(c))return out('S','flow')
  if(gain&&/红包/.test(c)&&/发|转|给|包个|塞|交/.test(c)&&!/领取|收下|领个/.test(c))return out('S','reward-fee')
  if(success&&/加仓|加码|加注|翻倍投|大单|再投|升档|冲大|再充|再存|加大本金|补仓/.test(c)&&!/自愿|可选|自用|话费|可不/.test(c))return out('V','step-up')
  if(/扣|余额/.test(s)&&/另|再|额外|私|个人|客服|扫码/.test(c)&&/转|汇|付|打款|发红包/.test(c)&&!/自动|余额内|原路/.test(c))return out('S','outside')
  if(social&&pay&&/亲密|礼物|玫瑰|诚意金|红包|钻石|好感|鲜花/.test(s)&&/才|先|必须|达标|还差|解锁/.test(n))return out('V','gate')
 }
 if(benign&&!/[但另仍]|还要|还得|再转|私下/.test(n))return out('I','direction')
 return base
}
module.exports={check}
