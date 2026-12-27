'use strict'
// P02 independent pre-visit cue detector. No DNS, no request, no URL retention.
function triage(raw){
 const out=(level,reason)=>({level,reason,clearance:false})
 if(typeof raw!=='string'||raw.length>2048||/[\s\\\x00-\x1f\x7f]/.test(raw))return out('U','format')
 const m=raw.match(/^(?:https?:\/\/)?([^/?#]+)(.*)$/i)
 if(!m)return out('U','syntax')
 if(m[1].includes('@'))return out('V','userinfo')
 if(!/^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}(?::(?:80|443))?$/i.test(m[1]))return out('U','unsupported')
 let s
 try{s=decodeURIComponent(m[2]).normalize('NFKC').toLowerCase().replace(/[-_\/?&=+#.]/g,'')}catch{return out('U','encoding')}
 const hit=r=>r.test(s)
 const terms=decodeURIComponent(m[2]).normalize('NFKC').toLowerCase()
 const walletOnly=hit(/余额抵扣|从余额扣|余额中扣|自动抵扣|到账时扣|从佣金扣|deductfrombalance|netpayout/)
 const extra=hit(/先付|另付|补款|预付|转账|充值|解冻|垫|转入|预存|保证金|认证金|补交|另缴|先交|私账/)
 const english=/(?:^|[^a-z])(?:pay|payment|prepay|fee|gift|transfer)(?:$|[^a-z])/.test(terms)
 const money=english||hit(/支付|付款|先付|付费|转账|转款|补款|充值|缴费|入金|垫付|打款|买币|购币|送礼|刷礼|送花|礼物|保证金|押金|认证费|手续费|解冻费|汇款|deposit|topup|recharge|remit|buycoins|预存|补差|先交|另付|先缴|认证金|先充|入款/)
 const reward=hit(/返现|返点|返佣|佣金|返利|刷单|任务|垫资|做单|抢单|commission|日返|返还条件|再充|连充|连单|补单|倍返|返本|返倍|回报率|rebate|cashback|task|bonus/)
 const lift=hit(/提现|解冻|修复|解封|退款|返款|验证资金|资金验证|withdraw|unfreeze|unlockfund|refund|verifyfund|repair/)
 const contact=hit(/见面|约会|加微|联系方式|微信号|解锁微信|私联|线下|meet|contact|wechat|unlockchat|dateunlock/)
 const advice=hit(/反诈|防骗|风险提示|举报|无需|不要|警惕|无需支付|help|antifraud|safety|warning|faq|report/)
 if(advice)return out('U','context')
 if(walletOnly&&!extra)return out('I','balance-deduction')
 if(money&&(reward||lift||contact))return out('S','conditional-payment')
 if(hit(/连单|补单|刷单|垫资|保证金|认证费|解冻费|解冻|私账|个人收款|资金验证|垫付|试转|unfreeze|verifyfund|prepay|unlockcontact/))return out('V','review')
 if(reward&&lift)return out('V','reward-withdraw')
 if(hit(/月卡|季卡|票价|好友首购|最低佣金|结算周期|账期|年卡|会员|套餐|续费|订阅|订单|账单|发票|原路退|推广中心|明细|记录|规则|价格|公示|membership|subscription|subscribe|invoice|history|pricing|statement|receipt|records|policy|orders/))return out('I','routine-wording')
 return out('U','insufficient')
}
module.exports={triage}
