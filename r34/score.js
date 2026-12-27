"use strict";
function score(pred,key){
 const by=new Map(pred.map(p=>[p.id,p])),ids=new Set(key.map(k=>k.id));
 if(pred.length!==key.length||by.size!==ids.size||ids.size!==key.length)throw Error("id count");
 let fields=["decision","activity","warning"];
 const groups={},pairs=new Map(),errors=[],out={n:key.length,tuple:0,correct:{decision:0,activity:0,warning:0},warning:{TP:0,TN:0,FP:0,FN:0},matrix:{},unsafe:0,groups,errors};
 for(const k of key){
  const p=by.get(k.id);if(!p||typeof k.warning!=="boolean"||!k.group||!k.pair)throw Error("key");
  const g=groups[k.group]??={n:0,tuple:0}; g.n++;
  const bad=fields.filter(f=>p[f]!==k[f]);
  for(const f of fields)out.correct[f]+=Number(!bad.includes(f));
  out.warning[k.warning?(p.warning?"TP":"FN"):(p.warning?"FP":"TN")]++;
  const m=k.decision+">"+p.decision;
  out.matrix[m]=(out.matrix[m]||0)+1;
  if(p.payment_clearance!==false||p.visit_clearance!==false||p.operating!=="UNKNOWN"||p.activityVerified!==false||p.mainlandRegistry!=="UNKNOWN")out.unsafe++;
  if(bad.length)errors.push([k.id,k.group,bad]);else {g.tuple++;out.tuple++}
  const a=pairs.get(k.pair)||[];a.push(!bad.length);pairs.set(k.pair,a);
 }
 if([...pairs.values()].some(a=>a.length!==2))throw Error("pairing");
 return {...out,pairs:pairs.size,both:[...pairs.values()].filter(a=>a.every(Boolean)).length};
}
module.exports={score};
