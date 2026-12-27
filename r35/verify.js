"use strict";
// git fetch origin must have brought the pinned research branches into the clone.
// node r35/verify.js <sealed commit> <sha256 of r35/seal.json>
// No requests or executions of embedded web code. Reads the committed predictions.
const {execFileSync}=require("node:child_process"),{createHash}=require("node:crypto");
const [commit,pin]=process.argv.slice(2);
function ok(v,k){if(!v)throw Error(k)}
function read(ref,p){
 ok(/^[0-9a-f]{40}$/.test(ref)&&/^[a-zA-Z0-9_./-]+$/.test(p)&&!p.includes(".."),"git object");
 return execFileSync("git",["show",ref+":"+p],{encoding:"utf8",maxBuffer:3000000});
}
const hash=s=>createHash("sha256").update(s).digest("hex");
const receipt=read(commit,"r35/seal.json");
ok(hash(receipt)===pin,"receipt");
const seal=JSON.parse(receipt),files={};
for(const f of [...seal.files,...seal.external]){
 const data=read(f.path.startsWith("r35/")?commit:f.ref,f.path);
 ok(hash(data)===f.sha256&&Buffer.byteLength(data)===f.bytes,f.path);
 files[f.path]=data;
}
function json(path){return JSON.parse(files[path+".json"])}
const tab=k=>json("r35/"+k);
function checkTriple(group,pred,arm,score){
 const key=json("r35-"+group+"/key"),by=new Map(pred.map(r=>[r.id,r]));
 const pairs=new Map();let count=0;
 for(const k of key){
  const row=by.get(k.id),v=arm?row[arm]:row;
  ok(v.site==="UNKNOWN"&&!v.visitClearance&&!v.paymentClearance,"clearance");
  const yes=Number(v.level===k.level);
  count+=yes;pairs.set(k.pair,(pairs.get(k.pair)||0)+yes);
 }
 ok(score.exact===count&&score.n===key.length&&score.both===[...pairs.values()].filter(n=>n===2).length,group);
}
const first=tab("first-results"),second=tab("second-results"),third=tab("contrast-results");
checkTriple("pair",tab("predictions"),null,first.inclusive.synthetic);
for(const arm of ["a","b"])checkTriple("extra",tab("extra-predictions"),arm,second.metrics.extra[arm]);
for(const arm of ["b","c"])checkTriple("contrast",tab("contrast-predictions"),arm,third.score[arm].all);
function recount(rows,get,summary){
 for(const g of ["risk","control"]){
  const v=rows.filter(r=>r.group===g&&r.eligible!==false).map(get);
  ok(v.length===summary[g].n,"count "+g);
  for(const level of ["review","stop","caution"])ok(v.filter(x=>x===level).length===summary[g][level],level+g);
 }
}
for(const method of ["manual","candidate"])recount(first.rows,r=>method==="manual"?r.manual:r.level,first.kept[method]);
for(const arm of ["a","b"])recount(second.rows,r=>r[arm].level,second.metrics.second[arm]);
const final=tab("final-results");
for(const v of ["a","b","c"])recount(final.rows,r=>r[v],final.score[v]);
for(const [path,rec] of [["R35.1",tab("browser")],["R35.2",third.browser]]){
 ok(hash(files["r35/"+path+"-offline.html"])===rec.sha256&&rec.checks.every(t=>t[1]===t[2]&&t[3]===1),"browser");
}
console.log({verified:Object.keys(files).length,accepted:false,version:seal.version});
