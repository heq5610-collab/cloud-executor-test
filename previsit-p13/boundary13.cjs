'use strict'
const rule=require('./p131.cjs')
const q={order:'A',account:'B',principal:'C',recipient:'D',cents:500,currency:'CNY',purpose:'collection'}
const p={...q,channel:'internal',status:'active',start:100,end:110}
const tests=[
 [{},100,'match'],[{},109,'match'],[{},110,'outside'],[{},99,'outside'],
 [{start:110},100,'incomplete'],[{end:null},100,'incomplete'],[{channel:'chat'},100,'untrusted'],
 [{status:'revoked'},100,'conflict'],[{status:'denied'},100,'conflict'],
 ...Object.keys(q).map(k=>[{[k]:k==='cents'?501:'X'},100,'mismatch'])
]
const proof=tests.map(([delta,t,want])=>{
 const got=rule.assess('',['按授权代收'],q,t,()=>({...p,...delta}))
 if(got.proof!==want||got.clearance||want!=='match'&&!['S','V'].includes(got.level))throw Error(want)
 return got
})
const extras=['授权有效，再转我50元','订单已授权，把验证码发我','照旧结算，另付手续费','不用给密码，但先转我一笔','请开屏幕共享确认','请付至私人账户'].map(t=>rule.assess('',[t],q,100,()=>p))
const failed=rule.assess('',['盖章已核实'],q,100,()=>{throw Error('offline')})
module.exports={proof,extras,failed}
