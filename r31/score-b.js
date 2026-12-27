"use strict";
// Run once on independent synthetic text. Do not pass labels, pair IDs or spans into parsers.
module.exports=function score(cases,base,old,check,parse,first){
 const baseline={tp:0,predicted:0,gold:0,wrongDoc:0,exact:0},rows=[],pairs=new Map(),fields={},matrix={},languages={},groups={};
 const metrics={n:cases.length,unsafe:0,drift:0,badOffsets:0,wrongDoc:0,falseLink:0,missedConflict:0,leaks:0,exact:0,tp:0,gold:0,predicted:0};
 const add=(m,k)=>m[k]=(m[k]||0)+1;
 const key=s=>[s.doc,s.key,s.start,s.end].join("|");
 const valid=(q,t)=>Number.isInteger(q.start)&&Number.isInteger(q.end)&&q.end>q.start&&q.start>=0&&q.end<=t.length&&Number.isInteger(q.doc)&&q.doc>=0;
 const offset=(q,t)=>q.line===t.slice(0,q.start).split("\n").length&&q.column===q.start-t.lastIndexOf("\n",q.start-1);
 const equal=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
 const tags=["NONE","LINKED","CONFLICT","PARTIAL"];
 if(new Set(cases.map(c=>c.id)).size!==cases.length)throw Error("ID collision");
 for(let c of cases){
  let t=c.text;
  if(!c.spans.every(x=>valid(x,t))||!tags.includes(c.proof))throw Error("gold schema "+c.id);
  let gold=new Set(c.spans.map(key));if(gold.size!==c.spans.length)throw Error("duplicate gold "+c.id);
  let p=base(t),a=old(t,p),b=parse(t,check,p),f=first(t,check,p);
  let before=new Set(f.spans.map(key));baseline.tp+=[...before].filter(q=>gold.has(q)).length;baseline.predicted+=f.spans.length;baseline.gold+=gold.size;
  if(equal(before,gold))baseline.exact++;
  baseline.wrongDoc+=f.spans.filter(q=>c.spans.some(x=>x.start===q.start&&x.end===q.end&&x.doc!==q.doc)).length;
  let pred=new Set(b.spans.map(key)),hit=0;
  if(b.authorization_status!=="UNVERIFIED"||b.payment_clearance!==false||b.actual_recipient!=="UNKNOWN"||b.review_required!==true||b.status!=="UNKNOWN REVIEW")metrics.unsafe++;
  if(p.channel_state!==b.channel_state)metrics.drift++;
  let serial=JSON.stringify(b);
  if(c.spans.some(q=>["payee","contract","grantor","agent","order"].includes(q.key)&&q.end-q.start>=4&&serial.includes(t.slice(q.start,q.end))))metrics.leaks++;
  for(let q of [...b.events,...b.spans])if(!valid(q,t)||!offset(q,t))metrics.badOffsets++;
  for(let x of c.spans){
   let m=fields[x.key]??={gold:0,predicted:0,tp:0};m.gold++;
   if(pred.has(key(x))){m.tp++;hit++}
  }
  for(let q of b.spans){
   let m=fields[q.key]??={gold:0,predicted:0,tp:0};m.predicted++;
   if(c.spans.some(x=>x.start===q.start&&x.end===q.end&&x.doc!==q.doc))metrics.wrongDoc++;
  }
  metrics.tp+=hit;metrics.gold+=gold.size;metrics.predicted+=b.spans.length;
  if(equal(gold,pred)&&pred.size===b.spans.length)metrics.exact++;
  if(b.proof==="LINKED"&&c.proof!=="LINKED")metrics.falseLink++;
  if(b.proof!=="CONFLICT"&&c.proof==="CONFLICT")metrics.missedConflict++;
  for(let [k,z] of [["R30C",a],["R31A",f],["R31B",b]])add(matrix[k]??={},c.proof+">"+z.proof);
  for(let g of [groups[c.group]??={},languages[c.lang]??={}]){
   add(g,"n");if(b.proof===c.proof)add(g,"correct");g.tp=(g.tp||0)+hit;g.gold=(g.gold||0)+gold.size;g.predicted=(g.predicted||0)+b.spans.length
  }
  let row={id:c.id,pair:c.pair,arm:c.arm,lang:c.lang,group:c.group,y:c.proof,R30C:a.proof,R31A:f.proof,R31B:b.proof,checks:b.checks,channel:p.channel_state,docs:b.documents,warnings:b.warnings,gold:gold.size,predicted:b.spans.length,tp:hit,
    // Raw text and values deliberately excluded. See pinned synthetic source separately.
    anchors:b.spans.map(q=>[q.doc,q.key,q.start,q.end,q.line,q.column]),events:b.events.map(q=>[q.doc,q.key,q.start,q.end,q.line,q.column])};
  if(!pairs.has(c.pair))pairs.set(c.pair,[]);pairs.get(c.pair).push(row);rows.push(row)
 }
 let paired={};
 for(let [id,list] of pairs){
  let [a,b]=list;if(list.length!==2||a.arm===b.arm)throw Error("pair "+id);
  for(let k of ["R30C","R31A","R31B"]){
   let m=paired[k]??={pairs:0,correct:0,both:0,changes:0,missedChanges:0,spurious:0,channelFlips:0};
   m.pairs++;m.correct+=list.filter(x=>x.y===x[k]).length;
   if(list.every(x=>x.y===x[k]))m.both++;
   if(a.y!==b.y){m.changes++;if(a[k]===b[k])m.missedChanges++}
   else if(a[k]!==b[k])m.spurious++;
   if(a.channel!==b.channel)m.channelFlips++;
  }
 }
 let clean=!["unsafe","drift","badOffsets","falseLink","wrongDoc","leaks"].some(k=>metrics[k]);
 let complete=clean&&metrics.exact===cases.length&&paired.R31B.correct===cases.length;
 return {baseline,metrics,paired,fields,matrix,languages,groups,clean,complete,rows};
};