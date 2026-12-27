"use strict";
// Synthetic archives only. No inference. Receives parsed source JSON, frozen
// rows, frozen summary. Re-derive totals using exact source coordinates.
module.exports=function audit(cases,rows,summary,model){
 const seen=new Set(),data=new Map(cases.map(x=>[x.id,x])),pairs=new Map();
 function assert(x,msg){if(!x)throw Error(msg)}
 const result={n:0,tp:0,gold:0,predicted:0,wrongDoc:0,badOffsets:0,exact:0,correct:0,falseLink:0,missedConflict:0,matchedPairs:0,docMistakePages:0};
 const byDocs={};
 for(let r of rows){
  let c=data.get(r.id);
  assert(c&&c.proof===r.y&&!seen.has(r.id)&&r.pair===c.pair,r.id);seen.add(r.id);
  const sorted=c.spans.map(q=>[q.doc,q.key,q.start,q.end].join("_")).sort();
  const found=r.anchors.map(a=>a.slice(0,4).join("_")).sort();
  let t=c.text,T=0,badDoc=0;
  for(let [d,k,a,b,line,col] of r.anchors.concat(r.events)){
   const before=t.slice(0,a).split("\n");
   if(a<0||a>=b||b>t.length||before.length!==line||before.at(-1).length+1!==col)result.badOffsets++;
  }
  for(let a of r.anchors){
   if(sorted.includes(a.slice(0,4).join("_")))T++;
   if(c.spans.some(q=>q.start===a[2]&&q.end===a[3]&&q.doc!==a[0]))badDoc++;
  }
  assert(T===r.tp&&found.length===r.predicted&&sorted.length===r.gold,r.id+" counts");
  let num=Math.max(0,...c.spans.map(q=>q.doc));
  let g=byDocs[num]??={pages:0,correct:0,linked:0,falseLink:0,wrongDoc:0};
  g.pages++;g.wrongDoc+=badDoc;
  if(r[model]==="LINKED"){g.linked++;if(c.proof!=="LINKED"){g.falseLink++;result.falseLink++}}
  if(c.proof==="CONFLICT"&&r[model]!==c.proof)result.missedConflict++;
  if(r[model]===c.proof){g.correct++;result.correct++}
  result.n++;result.gold+=sorted.length;result.predicted+=found.length;result.tp+=T;result.wrongDoc+=badDoc;
  if(badDoc)result.docMistakePages++;
  if(JSON.stringify(sorted)===JSON.stringify(found))result.exact++;
  if(!pairs.has(c.pair))pairs.set(c.pair,[]);pairs.get(c.pair).push(r);
 }
 assert(cases.length===rows.length,"size");
 for(let [k,v] of pairs){assert(v.length===2&&v[0].arm!==v[1].arm,k);if(v.every(x=>x[model]===x.y))result.matchedPairs++}
 for(let k of Object.keys(summary.metrics))if(k in result)assert(summary.metrics[k]===result[k],"summary "+k);
 assert(summary.paired[model].both===result.matchedPairs&&summary.paired[model].correct===result.correct,"paired");
 return {result,byDocs};
};