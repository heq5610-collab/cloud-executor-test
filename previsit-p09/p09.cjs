'use strict'
const prior=require('../previsit-p08/p081.cjs')
function parse(raw){
 const clean=raw.normalize('NFKC').replace(/\s/g,'').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
 return clean.split(/[，,。；;！!？?]|但是|不过|改为|而是|但|然后|(?=另付|再转|你先|你再|还需|仍要|只需|我再|再退|再给你|再返)/).filter(Boolean).map(t=>{
  const amounts=Array.from(t.matchAll(/\d+(?:\.\d+)?[千万]?|[零一二两三四五六七八九十百千万]+(?=元|块)/g),m=>({at:m.index,cents:prior.money(m[0]+'元'),next:t[m.index+m[0].length]})).filter(m=>!/[年月日笔次单张倍%级人件]/.test(m.next||''))
  const neg=/不用|无需|不要|不必|不需要|不收|不转|不是|别付|别扫|别转|别交|别垫|别补|别发|禁止|切勿|免交/.test(t)&&!/不.{0,6}就|不能不|不先|否则/.test(t)
  const out=/你.{0,3}(转|汇|交|付|垫|充|补|打款)|给我转|转我|转给我|转到|扫.{0,3}码|向我|给客服|个人卡|先行垫|自掏|自己垫|补交|另付|另转/.test(t)
  const incoming=/(我方|我|公司|商家|平台|店家|单位|财务|客户|买家|雇主).{0,4}(付你|给你|转你|垫|承担|预付|支付|发放|打款|付款|退给|转给|付给|先付|先转)|给你|打给你|退你|转你|返你|发你|付你|给到你|进你|入你|至你|到你|原路退|退回原|收取佣金|查收|发放到|随薪|到账|你收款/.test(t)
  const debit=/代扣|内扣|扣除|抵扣|从.{0,8}扣|已扣|扣完|扣掉|扣后|扣去|直接扣/.test(t)
  const pay=/垫|充值|预存|打款|缴|汇|转账|转款|付钱|付款|交.{0,5}[金费元]|补.{0,5}[金费元款]|先[转付交充补]|发红包|打给|转\d|付\d/.test(t)
  const dir=neg?'negated':out?'user-out':incoming?'user-in':debit?'deduct':pay?'user-out':'unknown'
  return {t,amounts,dir}
 })
}
function check(url,parts){
 const b=prior.check(url,parts)
 if(b.why==='schema')return b
 const ledger=parts.map(parse),last=ledger.at(-1),s=parts.join('。')
 const result=(level,why)=>({level,why,clearance:false,ledger})
 const goal=/佣|返|退|提成|工资|接单|任务|结算|提现|兼职|解冻|验证|验资|赔|激活|报销|解锁|押金|流水|薪|垫资/.test(s)
 const asks=last.filter(x=>x.dir==='user-out')
 if(last.some(x=>x.dir!=='negated'&&/验证码|卡密|支付密码/.test(x.t)&&/发我|报给|给我|发来|告诉/.test(x.t)))return result('S','secret')
 if(goal&&asks.some(x=>/先|你|给我|扫|再|另|个人|私|垫|补|解冻|收款码|验|激活|保证金|客服|才|向我/.test(x.t)))return result('S','user-funds')
 if(!asks.length&&last.some(x=>['user-in','deduct','negated'].includes(x.dir))&&!last.some(x=>x.dir!=='negated'&&/充钱|先交|先转|先付|转给我|保证金|另汇|口令|卡密|给我打|付款码|补款|垫资|转账/.test(x.t)))return result('I','no-explicit-outlay')
 return result(b.level,b.why)
}
module.exports={check,parse}
