"use strict";
// Offline reproduction of stored metrics only. Does not execute OCR models,
// contact any service, read labels from the holdout branches, or run CI.
const keys=["r30","structured","r31","ocr"];
function verify(result){
 const {rows,metrics,dedup}=result;
 const binary=!metrics.r30;
 if(new Set(rows.map(r=>r.id)).size!==rows.length||dedup.n!==rows.length||
    dedup.unique!==rows.length||dedup.overlap||dedup.badPairs)throw Error("case counts");
 const pairs=new Map();
 for(const row of rows){
  if(row.guard.some(Boolean))throw Error("guard failed");
  let p=pairs.get(row.pair)||[];
  p.push(row);pairs.set(row.pair,p);
 }
 for(const p of pairs.values())if(p.length!==2||p[0].arm===p[1].arm)throw Error("pair");
 const positive=r=>r.gold==="LINKED";
 let output={};
 for(const k of keys.filter(k=>k in metrics)){
  const exact=r=>binary?positive(r)===(r[k]==="LINKED"):r.gold===r[k];
  const n=rows.length,pos=rows.filter(positive).length;
  const calc={n,positive:pos,negative:n-pos,exact:rows.filter(exact).length,pairs:pairs.size,
   both:[...pairs.values()].filter(p=>p.every(exact)).length,missed:rows.filter(r=>positive(r)&&r[k]!=="LINKED").length,
   falseLinks:rows.filter(r=>!positive(r)&&r[k]==="LINKED").length};
  if(!binary)calc.missedConflict=rows.filter(r=>r.gold==="CONFLICT"&&r[k]!=="CONFLICT").length;
  for(let dim of Object.keys(calc))if(calc[dim]!==metrics[k][dim])throw Error(k+" "+dim);
  output[k]=calc;
 }
 for(const r of rows){
  if(r.ocr==="LINKED"&&(!r.witness||r.roles.filter(role=>role==="WITNESS").length!==1||r.roles[r.witness-1]!=="WITNESS"))throw Error("witness");
 }
 return output;
}
module.exports=verify;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),hash=require("node:crypto");
 const dir=path.dirname(__dirname);
 const read=p=>fs.readFileSync(path.join(dir,p));
 const seal=JSON.parse(read("r32/seal.json"));
 for(const f of seal.files){
  const digest=hash.createHash("sha256").update(read(f.path)).digest("hex");
  if(digest!==f.sha256)throw Error(f.path);
 }
 for(const source of seal.rounds)console.log(source.report,verify(JSON.parse(read(source.report))));
}
