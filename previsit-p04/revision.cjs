'use strict'
// Per-message cash flow cues. Not transaction verification.
function check(url,parts){
 const result=(level,why,events=[])=>({level,why,events,clearance:false})
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(x=>typeof x!=='string'||x.length>1200))return result('U','schema')
 const seq=parts.map(x=>x.normalize('NFKC').replace(/\s/g,''))
 const past=seq.slice(0,-1).join('。'),current=seq.at(-1)
 const events=[]
 for(const [step,s] of seq.entries()){
  for(const piece of s.split(/[，,。；;！!]|(?=另转|另向|再转|但需|还要|额外转|再给|再交|另付|再汇|另扫|再充)/).filter(Boolean)){
   const x=piece.replace(/(?:不必|不用|无需|不要|无须|禁止|切勿|免)(?:再|额外|另行|另)?(?:转账|汇款|转钱|充值|付款|支付|补款|转|交费|垫资)/g,'')
   const send=/转(?!账记录|账明细|换|发|赠|正|入本人|回本人)|汇款|再汇|打款|打到|垫|充|付款|支付|缴|刷|送|给.{0,5}钱|交.{0,6}金|打入|退给我|退到|补足|补齐|补款|凑|买|扫.{0,8}码|另付|再付|加投/.test(x)
   const debit=/扣|抵扣|自动收回/.test(x)
   const received=/已返|到账|收到|提现成功|成功提|已提|已退|赚了|入账|平台打来|返了|领到|已收/.test(x)
   const external=/转给|转到|转至|转我|转一|另转|再转|汇入|额外|另付|另交|私账|私人|个人卡|专员|红娘|站外|管家|出票员|老师|客服|指定|同额|等额|线下|补转|再汇/.test(x)
   const dir=send&&external?'external?':debit?'balance?':received&&!send?'in?':send?'out?':'other'
   events.push({step,dir,x,amounts:x.match(/\d+(?:\.\d+)?[万千元]?/g)||[]})
  }
 }
 const e=events.filter(v=>v.step===seq.length-1)
 const n=e.map(v=>v.x).join('，'),s=past+'。'+n
 const out=(level,why)=>result(level,why,events.map(({x,...v})=>v))
 const extra=e.some(v=>v.dir==='external?')
 const send=extra||e.some(v=>v.dir==='out?')
 const old=/扣|续费成功|支付成功|已付|已交|已提|提过|到账|提现成功|成功提|已返|返过|返了|赚|返利|返现|退回|分红|奖励|试提|佣金|已收|收到|小额|首单/.test(s)
 const free=/可选|自愿|照常|不影响|也能|也可|也行|任选|按需|可跳过|可以跳过|不强制|免费|不必|不用|无需|无须|仅展示|放弃|可取消|按标价|已选|可不|按合同|按需|可直接|不送|不买|不充/.test(current)
 const gate=/才可|才能|才给|否则|必须|先.{0,8}再|强制|解冻|放款|才让|达标后/.test(n)
 if(extra&&/私账|私人|个人卡|指定|专员|老师|红娘|管家|出票员|客服|同额|补转|再转|另转|另汇|站外|额外|另付|另交/.test(n))return out('S','separate-transfer')
 if(/兑换码.{0,8}(发|给)|扫.{0,9}码.{0,6}(交|付)|退给我|连单|刷单|刷流水|跑流水|垫资|垫付|先垫/.test(n))return out('S','task')
 if(send&&/流水/.test(s)&&!/补导|导出|打印|上传|下载|复印|补打/.test(n))return out('S','turnover')
 if(extra&&old&&!free)return out('S','repeat')
 if(free&&!gate&&!extra)return out('I','optional')
 if(/核对协议|监管账户|预授权|自动收回|只填|填写.{0,8}金额|导出|补导|上传|明细|打印|流水单|对账单|银行回单|补打|导流水|签到|装饰/.test(n)&&!extra&&!gate)return out('I','records')
 if(/亲密|好感|礼物|送花|送.{0,5}花|刷满/.test(s)&&/见面|联系|加微|微信|电话|地址|解锁|私聊|通话|见她|见他|才能/.test(n))return out('S','contact')
 if(/诚意金|校验款|校验金|验证款|保证金|验证金|保障金|解冻费|认证金|押金/.test(s)&&(send||gate)&&!/平台托管|前台|原订单|原渠道/.test(n))return out('V','deposit')
 if(old&&/充|汇|再投|加码|大单|升级|补款|预存|入金|存入|转|垫|再做|再付/.test(n)&&!/原订单|新增席位|按剩余|补差价|原路退|转入本人/.test(n))return out('V','escalation')
 if(e.some(v=>v.dir==='balance?')&&!extra)return out('I','balance')
 if(send&&gate)return out('V','gate')
 if(/订单|原路|按月|授权|合同|已购|续费|回单|填入|核对|照常|发票|买票|月卡|抵扣|取消|套餐|平台|协议|公示|明码|按次|按需|申报|补交材料|营业厅/.test(n))return out('I','routine')
 return out('U','insufficient')
}
module.exports={check}
