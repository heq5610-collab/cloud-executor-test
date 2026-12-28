'use strict'
const prior=require('./p12.cjs')
function check(url,parts){
 const b=prior.check(url,parts)
 if(b.why==='schema')return b
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'')),h=a.slice(0,-1).join('。'),n=a.at(-1),s=a.join('。')
 const clean=n.split(/[，,。；;]|但是|但|不过|改为|只需|然后/).filter(t=>!/不要|不用|无需|别发|别开|别念|不必|不需|别转|别付|请勿|禁止|先别/.test(t)).join('。')
 const target=t=>t.match(/(?:收款方(?:为|是)?|户名(?:为|是)|付给|转给|汇给|交给|打给|付|转到|转入)([\u4e00-\u9fa5]{2,8})/)?.[1]?.replace(/(?:就好|即可|就行|的账户|的卡|的码|账户|卡上|账号|原来.*)$/,'')
 const before=target(a[0]),after=target(clean)
 const named=!!(before&&after&&before!==after&&!/订单|平台|原账|原卡|原来|核对|以前|照旧|仍然|没变/.test(after))
 const stable=/原订单|原平台|原来|照旧|还是原|仍付|未变|不变|原账户|原账号|原支付|原路|原合同/.test(n)
 const verify=/先查|核实|核对|先别|先不付|暂停|官方渠道|官网查|确认后/.test(n)&&!/别查|别核|不要核|不用核|先付|先转|直接转|不用查/.test(n)
 const demand=/转|扫|付|打给|汇|交给|收款|尾款|缴/.test(clean)
 const shift=/改付|改转|另转|换卡|换码|另一个|转新|新加|新户名|新账户|新账号|改收|改用|换通道|换人|改打|换了卡|换成|换个|别走|不走|原卡.*(冻|限)|换收款/.test(s)
 const indirect=/我个人|我私人|私人码|个人账户|个人卡|个人微信|我弟|我姐|亲戚|我朋友|同事|转我|我卡|我微信|我支付宝|他收|她收|代我收|替我收/.test(clean)
 const switched=!!(demand&&!stable&&!verify&&(named||shift||indirect||b.switched))
 const out=(level,why)=>({...b,level,why,switched,before,after,identity:'UNKNOWN'})
 const sensitive=/短信|验证码|安全码|动态|重置码|重设码|校验码|登录码|登陆码|确认码|授权码|换绑|一次性|口令|支付验证|找回密码/.test(s)
 if(sensitive&&/念|读|截图|告诉|报|发给|发来|发我|传我|那排|那串|给我|只要|复制|几位|多少|转述/.test(clean)&&!/订单号|运单号|自己填|自己输|自己看|自己保管/.test(clean))return out('S','implied-secret')
 if(/共享|投屏/.test(s)){
  if(/再开|恢复|重连|继续|重新|再连|再共享|再点开/.test(clean)&&/密码|支付|银行|验证码|登录码|钱包|短信|重置码|余额|网银/.test(s))return out('S','sensitive-resume')
  if(!/转我|给我|扫|先付|先交|截图|发我|继续共享|恢复共享/.test(clean)&&/不用再开|无需再开|别再开|保持关闭|只选.*窗口|共享.*画布窗口/.test(n))return out('I','limited-scope')
 }
 if(switched)return out('V','payee-shift')
 if(!/转给我|私转|先付|先转|扫码|垫|给我|截图|转我|激活|保证金|发来|发我|共享/.test(clean)&&(stable||verify||/机身标签|型号/.test(n)))return out('I','check-first')
 return out(b.level,b.why)
}
module.exports={check}
