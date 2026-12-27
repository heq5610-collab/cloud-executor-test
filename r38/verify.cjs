"use strict";
// Run node r38/verify.cjs in a checkout. Offline hash and score verification only.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const get=n=>JSON.parse(read("r38/"+n+".json"));
const hash=p=>crypto.createHash("sha256").update(read(p),"utf8").digest("hex");
const check=(v,msg)=>{if(!v)throw Error(msg)};
const same=(a,b,s)=>check(JSON.stringify(a)===JSON.stringify(b),s);
function verify(){
 const seal=get("seal"),frozen=get("freeze"),hashes=Object.entries(seal.files);
 check(hashes.length===seal.fileCount,"count");
 for(const [p,v] of hashes){
   check(/^r38\/[A-Za-z0-9._-]+$/.test(p),"scope");
   check(hash(p)===v.sha256 && Buffer.byteLength(read(p),"utf8")===v.bytes,p);
 }
 check(hash("r37/seal.json")===get("recovery").sha256,"parent");
 for(const [f,h] of Object.entries(frozen.hashes))check(hash(f)===h,"freeze "+f);
 check(hash("r38/syn.json")===frozen.sets.syn.input&&hash("r38/syn-key.json")===frozen.sets.syn.key,"precommit");
 const {score}=require("../r37/score.cjs");
 const body=get("results");
 const project=(rows,s,v)=>rows.map(p=>({id:p.id,[s]:p[s][v]}));
 const texts=new Set(),urls=new Set();let rows=0,tables=0;
 for(const n of ["entry","charge","syn"]){
  const input=get(n),keys=get(n+"-key"),pred=get(n+"-pred"),ids=new Set();
  check(input.length===keys.length&&input.length===pred.length,n+" count");
  for(const [id,...p] of input){
    check(!ids.has(id)&&p.length===(n==="entry"?2:1)&&p[0].trim()&&p.every(x=>typeof x==="string")&&pred.some(o=>o.id===id),n+" id");
    ids.add(id);rows++;texts.add(p.join("").normalize("NFKC").replace(/[\p{P}\s]/gu,""));
  }
  if(n!=="syn")keys.forEach(x=>urls.add(x[4]));
  for(const s of n==="entry"?["entry","pre"]:["pre"])for(const v of ["r38","r371"]){
   const r=score(project(pred,s,v),keys,s);same(r,body[n][s][v],n+s+v);tables++;
  }
 }
 check(rows===84&&texts.size===84&&urls.size===20&&tables===8,"totals");
 for(const t of get("audit").selections){
  const keys=get(t.name+"-key").filter(k=>!t.omitted.includes(k[2]));
  const p=get(t.name+"-pred").filter(x=>keys.some(k=>k[0]===x.id));
  for(const v of ["r38","r371"]){
   const m=score(project(p,t.stage,v),keys,t.stage);
   same({n:m.n,counts:m.counts,miss:m.missed,falsePositive:m.falsePositive,abstention:m.abstention,effectiveCoverage:m.effectiveCoverage},t[v],"timing "+v);
  }
 }
 const gate=require("./gate.cjs"),e=get("merchant-evidence");
 check(e.target.length===2&&e.historical.length===2,"evidence");
 for(const r of e.target.concat(e.historical)){
  same(gate.evaluate(r.flags),r.assessment,"flags "+r.id);
  check(r.assessment.merchant==="UNKNOWN"&&r.grade==="C"&&!r.assessment.paymentClearance,"case");
 }
 check(e.links.recurring==="UNKNOWN","continuity");
 check(hash("r38/R38-check.html")===get("ui-check").sha256&&read("r38/R38-check.html").includes(read("r38/manual.cjs")),"manual");
 return {ok:true,files:hashes.length,rows,scoreTables:tables,publicMaterials:urls.size,synthetic:get("syn").length,classificationRerun:false};
}
console.log(JSON.stringify(verify()));
