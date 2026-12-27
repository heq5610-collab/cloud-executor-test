"use strict";
// Committed before opening inputs. No outcome, domain, article metadata or row ID enters classify().
function classify(entry,before,old,engine){
 const one=list=>{
  let level="review",at=null,signals=[],firstAlert=null,firstStop=null;
  for(const [i,s] of list.entries()){
   const p=old.inspect(s);
   if(!firstAlert&&p.level!=="review")firstAlert=i+1;
   if(!firstStop&&p.level==="stop")firstStop=i+1;
   if(level==="review"&&p.level!=="review"||level==="caution"&&p.level==="stop"){
    level=p.level;at=i+1;signals=p.signals;
   }
  }
  return {level,signals,at,firstAlert,firstStop};
 };
 const phase=list=>({A:one(list),B:engine.check(list,1),C:engine.check(list,3)});
 return {entry:phase(entry),pre:phase([...entry,...before])};
}
function predict(rows,old,engine){
 if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error("duplicate input");
 return rows.map(({id,entry,before})=>{
  if(!Array.isArray(entry)||!Array.isArray(before))throw Error("missing phase");
  const p=classify(entry,before,old,engine);
  for(const a of [p.entry,p.pre])if(Object.values(a).some(x=>x.signals.includes("INPUT")))throw Error("bad input");
  return {id,...p};
 });
}
module.exports={classify,predict};