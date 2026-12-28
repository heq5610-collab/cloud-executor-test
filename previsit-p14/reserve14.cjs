'use strict'
// Process-local simulation only. No database, network or payment.
const {inspect}=require('./p14.cjs')
function session(seed){
 let state=JSON.parse(JSON.stringify(seed)),version=0
 function attempt(q,time,expectedVersion){
  if(version!==expectedVersion)return {level:'V',why:'stale-version',clearance:false,version}
  const r=inspect(q,time,()=>state)
  if(r.level==='I'){
   state.history.push({grant:q.grant,id:q.id,cents:q.cents,state:'pending',at:time})
   version++
  }
  return {...r,version}
 }
 return {attempt}
}
module.exports={session}
