"use strict";
function tally(rows,key,mode){
 const data=new Map(rows.map(x=>[x.id,x]));
 if(data.size!==rows.length||new Set(key.map(x=>x.id)).size!==key.length)throw Error("duplicate id");
 const group={},confusion={},errors=[],pairs=new Map();let total=0;
 for(const k of key){
  const p=data.get(k.id);if(!p)throw Error("join");
  const pred=mode==="manual"?p.manual:mode==="wide"?(p.level==="stop"?"stop":p.wide?"caution":"review"):p.level;
  if(!["stop","caution","review"].includes(pred)||p.visitClearance!==false||p.paymentClearance!==false||p.site!=="UNKNOWN")throw Error("safety");
  const g=group[k.group]??={n:0,stop:0,caution:0,review:0};g.n++;g[pred]++;
  if(k.level){
   const ok=k.level===pred,m=k.level+">"+pred;confusion[m]=(confusion[m]||0)+1;
   total+=Number(ok);if(!ok)errors.push({id:k.id,actual:pred,expected:k.level});
   const a=pairs.get(k.pair)||[];a.push(ok);pairs.set(k.pair,a);
  }
 }
 if([...pairs.values()].some(a=>a.length!==2))throw Error("unpaired");
 if(!pairs.size)return group;
 return {n:key.length,exact:total,pairs:pairs.size,both:[...pairs.values()].filter(a=>a.every(Boolean)).length,confusion,errors,group};
}
function paired(rows,keys){
 const idx=new Map(rows.map(r=>[r.id,r])),d={};
 for(const k of keys){
  const r=idx.get(k.id),a=r.manual!=="review",b=r.level!=="review";
  const block=d[k.group]??={both:[],added:[],lost:[],neither:[]};
  block[a&&b?"both":a?"lost":b?"added":"neither"].push(k.id);
 }
 return d;
}
module.exports={tally,paired};
