"use strict";
function score(pred,gold){
 if(pred.length!==3||gold.length!==3||pred.some((p,i)=>p.id!==gold[i].id||p.id!=="P"+(i+1)))throw Error("id");
 function match(labels,hits,mode){
   const used=Array(hits.length).fill(-1);
   function add(i,seen){
     const [x,y,value]=labels[i];
     for(let j=0;j<hits.length;j++){
       const a=hits[j];
       if(seen.has(j)||Math.abs(x-a.x)>20||Math.abs(y-a.y)>12)continue;
       if(mode==="signed"&&value!==a.candidate)continue;
       if(mode==="magnitude"&&value.replace(/^-/,"")!==a.candidate.replace(/^-/,""))continue;
       seen.add(j);
       if(used[j]<0||add(used[j],seen)){used[j]=i;return true}
     }
     return false;
   }
   labels.forEach((_,i)=>add(i,new Set()));
   return used;
 }
 const rows=[];
 for(const detector of ["legacy","candidate"])for(const method of ["full","bands"]){
   const totals={targets:0,raw:0,unique:0,located:0,magnitude:0,exact:0,missed:0,unmatched:0};
   const items=pred.map((p,i)=>{
     const refs=gold[i].reference;
     const raw=method==="full"?p[detector].full:Object.values(p[detector].bands).flat();
     const hits=[...new Map(raw.map(({x,y,candidate})=>[JSON.stringify([x,y,candidate]),{x,y,candidate}])).values()];
     const count=mode=>match(refs,hits,mode).filter(j=>j>=0).length;
     const exact=count("signed");
     const r={targets:refs.length,raw:raw.length,unique:hits.length,located:count("location"),magnitude:count("magnitude"),exact,missed:refs.length-exact,unmatched:hits.length-exact};
     for(const k in totals)totals[k]+=r[k];
     return {id:p.id,...r,hits,referenceIndex:match(refs,hits,"signed")};
   });
   rows.push({detector,method,totals,items});
 }
 return rows;
}
if(typeof module!=="undefined")module.exports=score;
