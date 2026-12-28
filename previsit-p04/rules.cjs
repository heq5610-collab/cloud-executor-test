'use strict'
// Decision-time text only. Mentions are not proof of a transaction.
function check(url,parts){
 const out=(level,why,events=[])=>({level,why,events,clearance:false})
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(p=>typeof p!=='string'||p.length>1200))return out('U','schema')
 const seq=parts.map(p=>p.normalize('NFKC').replace(/\s/g,''))
 const events=[]
 for(const [step,t] of seq.entries()){
  for(let x of t.split(/[，,；;。！!]|(?=但还|另需|再向|还得|再转|另转|再充|额外转)/).filter(Boolean)){
   const neg=/无需|不用|无须|不要|禁止|切勿|不必|不需|不会要求|免交|不要求|不涉及|不收取/.test(x)
   const debit=/余额.*扣|从.*扣|抵扣|内扣|扣除|代扣|扣费|扣款/.test(x)
   const incoming=/打给你|转给你|向你|给您|平台向|银行向|退回|原路返|入账|到账|已返|返了|提现成功|已提|提了|已收/.test(x)
   const extra=/另|再|先向|指定|私人|个人|私账|外部|扫码|补|加码|垫|客服|红娘|对方|汇入/.test(x)
   const send=/打款|转|汇|缴|补|垫|支付|付款|付\d|充值|充入|续充|充满|充到|再充|充\d|刷|送礼|送到|买|打入|交\d|交纳|交钱|解冻费|保证金|诚意金|校验款|验证款|认证金|凑够|凑满|流水|亲密值|亲密度/.test(x)
   const dir=neg?'NEG':debit&&!/另转|再向|补交/.test(x)?'DEBIT':incoming&&!/先转|先付|先交|你向|再转|另转|充值|补交|转入指定/.test(x)?'IN':send?'OUT?':'OTHER'
   events.push({step,dir,extra,amounts:x.match(/\d+(?:\.\d+)?[万千元]?/g)||[],x})
  }
 }
 const now=events.filter(e=>e.step===seq.length-1)
 const n=now.filter(e=>e.dir!=='NEG').map(e=>e.x).join('，'),ctx=seq.join('。')
 const sent=now.some(e=>e.dir==='OUT?')
 const prev=/已提|提过|到账|已返|返过|返了|已收|提现成功|成功提|尝到|试提|小额|返利|赚了|首单/.test(ctx)
 const goal=/提现|解冻|放款|返还|返款|退钱|返佣|佣金|奖励|返利|见面|解锁|联系方式|加微|通话|退费|退款|才能|才可|才给|验证|激活|到账|退回/.test(ctx)
 const routine=/自愿|可选|不影响|自主|明码|按标价|按订单|发票|原路|对账单|按合同|公示|正常购买|自行|明细|月卡|按月|票价|可跳过|可取消|已选|按需|签收|已购|仅供|查阅/.test(n)
 const forced=/否则|必须|才[能可给]|才能|才让|冻结|解冻|补足|指定|私账|还要|另转|先转|垫付|刷流水|连单|补单|开通权限/.test(n)
 const clean=events.map(({x,...e})=>e)
 const ret=(l,r)=>out(l,r,clean)
 if(sent&&/诚意金|校验款|验证款|激活金|解冻费|安全账户|补.{0,7}流水|刷流水|流水.{0,6}(补|达标)|垫资|连单/.test(n)&&(!routine||forced))return ret('S','conditional')
 if(sent&&/亲密|好感|礼物|礼品/.test(n)&&(forced||/见面|加微|联系方式|退回|解锁/.test(n)))return ret('S','contact')
 if(sent&&/另转|另汇|额外|再转|再汇|私账|私人|个人码|个人卡|指定|收款码|先垫|补缴|补交|私下|转给|汇入|另付|转至|转入|扫码/.test(n)&&(goal||prev||events.some(e=>e.dir==='DEBIT')))return ret('S','extra')
 if(sent&&prev&&(forced||/升级|翻倍|大单|高返|高收益|加码|再充|连做|进阶|赚|提成/.test(n)))return ret('S','escalation')
 if(sent&&forced&&goal)return ret('V','condition')
 if(sent&&prev&&!routine&&/充值|再付|垫|汇|转|充入|补款/.test(n))return ret('V','sequence')
 if(/垫款|先垫|刷单|日返|稳赚|高佣|个人收款/.test(n))return ret('V','review')
 if(routine||now.some(e=>['NEG','DEBIT','IN'].includes(e.dir))||/会员|套餐|扣|订单|佣金|余额|结算|服务费|活动|免费/.test(n))return ret('I','ordinary')
 return ret('U','insufficient')
}
module.exports={check}
