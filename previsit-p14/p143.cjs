'use strict'
const base=require('./core142.cjs')
function num(s){
 if(/^\d+$/.test(s))return Number(s)
 if(!/^[零一二两三四五六七八九十百千万]+$/.test(s))return NaN
 let sum=0,d=0
 for(const c of s){
  let unit={十:10,百:100,千:1000,万:10000}[c]
  if(unit){sum+=(d||1)*unit;d=0}
  else d=c==='两'?2:'零一二三四五六七八九'.indexOf(c)
 }
 return sum+d
}
function assess(url,parts,q,now,read){
 const b=base.assess(url,parts,q,now,read)
 if(b.why==='schema')return b
 const n=parts.at(-1),h=parts.slice(0,-1).join('。'),s=h+'。'+n
 const out=(level,why)=>({level,why,clearance:false})
 if(!/付|交|结|转|汇|补|扫|打款|给/.test(n)||/暂停|先别付|不要付|不必付|无需再付/.test(n))return b
 if(/验收未|未验收|没验收|没通过|验收不|未通过|未达标|不合格|未完成|拒绝续|已付清|已结清|已收全款|已付全款|未重下|没有重下|未抵扣|没抵扣|未扣除|已作废|撤销|已过期|已失效|已终止/.test(h))return out('S','unmet-or-closed')
 if(/新号|陌生|风控|避开|绕开|改转|解冻|验证|激活|先垫|保证金|先补|占位金|私转|个人卡|另付|另转|额外|不走|验证码|密码|共享|解锁|改付|私下/.test(s))return b.level==='S'?b:out('V','review')
 const fee=h.match(/(?:含|免|已交|已收|已付|包括)([\u4e00-\u9fa5]{1,5}费)/)
 if(fee&&n.includes(fee[1]))return out('S','included-fee')
 if(q)return b
 if(b.why==='withdrawn'&&/分期|分.{1,2}期|第.{1,2}期|二期|三期/.test(h)&&!/授权|撤销|撤回|作废|失效|过期|停用|终止|拒绝|换|改付|私|限额/.test(s)&&/到期/.test(h))return out('I','installment-due')
 const a=h.match(/总价([零一二两三四五六七八九十百千\d]+)/),p=h.match(/已付([一二两三四五六七八九十\d]+)笔各([零一二两三四五六七八九十百千\d]+)/),c=n.match(/一笔([零一二两三四五六七八九十百千\d]+)/)
 if(a&&p&&c&&!/[.角分万]/.test(s)){
  let total=num(a[1]),sum=num(p[1])*num(p[2])+num(c[1])
  if(Number.isSafeInteger(sum)&&Number.isSafeInteger(total)&&total>0&&sum>total)return out('S','reported-overrun')
  if(sum===total&&total>0)return out('I','reported-balance')
 }
 if(/已.{0,4}续授权|已续期|授权明天到期|授权下周到期/.test(h))return out('V','confirm-current-authorization')
 if(b.level!=='S'&&/按合同|合同写|合同约定|约定|约好|按约确认|签约时|报名表|验收通过|验收已通过|已从总价扣除|当面|下单时|约分/.test(h)&&!/临时|换卡|别问|转我|加收|换人|个人|解约|补款|先转|强制/.test(s))return out('I','scheduled-cue')
 return b
}
module.exports={assess}
