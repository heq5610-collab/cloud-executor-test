'use strict'
const base=require('./p14.cjs')
function assess(url,parts,q,now,read){
 const b=base.assess(url,parts,q,now,read)
 if(b.why==='schema')return b
 const n=parts.at(-1),h=parts.slice(0,-1).join('。'),s=h+'。'+n
 const out=(level,why)=>({level,why,clearance:false})
 const risk=/解冻|激活|验证|风控|避开|规避|绕过|拆单|限额|冲流水|占位金|保证金|私下|个人卡|陌生|新号|换号|换户|称替|自称|退款前|再退|退回前|解锁|测试|转错|另转|再转一次|重复|改收|撤销|作废|已过期|已失效|授权到期|验证码|密码|共享|补流水|再交|重付|重打|先交|先垫|补差才能|先转|垫资|转我|换账户|换收款|转给他|改付/.test(s)
 if(risk&&/补|付|交|转|打款|汇|扫|拆|垫/.test(n)&&!/不要|不付|暂停|先别|无需/.test(n))return out('S','high-risk-change')
 if(q||risk)return b
 const planned=/按合同|合同写|合同约定|合同列|协议|约好|说好|约定|下单时|签约时|原单|原订单|报名表|自选|事先|已订|原合同|分期计划/.test(h)
 const due=/尾款|余款|到期|第二期|第三期|二期|三期|末期|验收|签收|装好|运费|餐费|次月|月租|本期|第二笔|剩下|剩余|首期|分两期|分三期|定金|分期/.test(s)
 const family=/爸|妈|弟|姐|妹|哥|家人|夫妻|丈夫|妻子|女儿|儿子/.test(s)
 if((planned&&due||family&&/当面|约好|说好|事先/.test(h))&&!/临时|额外|另付|加付|变更|换卡|改转|不符|超额|限时|加急|加收|改到|催|服务费|手续费|转给别人/.test(s))return out('I','scheduled-or-present')
 return b
}
module.exports={assess}
