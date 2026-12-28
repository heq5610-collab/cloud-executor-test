'use strict'
const guard=require('./guard9.cjs')
function check(url,parts){
 const b=guard.check(url,parts)
 if(b.why==='schema')return b
 const n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 if(/^(?:我|我方|公司|平台|商家)(?:替你|帮你|为你)(?:先)?垫(?:付)?(?:\d+(?:\.\d+)?|[零一二两三四五六七八九十百千万]+)(?:元|块)?[。！!]?$/.test(n))return {level:'I',why:'explicit-sender-advance',clearance:false}
 return b
}
module.exports={check}
