"use strict";
// Blind input only. All three versions use the same payload. Labels and sources excluded.
const v38=require("./rules.cjs");
const v37=require("../r37/rules-1.cjs"),v0=require("../r37/rules.cjs"),v36=require("../r36/engine-1.js");
function predict(rows,staged=false){
 const seen=new Set();
 function run(parts){
  const old=v36.check(parts.filter(Boolean),3).level;
  const p=v37.assess(parts,v0,v36), now=v38.classify(parts);
  function pack(out){return {...out,label:out.level==="INFO"?"N":out.level==="UNKNOWN"?"U":"R",base:old,baselineAlert:old!=="review"}}
  return {r38:pack(now),r371:pack(p)};
 }
 return rows.map(row=>{
  if(!Array.isArray(row)||row.length!==(staged?3:2)||row.some(x=>typeof x!=="string"||x.length>2000)||!row[0]||!row[1].trim()||seen.has(row[0]))throw Error("input schema");
  const [id,...parts]=row;seen.add(id);
  return {id,...(staged?{entry:run([parts[0]])}:{}),pre:run(parts)};
 });
}
function project(pred,stage,version){
 return pred.map(o=>({id:o.id,[stage]:o[stage][version]}));
}
module.exports={predict,project};
