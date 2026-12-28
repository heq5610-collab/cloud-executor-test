'use strict'
const {inspect}=require('./p14.cjs')
const q={grant:'G',order:'A',principal:'C',recipient:'D',account:'B',currency:'CNY',purpose:'collection',id:'new',cents:400}
const p={...q,asOf:100,channel:'internal',complete:true,limit:1000,count:3,per:700,status:'active',start:10,end:110}
const e={id:'old',grant:'G',state:'pending',at:80,cents:600}
const tests=[
 [{},{},[e],'within-snapshot'],[{cents:401},{},[e],'aggregate'],
 [{cents:401},{},[{...e,state:'refunded'}],'aggregate'],[{},{},[e,e],'within-snapshot'],
 [{},{},[e,{...e,cents:500}],'conflicting-id'],[{},{},[e,{...e,state:'paid'}],'conflicting-id'],
 [{id:'old'},{},[e],'duplicate-request'],[{cents:701},{},[],'per-payment'],
 [{},{asOf:99},[],'snapshot'],[{},{complete:false},[],'snapshot'],
 [{},{status:'revoked'},[],'revoked'],[{},{end:100},[],'expired'],
 [{},{start:100},[],'within-snapshot'],[{},{account:'x'},[],'binding'],
 [{},{channel:'chat'},[],'no-evidence'],[{},{},[{...e,at:101}],'event'],
 [{cents:0},{},[],'invalid'],[{},{},[{...e,grant:'other'}],'event']
]
const results=tests.map(([dq,dp,history,w])=>{
 const x=inspect({...q,...dq},100,()=>({...p,...dp,history}))
 if(x.why!==w||x.clearance)throw Error(w)
 return x.why
})
// Two independent reads cannot serialize decisions. Recheck the second after holding the first.
const first={...q,id:'first',cents:600},second={...q,id:'second',cents:600}
const compare=[inspect(first,100,()=>({...p,history:[]})),inspect(second,100,()=>({...p,history:[]})),inspect(second,100,()=>({...p,history:[{...e,id:first.id,at:100}]}))]
if(compare.map(x=>x.level).join('')!=='IIS')throw Error('race')
module.exports={results,compare}
