"use strict";
// Read-only. Node.js, no dependencies, no target contact, no reclassification.
const fs=require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const raw=f=>fs.readFileSync(path.join(__dirname,f),"utf8");
const json=f=>JSON.parse(raw(f));
const hash=f=>crypto.createHash("sha256").update(raw(f),"utf8").digest("hex");
const check=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
function verify(){
 const seal=json("seal.json"),protocol=json("protocol.json"),frozen=json("freeze-1.json");
 const files=Object.entries(seal.files);
 for(const [name,m] of files){
   check(/^r37\/[a-zA-Z0-9._-]+$/.test(name),"scope");
   const n=name.slice(4);
   check(m.sha256===hash(n)&&m.bytes===Buffer.byteLength(raw(n)),n);
 }
 check(hash("../r36/seal.json")===json("recovery.json").sha256Seal,"R36 seal");
 check(hash("../r36/engine-1.js")===protocol.baseline,"R36.1");
 check(hash("rules.cjs")===protocol.candidate&&hash("rules-1.cjs")===frozen.hash&&hash("score.cjs")===protocol.scoring,"frozen hashes");
 const {score}=require("./score.cjs");
 let rows=0,publicCount=0;const texts=new Set(),urls=new Set();
 for(const suffix of ["","-1"]){
  const syn=(suffix?frozen:protocol).synthetic;
  check(hash("syn"+suffix+".json")===syn.inputs&&hash("syn"+suffix+"-key.json")===syn.keys,"blind hashes");
  const reported=json("results"+suffix+".json");
  for(const type of ["real","syn"]){
   const t=type+suffix,real=type==="real",key=json(t+"-key.json"),inputs=json(t+".json"),pred=json(t+"-pred.json");
   check(inputs.length===key.length&&new Set(inputs.map(r=>r[0])).size===inputs.length,"ids");
   for(const [id,...parts] of inputs){
    check(parts.length===(real?2:1)&&pred.some(p=>p.id===id),"feature schema");
    rows++;texts.add(parts.join("").normalize("NFKC").replace(/[\p{P}\s]/gu,""));
   }
   if(real){publicCount+=key.length;key.forEach(r=>urls.add(r[4]))}
   for(const stage of real?["entry","pre"]:["pre"]){
    const p=real&&!suffix&&stage==="entry"?json("real-entry.json"):pred;
    const rep=real?reported.publicMaterial[stage]:reported.synthetic;
    const actual=score(p,key,stage);
    same(actual,suffix?rep.latest:rep,t+stage);
    if(suffix){
     const v=p.map(r=>({id:r.id,[stage]:{...r[stage],label:r[stage].r37Label,level:r[stage].r37,reason:"R37-baseline"}}));
     same(score(v,key,stage),rep.previous,t+"previous "+stage);
    }
   }
  }
 }
 check(rows===126&&texts.size===126&&urls.size===18&&publicCount===18,"totals");
 const e=json("evidence.json"), byId=new Set(e.rows.map(x=>x.id));
 check(byId.size===e.rows.length&&e.edges.every(([x,y])=>byId.has(x)&&byId.has(y)),"links");
 for(const id of ["17402534798","17403544812"]){
  const r=e.rows.find(r=>r.id===id);
  check(r&&r.actualPayee==="UNKNOWN"&&r.collectionHost==="UNKNOWN"&&r.grade==="C","payee");
 }
 const ui=raw("R37.1-offline.html");
 check(hash("R37.1-offline.html")===json("ui-check.json").sha256&&["rules.cjs","rules-1.cjs","../r36/engine-1.js"].every(s=>ui.includes(raw(s))),"UI");
 return {ok:true,files:files.length,publicCount,syntheticCount:rows-publicCount,rows,ledger:e.rows.length,classifiedAgain:false};
}
console.log(JSON.stringify(verify()));
