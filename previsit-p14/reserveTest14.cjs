'use strict'
const {session}=require('./reserve14.cjs')
const a={grant:'G',order:'A',principal:'C',recipient:'D',account:'B',currency:'CNY',purpose:'collection',id:'first',cents:600}
const ledger=session({...a,asOf:100,channel:'internal',complete:true,limit:1000,count:3,per:700,status:'active',start:10,end:110,history:[]})
const b={...a,id:'second'}
const rows=[ledger.attempt(a,100,0),ledger.attempt(b,100,0),ledger.attempt(b,100,1),ledger.attempt(a,100,1),ledger.attempt({...b,cents:400},100,1)]
if(rows.map(x=>x.why).join()!=='within-snapshot,stale-version,aggregate,duplicate-request,within-snapshot')throw Error('reservation')
module.exports=rows
