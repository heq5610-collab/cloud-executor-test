"use strict";
// Standard Node, no network, no re-inference.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const get=k=>JSON.parse(read("r40/"+k+".json"));
const hash=p=>crypto.createHash("sha256").update(read(p),"utf8").digest("hex");
function check(v,s){if(!v)throw Error(s)}
const equal=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
const m=get("seal"),f=get("freeze"),a=get("main-lock"),b=get("reserve-lock");
check(Object.keys(m.files).length===m.fileCount,"count");
for(const [p,v] of Object.entries(m.files)){
 check(/^r40\/[a-zA-Z0-9._-]+$/.test(p)&&p!=="r40/seal.json","scope");
 check(hash(p)===v.sha256&&Buffer.byteLength(read(p),"utf8")===v.bytes,p);
}
for(const [p,v] of Object.entries({...f.hashes,...b.hashes}))check(hash(p)===v,"rule "+p);
check(hash("r39/seal.json")===get("recovery").sealHash,"parent");
for(const v of Object.values(m.external))check(hash(v.local)===v.sha256,"external copy");
const {report}=require("./score.cjs"),distinct=new Set(),urls=new Set(),answers=new Set();
for(const [n,spec] of Object.entries({...a.spec,...b.spec})){
 const hold=["reserve","real"].includes(n),pub=["public","real"].includes(n);
 const x=get(n),y=get(n+"-key"),p=get(n+"-pred"),t=get(hold?"results-1":"results");
 check(hash("r40/"+n+".json")===spec.input&&hash("r40/"+n+"-key.json")===spec.key,n+" lock");
 check(spec.n===x.length&&x.length===p.length&&x.length===y.length,n+" size");
 const ids=new Set();
 for(let i=0;i<x.length;i++){
  const [id,text]=x[i];
  check(x[i].length===2&&id===p[i].id&&typeof text==="string"&&text.trim()&&!ids.has(id),n+" id");
  ids.add(id);
  const k=y.find(z=>z[0]===id);
  check(k&&k.length===(pub?9:5),n+" annotation");
  const value=text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu,"");
  distinct.add(value);
  if(pub){check(/^https?:/.test(k[6]),"source");urls.add(k[6])}
  for(const v of hold?["r391","r40","r401"]:["r391","r40"]){
   const r=p[i][v];
   check(({INFO:"N",STOP:"R",VERIFY:"R",UNKNOWN:"U"})[r.level]===r.label,n+" level");
  }
 }
 equal(report(p,y),t[n],n+" original");
 if(hold){
  equal(report(p,y,"r401"),t[n+"Vs391"],n+" revision vs prior");
  equal(report(p,y,"r401","r40"),t[n+"Vs40"],n+" revision vs original");
 }
 const audit=get("audit").independent[n];
 for(const [v,expected] of Object.entries(audit)){
  const rec=v==="r401"?t[n+"Vs391"]:t[n],m=rec[v],r=m.counts.R,c=m.counts.N;
  equal([m.n,r.N,r.U,c.R,c.U,m.abstention.x,m.effectiveCoverage.x,m.exact.x,m.whole.x,rec.cashDirection[v].x,v==="r391"?null:rec.obligation.correct.x,v==="r391"?null:rec.triple.x,v==="r391"?null:rec.wholeTriple.x],expected,n+" audit "+v);
 }
 answers.add(n);
}
equal(require("./guard-test.cjs").run(),get("audit").guard.results,"guard");
const viewRows=(read=>{
 const rows=[];
 for(const n of ["real","reserve","public","main"]){
  const get=name=>JSON.parse(read("r40/"+name+".json"));
  const p=get(n+"-pred"),k=get(n+"-key");
  for(let [id,t] of get(n)){
   const a=k.find(x=>x[0]===id),b=p.find(x=>x.id===id),pack=z=>z?[z.level,z.flow,z.obligation||""]:null;
   rows.push([n,id,t,a[2],a[1],a[3],a[4],pack(b.r391),pack(b.r40),pack(b.r401)]);
  }
 }
 return rows
})(read);
equal(viewRows,JSON.parse(read("r40/review.html").split("const rows=")[1].split(";\nconst names=")[0]),"rendered rows");
check(get("merchant").samePaymentLinksAdded===0,"merchant claim");
console.log(JSON.stringify({files:m.fileCount,groups:answers.size,uniqueTexts:distinct.size,publicURLs:urls.size,recount:true,sealSHA256:hash("r40/seal.json")}));
