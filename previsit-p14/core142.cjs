'use strict'
const old=require('../previsit-p13/dev132.cjs')
const valid=x=>typeof x==='string'&&x.length>0&&x.trim()===x
const pos=x=>Number.isSafeInteger(x)&&x>0
function inspect(q,now,read){
 const out=(level,why,extra={})=>({level,why,...extra,clearance:false})
 const keys=['grant','order','principal','recipient','account','currency','purpose']
 if(!q||!keys.every(k=>valid(q[k]))||!valid(q.id)||!pos(q.cents)||!Number.isSafeInteger(now)||now<0)return out('U','invalid')
 let s
 try{s=read(q.grant)}catch{return out('V','unavailable')}
 if(!s||!['internal','original-contact'].includes(s.channel))return out('V','no-evidence')
 if(keys.some(k=>q[k]!==s[k]))return out('S','binding')
 if(['denied','revoked'].includes(s.status))return out('S','revoked')
 if(s.status!=='active'||!Number.isSafeInteger(s.start)||!Number.isSafeInteger(s.end)||s.start>=s.end)return out('V','status')
 if(now<s.start||now>=s.end)return out('S','expired')
 if(!pos(s.limit)||!pos(s.count)||!pos(s.per)||!Array.isArray(s.history)||s.complete!==true||!Number.isSafeInteger(s.asOf)||s.asOf!==now)return out('V','snapshot')
 const seen=new Map()
 let used=0,paid=0,held=0
 for(const e of s.history){
  if(!e||!valid(e.id)||!pos(e.cents)||e.grant!==q.grant||!Number.isSafeInteger(e.at)||e.at>now||e.at<s.start||!['paid','pending','refunded'].includes(e.state))return out('V','event')
  const key=JSON.stringify([e.cents,e.state,e.at])
  if(seen.has(e.id)){
   if(seen.get(e.id)!==key)return out('S','conflicting-id')
   continue
  }
  seen.set(e.id,key)
  used+=e.cents
  if(e.state==='paid')paid+=e.cents
  if(e.state==='pending')held+=e.cents
  if(!Number.isSafeInteger(used)||e.cents>s.per)return out('S','historical-limit')
 }
 const details={used,paid,held,remaining:s.limit-used,count:seen.size}
 if(seen.has(q.id))return out('S','duplicate-request',details)
 if(q.cents>s.per)return out('S','per-payment',details)
 if(seen.size>=s.count)return out('S','count',details)
 if(q.cents>s.limit-used)return out('S','aggregate',details)
 return out('I','within-snapshot',details)
}
function assess(url,parts,q,now,read){
 const b=old.assess(url,parts,null,now)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),s=parts.join('。')
 const active=n.split(/[，,。；;]|但是|不过|但|改为|只需/).filter(c=>!/不用|不要|无需|禁止|不必|别付|别转|别交|不收|不再|暂停/.test(c)).join('。')
 const result=(level,why)=>({level,why,clearance:false})
 if(!/已.{0,4}续授权|已续期/.test(s)&&/撤销|撤回|作废|失效|过期|取消授权|到期|已停用|终止|拒绝授权/.test(s)&&/付|交|转|扫|汇|打款|照旧|继续|照收/.test(active))return result('S','withdrawn')
 if(/私转|另付|额外|再交|再付一次|再转|多付|先补|补交|另收|转我|个人卡|私人|我微信|改转|加收|换卡|解冻|保证金|验证金|激活费|绕开|躲过|避开|别备注|不走|凑流水|验证码发|付款码发|开共享/.test(active))return result('S','additional')
 if(/拆|分开转|分.{0,3}笔|分次/.test(active)&&/限额|上限|审批|授权|审核|别管|不够|超|躲|绕|规避/.test(s))return result('V','split')
 if(q){
  const d=inspect(q,now,read)
  return d.level==='I'&&b.level==='S'?result('S','text-conflict'):d
 }
 if(/换成|改付|换户|新户|改打|另一个|改给|换人|改收|新卡|临时|追加|再补|多转/.test(active)&&/款|尾|转|交|付|给|汇/.test(active))return result('V','changed')
 if(/原合同|原订单|原账户|原平台|原卡|约定|按合同|原收款|原账号|按期|原路|原单|照合同|原渠道|原对公|已核实|当面确认/.test(n)&&!/先交|先转|改|另|私|换|加钱|补交|发我|共享|激活|手续费/.test(n)&&b.level!=='S')return result('I','unchanged-cue')
 return result(b.level,b.why)
}
module.exports={inspect,assess}
