"use strict";
const prev=require("../r38/rules.cjs"),now=require("./rules.cjs");
const {refine}=require('./refine.cjs');
function predict(rows){
 const ids=new Set();
 return rows.map(row=>{
  if(!Array.isArray(row)||row.length!==2||row.some(x=>typeof x!=="string"||!x.trim()||x.length>2000)||ids.has(row[0]))throw Error("invalid blind input");
  const [id,text]=row;ids.add(id);
  const run=v=>{const r=v.classify([text]);if(!["STOP","VERIFY","INFO","UNKNOWN"].includes(r.level))throw Error("level");
   return {...r,label:r.level==="UNKNOWN"?"U":r.level==="INFO"?"N":"R"}};
  const r38=run(prev),r39=run(now);
  const adjusted=refine(text,r39,r38);
  const r391=run({classify:()=>adjusted});
  return {id,r38,r39,r391};
 });
}
module.exports={predict};
