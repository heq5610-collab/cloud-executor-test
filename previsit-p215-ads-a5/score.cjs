"use strict";
// Independent maximum one-to-one matching. Every eligible gold has a distinct prediction.
function score(pred,gold){
 const rows=[];
 for(const view of ["full","union"])for(const model of ["a4","a5"]){
  const P=pred.flatMap(r=>r[view][model].map(t=>({...t,id:r.id,role:r.role})));
  function match(kind){
   const chosen=new Map();
   function visit(k,seen){
    const [id,x,y,value,role]=gold[k];
    for(let i=0;i<P.length;i++){
     const a=P[i];
     if(seen.has(i)||a.id!==id||Math.abs(a.x-x)>10||Math.abs(a.y-y)>6||
       (kind>0&&value!==a.value)||(kind>1&&role!==a.role))continue;
     seen.add(i);
     if(!chosen.has(i)||visit(chosen.get(i),seen)){chosen.set(i,k);return true}
    }
    return false;
   }
   gold.forEach((_,k)=>visit(k,new Set()));
   return [...chosen.values()].sort((a,b)=>a-b);
  }
  const good=match(1);
  rows.push({view,model,gold:gold.length,candidates:P.length,position:match(0).length,
   exact:good.length,spurious:P.length-good.length,missIndexes:gold.map((_,i)=>i).filter(i=>!good.includes(i)),
   withRole:match(2).length,unknown:P.filter(a=>a.role==="UNKNOWN").length});
 }
 return rows;
}
if(typeof module!=="undefined")module.exports=score;
