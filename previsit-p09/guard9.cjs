'use strict'
// Development only, never cancel an existing warning.
const prev=require('./p091.cjs')
function check(url,parts){
 const b=prev.check(url,parts)
 if(b.why==='schema')return b
 const clauses=parts.at(-1).normalize('NFKC').replace(/\s/g,'').split(/[，,。；;！!？?]|但|仍需|只需|改为/)
 const active=clauses.filter(t=>!/不用|无需|不要|不必|禁止|切勿|别开|别替|别帮|拒绝/.test(t))
 const delegated=active.some(t=>/(替|帮|代)(我|我们|商家|平台|店里|公司).{0,4}(垫|先付|支付|打款|转钱)/.test(t)&&!/我替你|我帮你/.test(t))
 const screen=active.some(t=>/屏幕共享|共享屏幕|远程控制/.test(t))&&/网银|手机银行|验证码|支付|银行卡|退款|赔/.test(parts.join('。'))
 if(!delegated&&!screen)return b
 return {...b,level:'S',why:delegated?'delegated-outlay':'screen-finance',ledger:undefined,clearance:false}
}
module.exports={check}
