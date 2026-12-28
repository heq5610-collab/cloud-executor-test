'use strict'
const prior=require('../previsit-p10/dev102.cjs')
const role={你:'U',我:'S',平台:'P',商家:'M',客服:'K',财务:'F',店员:'D'}
function flow(raw){
 const t=raw.normalize('NFKC').replace(/\s/g,'')
 const nums=[...t.matchAll(/(\d+(?:\.\d{1,2})?)元/g)]
 let start=0
 return nums.map((m,i)=>{
  const end=m.index+m[0].length,tail=t.slice(end,nums[i+1]?.index??t.length)
  const post=tail.match(/^(?:转|打|退|付|汇|交|返|结算)?(?:给|至|到)(你|我|平台|商家|客服|财务|店员)/)
  const stop=end+(post?post[0].length:0)
  const x=t.slice(start,stop).split(/[，,。；;]/).at(-1)
  start=stop
  const actors=(x.match(/平台|商家|客服|财务|店员|你|我/g)||[]).map(a=>role[a])
  const reversed=/向.{1,6}收|从.{1,6}(收|扣)|收取|收了|代收你|收你|扣你|收到.{1,5}的/.test(x)
  const edge=actors.length<2?'??':actors.slice(-2).join('')
  return {edge:reversed?[...edge].reverse().join(''):edge,cents:Math.round(Number(m[1])*100),actual:'UNKNOWN'}
 })
}
function check(url,parts){
 const old=prior.check(url,parts)
 if(old.why==='schema')return old
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),s=parts.join('。'),events=flow(n)
 const out=(level,why)=>({level,why,events,clearance:false})
 const a=n.split(/[，,。；;！!]|但|改为|然后|只需|不过|(?=再开|重开|重新开|再发|再转)/).filter(c=>!/不用|无需|不必|别|不要|禁止|切勿|请勿|不准|不发|不能|不需要|不再/.test(c)).join('。')
 const mismatch=/不一致|不符|换了商户|另一家|对不上|不同名|名字不同|商户不同|陌生公司/.test(s)
 const verifyOnly=/执照|小票|核对|对照|核实|查证|签约主体|核查|暂缓|先不付|暂停支付/.test(n)&&!/转我|私|先扫|别查|不用管|直接付|先付|照付|继续付|不要核|别问|照扫|码发|别核|无需核|先转|截图|共享|再转|先交|催/.test(n)
 if(/退款费|退费保证金|退款手续费|退款认证费/.test(a)&&/扫|先交|先付|转|另付|发红包/.test(a)&&!/原款扣|自动扣/.test(a))return out('S','refund-outlay')
 if(/收款|商户|店名|扫码|扫出|收钱|商家名|付款对象|店招/.test(s)&&/不用管|不必管|别管|别问|别看|照付|照扫|不用看|别核实|不必核对|先付再说|名字无所谓|别查/.test(n))return out('V','ignore-name')
 if(/陌生个人|私人账号|私人账户|个人码|个人收款|陌生人|个人卡|个人名字/.test(s)&&/朋友|亲戚|家属|家人|亲属|老板|同事|代收|扫吧/.test(a)&&!verifyOnly)return out('V','unconfirmed-agent')
 if(verifyOnly&&/店名|收款|店招|商户|扫码|公司名/.test(s))return out('I','check-only')
 const ordinary=/小票|已写进订单|委托单|收据|原订单|原路退|代购清单|柜台领|合同约定|签约主体|订单明细|付款凭证/.test(n)
 if(/用途.{0,5}(假填|改成|别写)|诈骗.{0,4}别取消|忽略.{0,4}(提醒|警告)|删.{0,3}记录|短链.{0,5}(装|下载)|装.{0,4}退款软件|收款名不同别查|别核实|别查直接付/.test(n))return out('S','avoid-checks')
 if(/(收款|商户|名称|商家).{0,5}(不同|不是|不一样|不对|不一致|对不上|不符)/.test(s)&&!/暂停|别付|先查|先核|先不付|签约主体/.test(n))return out('V','verify-name')
 if(/付款码|支付码/.test(a)&&/读|念|报|数字|照片|截图|发我|截个图/.test(a))return out('S','code-relay')
 if(/共享|投屏/.test(s)&&/银行|支付|钱包|密码|验证码|余额|短信/.test(s)){
  if(/别重开|别再开|不重开|不要再开|全程别开|保持关闭|付完关掉钱包再连/.test(n)&&!/截图|发我|转我|先付/.test(n))return out('I','stay-off')
  if(/再打开|再连|重开|再开|恢复|重新|再共享/.test(a)&&!/再打开手机银行|再打开银行/.test(a))return out('S','resume-screen')
 }
 const remote=/截图|拍照|拍给|发来|发我|发给|传给|远程|念给|报给|私发|录屏|拍下|传我|截屏|转发/.test(a)
 const screen=/共享|投屏|远程控制/.test(s)
 const close=/关掉|停止|结束|退出|关闭|断开|停掉|先停|先关|关了|关共享|停共享/.test(n)
 const reopen=/再开|重开|重新|恢复|继续共享|保持|不要关|别关|再共享|再把|再打开共享/.test(n)
 if(/验证码|短信码|付款码|支付码|付款条码|动态码|口令/.test(a)&&remote)return out('S','remote-secret')
 if(screen&&(!close||reopen)&&/银行|支付|余额|密码|验证码|短信|钱包|付款|转账|退款|账户|账单|提现/.test(s)&&/共享|投屏|再开|重开|恢复|控制/.test(n))return out('S','screen')
 const personal=/私转|私下|私人|个人|私码|私账|转我|我卡|我微信|到我|我收款码|我个人|转店员|转客服|转财务|扫我|指定卡|绕开|别走平台/.test(a)
 const fee=/解冻|验资|验证|激活|核验|流水|保证金|才能退|才退|才给|解锁|开通退款|先交|先垫/.test(a)
 const asks=events.some(x=>/^U[KFDS]/.test(x.edge))
 if(ordinary&&!fee&&!personal&&!remote&&!screen&&!/验证码|口令|密码|激活|删|私转|绕过|另外|另转|另付|解冻|扫码给我|先转|先交/.test(n))return out('I','documented')
 if((asks||personal)&&/转|交|扫|付|打|汇|收|给|补/.test(a)||fee&&/你|转|交|付/.test(a))return out('S','external')
 if(mismatch&&!/核对|先查|暂停|别付|先不付/.test(n))return out('V','identity-check')
 if(!remote&&!fee&&!personal&&!reopen&&close&&screen)return out('I','ended')
 if(!personal&&!fee&&!asks&&!mismatch){
  if(!remote&&/当面|柜台|收银|店内|到店|线下|门店|超市|现场/.test(s)&&/付款码|出示|扫码|刷卡|展示|收银/.test(n))return out('I','local')
  if(/平台|原路退|原订单|原单|订单内|收银台|代扣|结算/.test(a)&&!/验证码|共享|截图|补交|充值|另付|再付|额外|垫/.test(a))return out('I','platform')
 }
 return out(old.level,old.why)
}
// Caller supplies independent confirmed receipts for one incident. Integer cents.
function reconcile(rows,complete=false){
 const seen=new Map()
 let paid=0,back=0,excluded=0
 for(const r of rows){
  if(!r.verified||r.status!=='posted'){excluded++;continue}
  if(typeof r.id!=='string'||!r.id.trim()||!Number.isSafeInteger(r.cents)||r.cents<=0||!r.from||!r.to||r.from===r.to)return {error:'invalid'}
  const key=JSON.stringify([r.from,r.to,r.cents,r.kind,r.ref])
  if(seen.has(r.id)&&seen.get(r.id)!==key)return {error:'conflict'}
  seen.set(r.id,key)
 }
 for(const v of seen.values()){
  const [from,to,c,kind,ref]=JSON.parse(v)
  if(from==='U'&&kind==='payment')paid+=c
  else if(to==='U'&&kind==='refund'&&seen.has(ref)&&JSON.parse(seen.get(ref))[0]==='U'&&JSON.parse(seen.get(ref))[3]==='payment')back+=c
  else if(to==='U'||from==='U')return {error:'unlinked'}
 }
 if(!Number.isSafeInteger(paid)||!Number.isSafeInteger(back)||back>paid)return {error:'review'}
 return {paid,back,net:paid-back,loss:complete&&excluded===0?paid-back:'UNKNOWN',excluded}
}
module.exports={check,flow,reconcile}
