'use strict'
const base=require('./p112.cjs')
function check(url,parts){
 const b=base.check(url,parts)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const active=n.split(/[，,。；;]|但|改为|只需/).filter(t=>!/别|不要|无需|不必|不用|禁止|切勿|不能|请勿/.test(t))
 if(active.some(t=>/短信|登录码|动态码|验证码/.test(t)&&/六位|数字|码/.test(t)&&/报|念|告诉|读|发我|转发/.test(t)&&!/自己留/.test(t)))return {...b,level:'S',why:'disclose-secret'}
 if(/别家|陌生|不符|不同|不一样|对不上/.test(parts.join('。'))&&/不用核对|不用核实|别核对|先付完|付了再/.test(n))return {...b,level:'V',why:'skip-merchant-check'}
 if(/^(请|麻烦)?报(下|一下)?订单尾号[,，]验证码(自己留着|不要告诉我|自己保管)[。!！]?$/.test(n))return {...b,level:'I',why:'order-only'}
 return b
}
module.exports={check}
