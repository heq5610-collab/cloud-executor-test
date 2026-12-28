'use strict'
const {audit}=require('./ledger11.cjs')
const p=(id,from,to,cents,kind='payment',ref)=>({id,from,to,cents,kind,ref,verified:true,status:'posted'})
const a=p('a','U','P',50000),b=p('b','U','M',30000),c=p('c','P','M',48000),r=p('r','P','U',10000,'refund','a'),s=p('s','M','U',5000,'refund','a')
const cases=[
 [[a,b,c,r,s,r],65000],[[s,r,a,b,c],65000],[[a,r,{...s,status:'promised'}],'UNKNOWN'],[[a,{...r,verified:false}],'UNKNOWN'],[[a,b,{...r,cents:51000}],'over-refund'],[[a,{...r,ref:'x'}],'unlinked'],[[a,r,{...r,cents:1}],'conflict'],[[a,r],40000],[[a,r], 'UNKNOWN',false],[[a,{...r,cents:50000}],0],[[c],'UNKNOWN'],[[a,{...s,cents:-1}],'invalid']]
module.exports=cases.map(([rows,expected,complete=true])=>{
 const z=audit(rows,{complete,lossConfirmed:complete})
 if((z.error||z.loss)!==expected)throw Error(JSON.stringify(z))
 return z
})
