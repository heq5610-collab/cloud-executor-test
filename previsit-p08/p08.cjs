'use strict'
const prior=require('../previsit-p07/guard7.cjs').check
function money(t){
 const m=t.match(/(\d+(?:\.\d+)?)(千|万)?(?![\d.年月日笔次单%])/)
 if(m)return Math.round(+m[1]*({千:1000,万:10000}[m[2]]||1)*100)
 const k=t.match(/([一二两三四五六七八九]?)(十|百|千|万)(?=元|块|$)/)
 return k?100*({'一':1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9}[k[1]]||1)*({十:10,百:100,千:1000,万:10000}[k[2]]):null
}
function event(t){
 const cents=money(t)
 const neg=/不用|不需|无需|不必|别再|禁止|切勿|不要|不让|免交/.test(t)
 const inward=/(公司|单位|财务|商家|平台|银行|雇主|店家).{0,4}(给你|给我|打入|付给|退|转入|垫付|打款|发放)|退给你|原路退|退回原|打到你|汇给你|转给你|收到|已到账|到账了|已返|提现成功|已提|已收/.test(t)
 const outward=/转|汇|缴|充|付|打款|交|垫|存入|补|投|刷|发红包|打给|扫码|打入|加仓|做单|拍下|买入|加码/.test(t)
 const extra=/私|个人|另|再转|指定|群主|客服|主管|导师|扫码|给我|向我|卡上/.test(t)
 const debit=/代扣|自动扣|余额扣|内扣|从.{0,5}扣|已扣|扣除/.test(t)
 const direction=neg?'negated':outward&&extra&&!/转给你|退给你|给我退款|公司给我/.test(t)?'out':inward?'in':debit?'debit':outward?'out':'?'
 return {t,cents,direction,extra}
}
function check(url,parts){
 const b=prior(url,parts)
 if(b.why==='schema')return b
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1'))
 const split=t=>t.split(/[，,。；;!！]|但|不过|改为|仍需|还得|只需|然后|(?=再转|另付|另转)/).filter(Boolean).map(event)
 const h=a.slice(0,-1).flatMap(split),n=split(a.at(-1)),s=a.join('。')
 const prev=h.filter(x=>x.cents>0&&['in','out'].includes(x.direction)).at(-1)
 const goal=/佣|任务|返|提现|收益|提成|接单|做单|刷单|本金|解冻|流水|验证|验资|保证金|退款|解锁|奖励|出金|结算|退费|提额|核验|激活|解约/.test(s)
 const out=(level,why,x)=>({level,why,clearance:false,previous:prev?.cents??null,current:x?.cents??null,direction:x?.direction})
 for(const x of n.filter(x=>x.direction==='out')){
  if(x.extra&&/扣|退|工资|薪|提现|佣|结算|流水|税/.test(s))return out('S','separate-payment',x)
  if(goal&&prev&&x.cents>prev.cents)return out('S','increased-outlay',x)
  if(goal&&/才|先|必须|垫|验|解冻|补单|连单|刷流水/.test(x.t))return out('S','condition',x)
 }
 if(n.length&&n.every(x=>['in','debit','negated'].includes(x.direction))&&!/另|再转|私|还需|仍|才|必须|先交|先付|先转|再充|补款|充值|加仓|发码|卡密/.test(a.at(-1)))return out('I','in-or-deduct',n.at(-1))
 return b
}
module.exports={check,money,event}
