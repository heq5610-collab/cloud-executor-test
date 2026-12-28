'use strict'
// Development only. Text cannot set independent evidence. Never converts a payment to cleared.
const base=require('./p122.cjs')
function assess(url,parts,request,lookup){
 const b=base.check(url,parts)
 if(!b.switched)return {...b,review:'not-triggered'}
 const chain=parts.join('。')
 if(/拒绝|否认|没委托|没授权|未核|自称|陌生|不同意|不符|别查|不用核|没联系|失联|验证码|屏幕共享/.test(chain))return {...b,level:'S',review:'conflict'}
 const valid=x=>typeof x==='string'&&x.trim()===x&&x.length>0
 if(lookup&&typeof lookup==='function'&&request&&['caseId','accountId','orderId'].every(k=>valid(request[k]))){
  const proof=lookup(request.caseId)
  if(proof&&proof.independent===true&&proof.current===true&&['caseId','accountId','orderId'].every(k=>request[k]===proof[k]))return {...b,review:'matched-record'}
 }
 return {...b,level:b.level==='S'?'S':'V',review:'unverified'}
}
module.exports={assess}
