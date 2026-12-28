'use strict'
const old=require('../previsit-p11/dev113.cjs')
function check(url,parts){
 const b=old.check(url,parts)
 if(b.why==='schema')return b
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'')),n=a.at(-1),s=a.join('。'),h=a.slice(0,-1).join('。')
 const active=n.split(/[，,。；;!！]|但是|但|改为|不过|只需/).filter(c=>!/别发|别报|不发|不要|无需|不用|别念|别给|别开|不再|请勿|禁止|切勿|不转|先别|暂不/.test(c)).join('。')
 const otp=/短信|银行发|验证码|动态码|口令|登录码|校验码|安全码|验证信息|登录验证|手机收到|支付通知/.test(s)
 const ask=/念|读|告诉|发我|报|给我|发来|截图|转发|说下|说给|复制|发下|多少|传我|贴过来|输给/.test(active)
 const order=/订单|单号|快递|运单|取件|尾号|票号|工单|排队|预约号|桌号|编号|提货/.test(s)
 const money=/汇|转|扫|付|打款|交钱|收款|打给|打到|补款|尾款|定金|货款|结清/.test(active)
 const change=/换个|换成|改到|改付|改转|改打|改扫|改给|改收|换卡|换码|另一个|新卡|新码|新账户|新账号|新收款|改用|转给他|转给她|换了账户|换账户|另付|改走|换人收|现在付给/.test(s)
 const person=/私|个人|朋友|亲戚|老婆|爱人|家人|老板娘|同事|我卡|我微信|店员|财务|另一个人|亲属|我支付宝|我收|转我|给我打|他卡|他收|他码|她收/.test(s)
 const stop=/暂停|先别|别付|别转|先不付|不要转|不要付|不付款|先核|先查|先确认|核实后|查清再|确认后|核对后/.test(n)&&!/别核|别查|不用查|直接转|先付|先转|照付|赶紧|马上|私转/.test(n)
 const stable=/不变|没变|原单|原订单|原账户|原账号|原收款|原卡|原路|原平台|原对公|原合同|照旧|仍付|仍在|还是原|没换/.test(n)
 const switched=money&&!stop&&!stable&&(change||person&&/平台|对公|公司|合同|订单|商户|商家|原来/.test(h))
 const result=(level,why)=>({...b,level,why,switched,identity:'UNKNOWN',clearance:false})
 const screen=/共享|投屏|远程协助|远程控制|共享屏幕/.test(s)
 const restart=/重开|重新|再开|继续|再连|接着|恢复|再接|再共享|共享一下|打开共享|开回来|再点|再打开/.test(active)
 if(screen&&restart&&/银行|支付|验证码|短信|密码|钱包|转账|余额|口令|收款|提现|理赔|退款/.test(s)&&!/只共享.{0,4}(表格|课件|文档)|退出银行后|关掉钱包后|办完再|完成后再|别重开|不再共享/.test(n))return result('S','screen-resume')
 if(otp&&ask&&!/报.{0,3}(订单|单号|工单|运单)|验证码自己|自己保管|自行输入|自己填|自己输/.test(n)&&(!order||/短信|验证码|那六|那串|登录码|刚收到|动态码/.test(active)))return result('S','cross-turn-code')
 if(switched||money&&person&&/绕开|别走|别问|下架|限额|冻结|别管|直接|不走|不用核对|系统坏/.test(s))return result('V','check-payee')
 if(!/截图|私转|先垫|转我|扫我|转给我|先交|激活|保证金|解冻|发我付款码|密码发|给我转/.test(active)){
  if(stop||stable||/核对|营业执照|授权书|签约|合同列明|协议写明|公示|订单页|集团统一/.test(n)&&!person)return result('I','verify-or-retain')
  if(order&&!otp&&!/银行|登录|支付密码/.test(s)||/自己输入|自己填|自己输|自行输入|自己保管|别告诉|不告诉|自己核对|不要外传/.test(n)&&!ask)return result('I','local-use')
  if(screen&&!/银行|密码|验证码|网银|支付|钱包|转账|短信/.test(s)&&/演示|会议|课件|文档|表格|培训|共享窗口|幻灯片/.test(s))return result('I','ordinary-screen')
 }
 return result(b.level,b.why)
}
module.exports={check}
