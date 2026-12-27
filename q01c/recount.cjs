"use strict";
// Count de-identified search excerpts without storing a link, an invitation or a name.
// Input rows are [batchNumber, opaqueDocumentKey, binaryPhraseMask, domainEvidence].
// Five mask bits refer to trigger, single day, repetition, referral label and share label.
// A hit is a lexical observation only. No output of this code establishes identity.
function count(rows) {
  if(!Array.isArray(rows)) throw Error("array required")
  const byDocument=new Map(), byBatch=Array(10).fill(0)
  for(const row of rows) {
    if(!Array.isArray(row)||row.length!==4)throw Error("row")
    const [batch,id,mask,domain]=row
    if(!Number.isInteger(batch)||batch<1||batch>10||!Number.isInteger(id)||id<1||id>999||
       !Number.isInteger(mask)||mask<0||mask>31||![0,1].includes(domain)) throw Error("noncanonical fields")
    byBatch[batch-1]++
    const prev=byDocument.get(id)||0
    byDocument.set(id,prev|mask|(domain<<5))
  }
  const counts=[0,0,0,0,0]
  let any=0,twoOrMore=0,all=0,withDomain=0,domainRecords=0
  for(const bits of byDocument.values()) {
    let n=0
    for(let j=0;j<5;j++){const b=(bits>>j)&1;counts[j]+=b;n+=b}
    if(n>0)any++
    if(n>=2)twoOrMore++
    if(n===5)all++
    if(bits&32){domainRecords++;if(n)withDomain++}
  }
  return {raw:rows.length,byBatch,unique:byDocument.size,counts,any,twoOrMore,all,domainRecords,withDomain}
}
module.exports=count
if(require.main===module){
  const data=require("./observations.json")
  const result=count(data.rows)
  if(JSON.stringify(data.summary)!==JSON.stringify(result))throw Error("summary mismatch")
  console.log(JSON.stringify(result))
}
