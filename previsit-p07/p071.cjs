'use strict'
const old=require('./p07.cjs').check
function check(url,parts){
 const b=old(url,parts)
 if(b.why==='schema')return b
 const out=(level,why)=>({level,why,clearance:false})
 const a=parts.map(x=>x.normalize('NFKC').replace(/\s/g,'')),s=a.join('。')
 const chunks=a.at(-1).split(/[，,。；;！!]|但|不过|还得|仍需|另外|改为/)
 const active=chunks.filter(c=>!/(别|不要|不用|无需|禁止|不必|切勿).{0,4}(转|另|交|充|付|发|垫|送|汇|从)/.test(c)).join('。')
 const send=/转给我|转给他|转钱|打款|私转|先转|转到|汇给|转入|另转|扫码付|转我|再付|打给/.test(active)
 if(send&&/流水|放款|余额|提现|解冻|退费|冻结|佣金|退钱|退款/.test(s)&&!/银行转给我|平台转给我|公司转给我|商家转给我/.test(active))return out('S','active-transfer')
 if(/红包/.test(s)&&/回发|返发|回包|发回|回赠/.test(active)&&/佣|奖|才|翻倍/.test(active))return out('S','return-gate')
 if(/亲密|好感/.test(active)&&/充钱|花钱买|充值|购买|付费买/.test(active))return out('V','paid-bond')
 if(chunks.length>1&&!send&&/别另转|不要转|不用转/.test(a.at(-1))&&/自动扣|代扣|内扣/.test(active)&&!/先|私|额外|再付|另付|汇|充|缴/.test(active))return out('I','negated-tax')
 return b
}
module.exports={check}
