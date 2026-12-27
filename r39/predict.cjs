"use strict";
const prev=require("../r38/rules.cjs"),now=require("./rules.cjs");
function predict(rows){
 const ids=new Set();
 return rows.map(row=>{
  if(!Array.isArray(row)||row.length!==2||row.some(x=>typeof x!=="string"||!x.trim()||x.length>2000)||ids.has(row[0]))throw Error("invalid blind input");
  const [id,text]=row;ids.add(id);
  const run=v=>{const r=v.classify([text]);if(!["STOP","VERIFY","INFO","UNKNOWN"].includes(r.level))throw Error("level");
   return {...r,label:r.level==="UNKNOWN"?"U":r.level==="INFO"?"N":"R"}};
  return {id,r38:run(prev),r39:run(now)};
 });
}
module.exports={predict};
