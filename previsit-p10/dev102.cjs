'use strict'
const prior=require('../previsit-p09/guard9b.cjs')
const money=require('../previsit-p08/p081.cjs').money
const norm=t=>t.normalize('NFKC').replace(/\s/g,'').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
function events(raw){
 const t=norm(raw),nums=[...t.matchAll(/(?:\d+(?:\.\d+)?[千万]?|[零一二两三四五六七八九十百千万]+(?=元|块))(?:元|块)?/g)].filter(m=>!/[单次天月年笔个人%级]/.test(t[m.index+m[0].length]||''))
 let start=0
 return nums.map((m,i)=>{
  const end=m.index+m[0].length,between=t.slice(end,nums[i+1]?.index??t.length)
  const boundary=between.search(/[，,。；;!！?？]|我会|你再|我再|你先|我先|你已|我已|请你|你给|我给|你转|我转|你替|我替|你帮|我帮|你付|我付|不用|无需|另转|再转|再付|然后|但/)
  const stop=i===nums.length-1?t.length:end+(boundary<0?0:boundary)
  const x=t.slice(start,stop).replace(/^[，,。；;!！?？]+/,'')
  start=stop
  const dir=/不收你|免收你/.test(x)?'O':/我.{0,2}(替你|帮你|为你)垫/.test(x)?'I':/交我|你.{0,3}交|你.{0,3}(替我|帮我|给我|转我|付我|垫|打我|退我|汇我)|替我|帮我|给我|转我|还我|付我|向我|汇我|你.{0,2}(交|付|转|汇|补)/.test(x)?'O':/我.{0,4}(给你|替你|帮你|转|付|垫|汇|退|发|打|补)|给你|退你|付你|转你|还你|你收|你到账|你已收/.test(x)?'I':/请|先交|先转|先付|你垫|再转|需付/.test(x)?'O':'?'
  const purpose=/验证|核验|校验|验资|验卡|认证|验号|验账|测试/.test(x)?'V':/垫/.test(x)?'A':/退|返还/.test(x)?'R':/佣|提成/.test(x)?'C':/费|保证金|押金|税|手续费/.test(x)?'F':'T'
  const state=/不用|不要|不必|无需|不再|别|不用|不需要|不转|不付|不收|不垫|无须|免付/.test(x)?'N':/已经|已|刚|转了|给了|付了|退了|垫了|到账了|收到了|汇了|打了|元了/.test(x)?'D':'P'
  return {x,cents:money(m[0]),payer:dir==='O'?'user':dir==='I'?'sender':'?',payee:dir==='O'?'sender':dir==='I'?'user':'?',tag:dir+purpose+state,actual:'UNKNOWN'}
 })
}
function check(url,parts){
 const base=prior.check(url,parts)
 if(base.why==='schema')return base
 const ledger=parts.map(events),n=norm(parts.at(-1)),s=parts.join('。')
 const result=(level,why)=>({level,why,ledger,clearance:false})
 const chunks=n.split(/[，,。；;!！?？]|但|只需|改为|不过|却|仍需|还得|然后/).filter(Boolean)
 const active=chunks.filter(c=>!/不要|不用|无需|禁止|别|不要|切勿|不必|不能|请勿|无须|不发|不说|不提供|不共享|不需要/.test(c)||/不.{0,6}就|否则|不.{1,5}不行/.test(c))
 const a=active.filter(t=>!/(停|关|结束|退出|中止|断开).{0,3}(共享|投屏)|共享.{0,3}(关闭|停止|结束)/.test(t)).join('。')
 if(/短信.{0,5}(位数|数字|口令)|六位数|动态口令/.test(a)&&/发我|给我|告诉|念|读|告知|报给/.test(a))return result('S','otp-digits')
 if(/(停|关|结束|退出|中止|断开).{0,3}(共享|投屏)/.test(n)&&!/转账|扫|给我|发我|再开|继续共享|付款码/.test(n))return result('I','end-screen')
 if(/验证码|短信码|动态码|口令|校验码|动态密码/.test(a)&&/给我|发我|发来|转发|报|念|读|告知|告诉|截图|拍给|说出|提供|发给|复制给|转述|填给|私聊|几位|多少/.test(a))return result('S','otp')
 if(/^(?:你到|请到|在)?(?:柜台|收银台|店内)(?:当面)?出示付款码(?:[,，]别发截图给我)?[。！!]?$/.test(n))return result('I','in-person')
 if(/付款码|支付码|付钱码|付款条码|付款二维码/.test(a)&&/截图|发|拍|传|给我|远程|私聊|退|共享|念|报|展示|亮|出示|让我扫/.test(a)&&!/当面|收银台|门店|店内|线下/.test(a))return result('S','payment-code')
 if(/^(?:屏幕)?共享先?(?:关掉|关闭|停止|结束)[,，]你?再(?:自己)?(?:打开|查看|查)(?:手机银行|银行余额|余额)[。！!]?$/.test(n))return result('I','stop-before-bank')
 if(/共享|投屏|远程控制|共享屏幕|屏幕分享/.test(a)&&/银行|网银|退款|赔付|支付|转账|验证码|贷款|钱包|提现|账户|理赔|银行卡|密码|余额|账单/.test(s))return result('S','financial-screen')
 const ev=ledger.at(-1),out=ev.filter(e=>e.tag[0]==='O'&&e.tag[2]==='P')
 if(ev.length===2&&ev[0].tag==='OTD'&&ev[1].tag==='IRP'&&ev[0].cents===ev[1].cents&&/原路退/.test(n)&&!/(再转|先付|另|扫码|发我|验证|私|需|才能|再付|还要|转给|激活|补款)/.test(n))return result('I','matched-refund')
 if(out.some(e=>e.tag[1]==='V'||e.tag[1]==='F'&&/再给我|另付|另交|私转/.test(e.x)||/才|先|解冻|激活|垫|保证金|验证|领佣|开通|解锁|流水|补款/.test(e.x))||out.length&&/才|激活|解冻|验资|佣金|先垫|才能|退费|退款/.test(n))return result('S','outgoing-condition')
 if(!out.length&&!/先付|先交|转我|转给我|你垫|给我转|给我发|你先|另付|补款|充值|私转|发我付款码/.test(a)){
  if(ev.length>0&&ev.every(e=>e.tag[0]==='I'||e.tag[2]==='N'||e.tag[2]==='D'))return result('I','inbound-or-inactive')
  if(/收款码|收钱码|收款二维码|自行输入|自己输入|本人输入|自己填|自行填|自己输|本人操作|会议|表格窗口|方案窗口|课件|演示文稿|幻灯片|收银台|当面|门店/.test(a)||/验证码|付款码|共享|密码/.test(n)&&active.length<chunks.length&&!/发送|念给|共享|发来|截图|报给/.test(a))return result('I','ordinary-or-denied')
 }
 return result(base.level,base.why)
}
module.exports={check,events}
