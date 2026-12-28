'use strict'
const prior=require('./p162.cjs')
function assess(url,parts){
 const b=prior.assess(url,parts)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const out=(level,why)=>({...b,level,why,clearance:false})
 if(/送我|刷给我|给我送|给我刷|给我买/.test(n)&&/微信|号码|见面|电话|加你|联系/.test(n)&&!/不用送|别送|不送也/.test(n))return out('V','implied-exchange')
 if(/续|年费|充值|办卡|开会员/.test(n)&&/就只|只跟你|只和你|只陪你|专属恋人/.test(n))return out('V','paid-exclusivity')
 if(/只是特效|是付费玩法|只延长通话/.test(n)&&!/才|必须|否则|再充|先付|转我|给我|发我|解锁|补|先送|先刷|充钱|交钱|加钱/.test(n))return out('I','feature-only')
 return b
}
module.exports={assess}
