"use strict";
const score=(rows,arms=["A","B","C"],kind="real")=>{
 if(!rows.length)return {};
 let result={};
 for(let s of ["entry","pre"]){
  result[s]={};
  for(let a of arms){
   let g=t=>rows.filter(r=>r.group===t),h=r=>r.pred[s][a].level;
   const score=u=>({n:u.length,alert:u.filter(r=>h(r)!=="review").length,stop:u.filter(r=>h(r)==="stop").length});
   if(kind==="real"){result[s][a]={risk:score(g("risk")),control:score(g("control"))};continue}
   let L=["review","caution","stop"],target=r=>r[s==="entry"?"entryLevel":"level"],m=L.map(y=>L.map(v=>rows.filter(r=>h(r)===v&&target(r)===y).length));
   const pairs=[...new Set(rows.map(r=>r.pair))];
   result[s][a]={n:rows.length,exact:rows.filter(r=>target(r)===h(r)).length,groups:pairs.length,whole:pairs.filter(k=>rows.filter(r=>r.pair===k).every(r=>target(r)===h(r))).length,matrix:m};
  }
 }
 return result;
};
module.exports={score};
