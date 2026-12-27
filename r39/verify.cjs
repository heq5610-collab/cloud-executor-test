"use strict";
// node r39/verify.cjs from repository root. Recount committed outputs, never reclassify.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const get=n=>JSON.parse(read("r39/"+n+".json"));
const hash=f=>crypto.createHash("sha256").update(read(f),"utf8").digest("hex");
function check(v,m){if(!v)throw Error(m)}
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
const seal=get("seal"),frozen=get("freeze"),future=get("freeze-1");
check(Object.keys(seal.files).length===seal.fileCount,"manifest count");
for(const [f,v] of Object.entries(seal.files)){
 check(/^r39\/[a-zA-Z0-9._-]+$/.test(f)&&f!=="r39/seal.json"&&hash(f)===v.sha256&&Buffer.byteLength(read(f),"utf8")===v.bytes,f);
}
check(hash("r38/seal.json")===get("recovery").sealSHA256,"ancestor");
for(const p of [frozen,future])for(const [f,h] of Object.entries(p.hashes))check(hash(f)===h,f);
for(const [n,o] of [["syn",frozen.blind],["syn-1",future.synthetic]])for(const f of ["input","key"])check(hash("r39/"+n+(f==="key"?"-key":"")+".json")===o[f],n+f);
check(hash("r39/relay-key.json")===get("supplement").blindKey,"relay");
const {evaluate}=require("./score.cjs"),{build}=require("./tables.cjs"),{compare}=require("./compare.cjs");
const all=[],seen=new Set(),urls=new Set();
for(const n of ["cases","notices","normal","syn","relay","public-1","syn-1"]){
 const input=get(n),keys=get(n+"-key"),pred=get(n+"-pred"),ids=new Set();
 check(input.length===keys.length&&keys.length===pred.length,n);
 for(const row of input){
  const [id,text]=row;
  check(row.length===2&&typeof id==="string"&&typeof text==="string"&&text.trim()&&!ids.has(id),n+" schema");ids.add(id);
  const normalized=text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
  check(!seen.has(normalized),n+" duplicate");seen.add(normalized);
  const p=pred.find(x=>x.id===id),k=keys.find(x=>x[0]===id);
  if(k[4]){check(/^https?:/.test(k[4])&&!urls.has(k[4]),"duplicate source");urls.add(k[4])}
  for(const v of n.endsWith("-1")?["r38","r39","r391"]:["r38","r39"]){
   check(["R","N","U"].includes(p[v].label)&&p[v].label===({STOP:"R",VERIFY:"R",INFO:"N",UNKNOWN:"U"})[p[v].level],n+" level");
  }
  const truth=n==="syn"?new Map(get("syn-flow")).get(id):["syn-1","relay"].includes(n)?k[3]:"";
  all.push([n,id,text,k[1],n==="normal"?"":k[2],truth,p.r38.level,p.r39.level,p.r391?.level||"",p.r39.flow,p.r391?.flow||""]);
 }
}
check(seen.size===193&&urls.size===49,"total");
same(all,JSON.parse(read("r39/review.html").split("const rows=")[1].split(";\nconst names=")[0]),"review table");
same(build(get,evaluate),get("results"),"first tables");
for(const n of ["public-1","syn-1"])same(compare(get(n+"-pred"),get(n+"-key"),evaluate,n==="syn-1"),get("results-1")[n],n);
same(require("./slices.cjs").slices(get),get("slices"),"question subsets");
same(require("./directions.cjs").directions(get,get("annotations").keys),get("directions"),"direction audit");
const m=get("merchant-evidence");
check(m.targets.length===2&&m.additionalHistorical.length===4&&m.sameEvent.increment===0,"evidence");
check(m.targets.concat(m.additionalHistorical).every(r=>r.grade==="C"&&(r.assessment?.merchant??r.merchant)==="UNKNOWN"),"overclaim");
console.log(JSON.stringify({files:seal.fileCount,rows:seen.size,publicURLs:urls.size,sets:7,scoreMatch:true,sealSHA256:hash("r39/seal.json")}));
