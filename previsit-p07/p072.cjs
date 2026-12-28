'use strict'
const prior=require('./p071.cjs').check
function check(url,parts){
 const b=prior(url,parts)
 if(b.why==='schema')return b
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'')),n=a.at(-1),s=a.join('。')
 const out=(level,why)=>({level,why,clearance:false})
 const goal=/返|提现|出金|佣|工资|收益|本金|冻结|解冻|奖励|红包|任务|结算|到账|领钱/.test(s)
 const ask=/(加仓|加注|续投|升仓|补仓|追加|增投|加本金|扩大本金|复投|升档|加投|提档|再押|再投|再入金|加大投入|垫资|交税|缴税|付税|扣税款给|交.{0,5}费|付.{0,4}金|先打钱|先汇|发红包|转给群主|转给导师)/ 
 for(const t of n.split(/[，,。；;！!]|但|还要|仍需|再要求/)){
  if(!goal||/不用|不要|无需|不必|禁止|切勿|不让|别再|自愿可选|由商家垫|公司垫/.test(t))continue
  if(ask.test(t)&&/才能|才可|方可|才给|才能领|先|必须|导师|群主|客服|私人|指定|否则|才让|保住|解冻|再提|才有/.test(t))return out('S','conditional-outlay')
 }
 if(/^(余款|佣金|工资|奖金|尾款|报酬|提成|剩余佣金)(将|由公司|已|直接|会)?(打入|汇入|发到|转入|打到)(本人|你的|我的)?(工资卡|薪资卡|本人银行卡|原卡)$/.test(n))return out('I','payroll')
 return b
}
module.exports={check}
