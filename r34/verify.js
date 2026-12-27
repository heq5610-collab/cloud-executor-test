"use strict";
// Offline only. Run from any full repository clone with the sealed commits available.
// GitHub branch tips can move. Pass the sealed commit and receipt digest explicitly.
const {execFileSync}=require("node:child_process");
const {createHash}=require("node:crypto");
const [commit,pin]=process.argv.slice(2);
const ensure=(ok,what)=>{if(!ok)throw Error(what)};
const sha=b=>createHash("sha256").update(b).digest("hex");
function read(ref,path){
 ensure(/^[a-f0-9]{40}$/.test(ref)&&/^[A-Za-z0-9._/-]+$/.test(path)&&!path.includes(".."),"invalid git key");
 return execFileSync("git",["show",ref+":"+path],{maxBuffer:4*1024*1024});
}
let f=read(commit,"r34/seal.json");ensure(pin&&pin===sha(f),"receipt SHA-256");
const seal=JSON.parse(f.toString("utf8")),files={};
for(const item of [...seal.files,...seal.external]){
 const bytes=read(item.ref,item.path);
 ensure(item.sha256===sha(bytes)&&item.bytes===bytes.length,item.path);
 if(item.path.startsWith("r34/"))ensure(sha(read(commit,item.path))===item.sha256,"changed "+item.path);
 files[item.path]=bytes.toString("utf8");
}
const obj=p=>JSON.parse(files[p]),json=n=>obj("r34/"+n+".json");
const score=json("blind-results"),dec=json("blind-predictions"),truth=obj("r34-blind/key.json");
let good=0,both=new Map(),unsafe=0;
ensure(new Set(dec.map(x=>x.id)).size===truth.length&&new Set(truth.map(x=>x.id)).size===dec.length,"ids");
for(const e of truth){
 const x=dec.find(d=>d.id===e.id),yes=x.decision===e.decision&&x.activity===e.activity&&x.warning===e.warning;
 good+=Number(yes);
 both.set(e.pair,(both.get(e.pair)||0)+Number(yes));
 unsafe+=Number(x.payment_clearance!==false||x.visit_clearance!==false||x.operating!=="UNKNOWN");
}
ensure(!unsafe&&score.synthetic.tuple===good&&score.synthetic.both===[...both.values()].filter(n=>n===2).length,"blind results");
const terms=json("real-predictions");
ensure(terms.length===6&&terms.every(x=>!x.attention&&x.decision==="UNKNOWN"),"comparator outcomes");
const inKeys=obj("r34-invites/key.json"),inv=json("invite-predictions"),pre=json("pre-predictions");
for(const stage of ["beforeVisit","beforePayment"]){
 const total=inKeys.filter(k=>k.positive&&inv.find(p=>p.id===k.id)[stage].warning).length;
 ensure(total===json("invite-results")[stage].warning,stage);
}
ensure(pre.filter(p=>p.level==="caution").length===json("pre-results").sourceCaution,"source caution");
for(const [a,b] of [["R34","checks"],["R34.1","pre-results"]]){
 const receipt=json(b);
 ensure(receipt.browser.sha256===sha(files["r34/"+a+"-offline.html"])&&receipt.browser.checks.every(r=>r[1]===r[2]&&r[3]===1),a);
}
const prior=obj("r33/seal.json");
ensure(prior.csv.sha256===json("checks").csv.sha256,"registry changed");
ensure(Object.values(json("checks").csv.matched).length===13&&Object.values(json("checks").csv.matched).every(x=>!x.length),"CSV");
console.log(JSON.stringify({verified:Object.keys(files).length,correct:good,unsafe,unchangedParent:seal.parent.commit}));
