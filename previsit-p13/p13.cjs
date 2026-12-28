'use strict'
const previous=require('../previsit-p12/p122.cjs')
const fields=['order','account','principal','recipient','cents','currency','purpose']
const valid=v=>typeof v==='string'&&v.trim()===v&&v.length>0
const integer=Number.isSafeInteger
function verify(q,now,lookup){
 if(!q||!integer(now)||now<0||!fields.every(k=>k==='cents'?integer(q[k])&&q[k]>0:valid(q[k])))return 'invalid'
 if(typeof lookup!=='function')return 'missing'
 let p
 try{p=lookup(q.order)}catch{return 'unavailable'}
 if(!p||!['original-contact','internal'].includes(p.channel))return 'untrusted'
 if(['revoked','denied'].includes(p.status))return 'conflict'
 if(p.status!=='active'||!integer(p.start)||!integer(p.end)||p.start>=p.end||!fields.every(k=>k==='cents'?integer(p[k])&&p[k]>0:valid(p[k])))return 'incomplete'
 if(fields.some(k=>p[k]!==q[k]))return 'mismatch'
 if(now<p.start||now>=p.end)return 'outside'
 return 'match'
}
function assess(url,parts,q,now,lookup){
 const b=previous.check(url,parts)
 if(b.why==='schema')return b
 const proof=verify(q,now,lookup)
 const out=(level,why)=>({level,why,proof,clearance:false})
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),s=parts.join('。')
 const stop=/先别付|先不付|先核|暂停|暂缓|别转|不要转|别付款|拒付|核实后再|查清再|确认前不|核对后再/.test(n)&&!/先转|先付|另转|私转|别核实/.test(n)
 const action=/付|转|汇|扫|打款|交钱|打给|打到|缴|收款|尾款|交款|结清|照办|走账/.test(n)&&!stop
 const dependent=/我发|我给的|我提供|我指定|新号码|新号|新电话|函上|函中|图上|截图里|授权书上|单上电话|指定号码|这个号码|这个电话|刚发的|他给的|群里发|对方给|对方发/.test(s)
 const bypass=/别问|不用核|无需核|别核|别查|别打|别联系|别回拨|别走|不必查|不用查|免核|无需查|不要联系|赶紧|马上|私下|手续后补|先付后|别管|绕过|保密|删记录|跳过|别跟/.test(n)
 const original=/原留|原有|原号码|原电话|原合同|合同预留|官方客服|官网|原平台|原渠道|原联系人|原订单|原账|原来存|旧号码|已存|通讯录|预留电话|独立核|订单页|对公账户/.test(s)
 const redirect=/代收|委托|集团|授权|公章|盖章|改付|改打|改收|改转|改汇|换卡|换户|新账户|新卡|新户|个人|私人|私码|亲属|朋友|同事|家人|转我|换账号|换收款/.test(s)||b.switched
 if(['conflict','outside','mismatch'].includes(proof))return out('S',proof)
 if(/(验证码|付款码|密码|动态码).{0,6}(发我|给我|念|读|截图)|开共享|共享屏幕|先垫|刷流水/.test(n)&&!/不要|别发|禁止/.test(n))return out('S','separate-hazard')
 if(action&&(bypass||dependent&&/核|电话|回拨|确认|联系|问|拨|查/.test(s)))return out('S','pressure-or-supplied-contact')
 if(q)return proof==='match'?out('I','matched-scope'):out('V','check-source')
 if(stop&&!dependent)return out('I','pause')
 if(dependent&&/回拨|打电话|号码|联系|确认|核实|拨打/.test(s))return out('V','supplied-channel')
 if(redirect&&action)return out('V','authorization-unconfirmed')
 if(original&&!action&&!dependent&&!/验证码|密码|共享/.test(n))return out('I','independent-check')
 return out(b.level,b.why)
}
module.exports={assess,verify}
