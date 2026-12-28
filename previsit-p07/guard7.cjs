'use strict'
// Post-test containment only. No independent acceptance.
const latest=require('./p072.cjs').check
const baseline=require('../previsit-p06/p061.cjs').check
function check(url,parts){
 const b=latest(url,parts)
 if(b.why==='schema'||['S','V'].includes(b.level))return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 if(/(?:^|[，,。；;！!]|但|仍需|还得)(?:请|你|需要|必须|得|先|再|另|向客服)*(?:付|交|缴|转|汇|打款).{0,6}(?:解冻费|解冻金|保证金|校验款|验证金)/.test(n))return {level:'S',why:'explicit-fee',clearance:false}
 const x=baseline(url,parts)
 return ['S','V'].includes(x.level)?x:b
}
module.exports={check}
