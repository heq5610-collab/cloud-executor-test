'use strict'
// Run from the repository root with node q01d/audit.cjs. No input files from a device.
const a=require('./observations.json')
const b=require('./followup.json')
const first=require('./recount.cjs')
const unique=xs=>new Set(xs).size
function check(ok,what){if(!ok)throw Error(what)}
const urlIds=xs=>new Set(xs.map(t=>t[1]))
const ids=urlIds(b.rows)
const firstIds=urlIds(a.rows)
const batches=new Set(b.rows.map(t=>t[0]))
const q=[...batches,...b.emptyGroups,...b.blockedGroups]
const m=b.summary
check(q.length===m.queries&&unique(q)===q.length&&q.every(x=>Number.isInteger(x)&&x>=1&&x<=q.length),'query coverage')
check(batches.size===m.resultGroups&&b.emptyGroups.length===m.empty&&b.blockedGroups.length===m.blocked,'query status')
check(b.rows.every(r=>r.length===7&&r.every((x,i)=>Number.isInteger(x)&&x>=(i<2?1:0)&&x<=[m.queries,m.urls,127,3,1,3,1][i])),'invalid field')
check(ids.size===m.urls&&b.rows.length===m.excerpts,'follow-up size')
check(b.overlapPairs.every(([x,y])=>firstIds.has(x)&&ids.has(y))&&[0,1].every(i=>unique(b.overlapPairs.map(p=>p[i]))===m.overlapUrls)&&b.overlapPairs.length===m.overlapUrls,'URL intersection')
check(first.urls+ids.size-m.overlapUrls===m.combinedDistinctUrls,'URL union')
const merged=new Map()
for(const [,id,words,dom,brand,pkg,version] of b.rows){
  const rec=merged.get(id)||[0,0,0,0,0]
  ;[words,dom,brand,pkg,version].forEach((v,k)=>{rec[k]|=v})
  merged.set(id,rec)
}
const hit=test=>[...merged].filter(([id,r])=>test(...r)).map(([id])=>id).sort((x,y)=>x-y)
const domains=hit((w,d)=>d)
check(JSON.stringify(domains)===JSON.stringify(m.domainURLs)&&b.rows.filter(r=>r[3]).length===m.domainExcerpts,'domain counts')
const linked=hit((w,d,n,p)=>d&&(n||p))
const match=hit((w,d,n,p,v)=>n&&p&&v)
const clusters=match.map(id=>[id,merged.get(id)[3]])
check(!first.domainUrls&&!linked.length&&!hit((w,d)=>d&1).length,'domain conclusion')
check(!hit(w=>w&14).length,'specific wording check')
check(JSON.stringify(clusters)===JSON.stringify([[55,1],[84,1],[96,2]]),'name/version/package group')
check(first.orderedPlusHeadingSameUrl.length===1&&b.overlapPairs.some(([x,y])=>x===first.orderedPlusHeadingSameUrl[0]&&y===55),'candidate continuity')
module.exports={excerpts:first.excerpts+m.excerpts,distinctUrls:m.combinedDistinctUrls,linked,domains,clusters}
if(require.main===module)console.log(JSON.stringify(module.exports,null,2))
