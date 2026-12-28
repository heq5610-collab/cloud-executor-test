'use strict'
const base=require('./p13.cjs')
function assess(url,parts,q,now,lookup){
 const b=base.assess(url,parts,q,now,lookup)
 if(b.why==='schema'||['conflict','outside','mismatch'].includes(b.proof))return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),s=parts.join('。')
 const out=(level,why)=>({...b,level,why,clearance:false})
 const extra=/另付|另转|再转|多付|我个人|工资卡|私人|私转|转我|个人码|换成|改到|改付|付到新|新卡|绕开|别查|别问|跳过|先交|先垫|口令|流水|验证码|屏幕共享|密码|付款码|远程控制|解冻费|激活费/.test(n)
 const indirect=/函上|函里|截图|转发|我发|我给|我提供|指定|新号|新电话|群里|扫描件|复印件|印章图片|对方提供|对方给|他给|刚发|新章|自证|二维码|落款电话/.test(n)
 const existing=/原留|原有|原合同|原备案|原委托|预留|留的|租约|原对接|原财务|旧流程|原柜台|官网|官方|原号码|原联系人|签约时|原存|原来|存的|通讯录|原订单|原平台|原渠道|银行柜台|原电话/.test(n)
 const checking=/核实|核签|验章|核对|回拨|复核|确认|查证|核验|拨打|查验|联系|询问|打电话/.test(n)
 if(extra&&(!/不要|不用|禁止|切勿|别发|不提供/.test(n)||/但|再转|另转|先转|还需/.test(n)))return out('S','additional-demand')
 if(indirect&&/回拨|电话|号码|确认|核|转|付|改户|收款|换户|打款|汇|拨/.test(n))return out('V','dependent-proof')
 if(q)return b
 if(existing&&checking&&!extra&&!indirect)return out('I','verify-existing-channel')
 if(!extra&&!indirect&&/按原合同|合同托管|合同约定|原订单|原平台|原备案|原账户|原会员|原对公|窗口打印|原单|原收款|原合同列明/.test(n)&&!/新户|不符|已作废|已撤销/.test(s))return out('I','original-details')
 if(/代收|授权|换户|收款人|公章|委托|更换|改户/.test(s)&&/付|交|转|改|打款|汇|扫码/.test(n)&&!/先别|暂停|暂不|先不付/.test(n))return out('V','verify-first')
 return b
}
module.exports={assess}
