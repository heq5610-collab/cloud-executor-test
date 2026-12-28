'use strict'
const {reconcile}=require('./p11.cjs')
function audit(rows,options={}){
 const ids=new Map(),back=new Map()
 const fail=error=>({error,loss:'UNKNOWN'})
 if(!Array.isArray(rows)||!rows.length)return fail('empty')
 for(const r of rows){
  if(!r||r.verified!==true||r.status!=='posted')continue
  if(typeof r.id!=='string'||r.id.trim()!==r.id||!r.id||!Number.isSafeInteger(r.cents)||r.cents<=0||![r.from,r.to].every(x=>typeof x==='string'&&x.trim()===x&&x.length)||r.from===r.to)return fail('invalid')
  const old=ids.get(r.id)
  if(old&&['from','to','kind','cents','ref'].some(k=>old[k]!==r[k]))return fail('conflict')
  ids.set(r.id,r)
 }
 if(!ids.size)return fail('no-proof')
 for(const r of ids.values()){
  if(r.kind==='refund'&&r.to==='U'){
   let p=ids.get(r.ref)
   if(!p||p.from!=='U'||p.kind!=='payment')return fail('unlinked')
   let sum=(back.get(r.ref)||0)+r.cents
   if(sum>p.cents)return fail('over-refund')
   back.set(r.ref,sum)
  }
 }
 const x=reconcile([...ids.values()],false)
 if(x.error)return fail(x.error)
 const pending=rows.filter(r=>r?.verified!==true||r.status!=='posted').length
 return {...x,excluded:pending,loss:options.complete===true&&options.lossConfirmed===true&&!pending&&x.paid>0?x.net:'UNKNOWN'}
}
module.exports={audit}
