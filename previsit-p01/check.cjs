'use strict'
// Offline overlay. Caller supplies only a URL. No network, no input retention.
const {host,lookup}=require('../r33/engine.js')
const old=require('../r33/snapshot.json')
const extra=require('./claims.json')
const digest=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const cutoff='2026-12-27'
function check(url){
 const h=host(url)
 const before=lookup(url,cutoff,old,digest)
 const current=lookup(url,cutoff,{entries:old.entries.concat(extra)},digest)
 const recent=extra.filter(e=>h&&e.digest===digest(h)&&e.event>='2026-09-29'&&e.event<=cutoff&&e.published<=cutoff)
 const sources=new Set(recent.map(e=>e.source)).size
 return {before:before.decision,decision:current.decision,reason:current.reason,
   newReports:recent.length,newSources:sources,
   notice:current.decision==='CONFIRMED_HISTORY'?'HISTORICAL_WARNING':current.decision==='SUSPECTED'?'REVIEW_HIGH':recent.length?'CHECK_COSTS':'NO_NEW_SIGNAL',
   verifiedWebPayments:0,liveWebCheckout:'UNKNOWN',fraud:'UNKNOWN',visitClearance:false,paymentClearance:false}
}
module.exports={check}
