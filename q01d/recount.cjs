'use strict'
// Offline only. Counts public aggregate indicators, never performs a lookup.
function recount(rows){
  if(!Array.isArray(rows)||!rows.length)throw Error('empty')
  const ids=new Map(), batches=Array(25).fill(0)
  let together=0
  for(const r of rows){
    if(!Array.isArray(r)||r.length!==7||!r.every((x,i)=>Number.isInteger(x)&&x>=(i<2?1:0)&&x<=[25,rows.length,127,31,1,1,1][i]))throw Error('bad row')
    const [q,id,terms,nav,host,day,repeat]=r
    if((terms&64)&&nav!==31)throw Error('inconsistent navigation')
    const v=ids.get(id)||[0,0,0,0,0]
    for(let i=0;i<5;i++)v[i]|=r[i+2]
    ids.set(id,v)
    batches[q-1]++
    if((terms&65)===65)together++
  }
  const hit=fn=>[...ids].filter(([id,v])=>fn(...v)).map(([id])=>id)
  return {
    excerpts:rows.length, urls:ids.size, batches,
    termsByUrl:[1,2,4,8,16,32,64].map(n=>hit(t=>t&n).length),
    allFiveAnyOrder:hit((t,n)=>n===31),
    orderedPlusHeadingSameExcerpt:together,
    orderedPlusHeadingSameUrl:hit(t=>(t&65)===65),
    domainUrls:hit((t,n,d)=>d).length,
    singleDayUrls:hit((t,n,d,s)=>s).length,
    stackingUrls:hit((t,n,d,s,k)=>k).length,
    dayAndStackUrls:hit((t,n,d,s,k)=>s&&k).length
  }
}

const dataset=require('./observations.json')
const counts=recount(dataset.rows)
if(JSON.stringify(counts)!==JSON.stringify(dataset.summary))throw Error('count mismatch')
module.exports=counts
if(require.main===module)console.log(JSON.stringify(counts,null,2))
