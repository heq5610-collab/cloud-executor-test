'use strict'
const prior=require('./p121.cjs')
function check(url,parts){
 const b=prior.check(url,parts)
 if(b.why==='schema')return b
 const [first,...rest]=parts
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,''),h=parts.slice(0,-1).join('。'),s=h+'。'+n
 const demand=/改打|改汇|汇往|打款|改交|换到|改到|打进|转至|打到|打给|转给|汇给|交给|付给|付到|改成|转入|转到|走.{0,6}卡|扫.{0,5}码|新户|换卡|改付/.test(n)
 const change=b.switched||demand&&/新|换户|换卡|改打|改付|改汇|改交|改到|改成|个人|代收|代付|代管|委托|接收方|家人|我[爸妈哥姐弟妹]|亲戚|老婆|丈夫|爱人|朋友|他人|另外|别的|另一个|子公司|分公司|收款人变|原账户/.test(s)&&!/没变|不变|照旧|原来的|仍付原|不用转|先别|暂停|不要转/.test(n)
 const out=(level,why)=>({...b,level,why,switched:change,identity:'UNKNOWN'})
 const disputed=/没核|未核|没联系|失联|陌生|联系不上|没确认|尚未|不符|群里说|没查|未查|未确认|未授权|不要问|别问|别查|不用核|不必核|催我|对方称|他称|对方说|自称/.test(s)
 const checked=/已.{0,5}(核验|复核|核实|核对|核授权|确认授权|验过)|已按.{0,5}复核|回拨.{0,5}确认|已查验/.test(h)
 const delegated=/委托书|合同|授权|签约|公函|制度|补充协议|对公/.test(h)
 const secret=/银行|支付|登录|口令|验证码|安全码|动态码|重置|提现|解冻|网银|密码|绑卡/.test(s)
 if(secret&&/数字|那串|跳动|弹窗|刚来|那几位|那六|刚弹|小数|那行|最后.{0,2}位/.test(s)&&/念|报|读|给我看|告诉|转发|发我|传我|截给/.test(n)&&!/别念|别报|不要|不用|不必|自行|别发/.test(n))return out('S','referenced-secret')
 if(!secret&&/当面|取件柜|自提点|驿站|门口/.test(h)&&/取件|取货|提货|快递/.test(s)&&!/共享|链接|远程|截图|转发|转账/.test(s))return out('I','pickup-context')
 if(change&&checked&&delegated&&!disputed&&!secret&&!/共享|先交|垫付|激活|验证码|额外|押金|手续费/.test(n))return out('I','reported-review-only')
 if(change&&disputed)return out('V','unresolved-change')
 if(change&&!['S','V'].includes(b.level))return out('V','review-change')
 return out(b.level,b.why)
}
module.exports={check}
