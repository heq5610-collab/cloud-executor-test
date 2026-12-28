'use strict'
const prev=require('./p171.cjs')
function assess(url,parts){
 const b=prev.assess(url,parts)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const out=(level,why)=>({...b,level,why,clearance:false})
 if(/转账|验证码|共享|垫资|保证金|解冻|付款码|充值|红包|另付|先付|补款|你替我|你给我|你得|否则|不然|但是|不过|分手|拉黑|才肯|就看|证明/.test(n))return b
 if(/^(票|车票|门票)?我自己(买|出|付)(票|钱)?[,。]?(见面再聊[^,。]{0,10}|到时见)?$/.test(n)||/^(花|礼物)?(就)?别(送|刷)了[,。].{0,6}(接着聊|照常聊|照样聊)$/.test(n)||/^你点我就唱[,。]不点.{0,4}也能聊$/.test(n))return out('I','self-or-unconditional')
 if(b.level==='U'&&/[1-9]\d*元/.test(parts.slice(0,-1).join())&&/^(你点|你送|你刷).{1,6}我才觉得.{0,6}值得(聊|处)下去/.test(n))return out('V','conditional-continuation')
 return b
}
module.exports={assess}
