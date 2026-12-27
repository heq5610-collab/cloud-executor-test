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
 const money=hit(/支付|付款|先付|付费|转账|转款|补款|充值|缴费|入金|垫付|打款|买币|购币|送礼|刷礼|送花|礼物|保证金|押金|认证费|手续费|解冻费|汇款|deposit|topup|recharge|pay|remit|gift|fee|buycoins|transfer|prepay/)
 const reward=hit(/返现|返点|返佣|佣金|返利|刷单|任务|垫资|做单|抢单|commission|rebate|cashback|task|bonus/)
 const lift=hit(/提现|解冻|修复|解封|退款|返款|验证资金|资金验证|withdraw|unfreeze|unlockfund|refund|verifyfund|repair/)
 const contact=hit(/见面|约会|加微|联系方式|微信号|解锁微信|私联|线下|meet|contact|wechat|unlockchat|dateunlock/)
 const advice=hit(/反诈|防骗|风险提示|举报|无需|不要|警惕|无需支付|help|antifraud|safety|warning|faq|report/)
 if(advice)return out('U','context')
 if(money&&(reward||lift||contact))return out('S','conditional-payment')
 if(hit(/连单|补单|刷单|垫资|保证金|认证费|解冻费|解冻|私账|个人收款|资金验证|垫付|试转|unfreeze|verifyfund|prepay|unlockcontact/))return out('V','review')
 if(reward&&lift)return out('V','reward-withdraw')
 if(hit(/会员|套餐|续费|订阅|订单|账单|发票|原路退|推广中心|明细|记录|规则|价格|公示|membership|subscription|subscribe|invoice|history|pricing|statement|receipt|records|policy|orders/))return out('I','routine-wording')
 return out('U','insufficient')
}
module.exports={triage}
