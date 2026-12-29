// Node >=20. Recount archived records only. Never fetch, recognize or replay.
"use strict";
const fs=require("node:fs"),cx=require("node:crypto");
const get=k=>fs.readFileSync(__dirname+"/"+k,"utf8"),read=k=>JSON.parse(get(k));
const hash=s=>cx.createHash("sha256").update(s,"utf8").digest("hex");
function check(b,label){if(!b)throw Error(label)}
const seal=read("seal.json");
for(const [k,h] of Object.entries(seal.sha256)){
  check(/^[A-Za-z0-9_.-]+$/.test(k)&&hash(get(k))===h,k);
}
const img=read("paired.json"),ref=read("reference.json"),other=read("heldout.json");
const labels=["event","mic","first"];
function recount(rows,frames,skip=[]){
  let m=[0,1].map(()=>({tp:0,fn:0,fp:0,tn:0,exact:0,n:0}));
  for(const [k,truth,regions] of rows){
    if(skip.includes(k))continue;
    if(regions!==undefined)check(truth===regions,"reader disagreement "+k);
    for(let view=0;view<2;view++){
      let ok=true,z=m[view];z.n++;
      for(const tag of labels){
        const scores=frames[k].scores[tag];
        check(scores.length===6&&scores.every(t=>Number.isFinite(t)&&t>=0&&t<=1),"six scores");
        const y=(view?Math.max(...scores.slice(1)):scores[0])>=.55;
        const a=truth.split(" ").includes(tag);
        z[y?(a?"tp":"fp"):(a?"fn":"tn")]++;
        if(y!==a)ok=false;
      }
      if(ok)z.exact++;
    }
  }
  return m;
}
let first=recount(ref.rows,img.frames,["A16","A24"]),next=recount(other.rows,other.frames),
    normal=recount(ref.control.map(k=>[k,""]),img.frames);
for(const z of first)check(z.tp===1&&z.fn===2&&z.fp===0&&z.tn===12&&z.exact===3,"initial");
for(const z of next)check(z.tp===7&&z.fn===0&&z.fp===0&&z.tn===8&&z.exact===5,"additional");
for(const z of normal)check(z.fp===0&&z.tn===12,"controls");
check(Object.values(img.frames).reduce((n,a)=>n+a.rgbChecks,0)===55,"round trips");
check(read("next-offsets.json").cases.join()==other.rows.map(v=>v[0]).join(),"offsets");
for(const [k,x] of [["B0","event"],["B10","mic"]]){
  const v=img.failedFixOnly[k][x];check(v[0]>=.55&&Math.max(...v.slice(1))>=.55,"repaired "+k);
}
let num=read("numeric.json"),counts={};
for(const [name,views] of Object.entries(num.paired)){
  const loc=new Map();let raw=0;
  for(const [view,items] of Object.entries(views))if(view!=="full")for(const [v,x,y] of items){
    raw++;const key=x+","+y;
    check(!loc.has(key)||loc.get(key)===v,"coordinate conflict");loc.set(key,v);
  }
  check(JSON.stringify([...loc.values()].sort())===JSON.stringify(num.expected[name].slice().sort()),"decimal "+name);
  if(name==="X23")check(views.full.length===2&&views.full.every(([v,x,y])=>loc.get(x+","+y)===v)&&new Set(views.full.map(a=>a.slice(1).join())).size===2,"summary");
  counts[name]=[raw,loc.size];
}
const blind=read("boundary-reveal.json"),lock=read("boundary-lock.json");
check(blind.cases.length===lock.n&&blind.results.length===lock.n&&hash(JSON.stringify(blind.cases))===lock.sha256,"lock");
check(blind.sha256===hash(get("Phone12.js")),"frozen entry");
let disagreements=0;
for(const [i,t] of blind.cases.entries()){
  const a=blind.results[i];check(t.action===a.action&&t.rate===a.rate&&a.unknownFields===5,"case "+t.id);
  if(a.bandOnly!==a.action)disagreements++;
}
check(disagreements===3,"local only");
const js=get("Phone12_1.js"),swift=get("VisionCompare12_1.swift"),html=get("QuickCheck12.html");
check(js.split("async function phoneMain").length===2&&swift.includes(hash(js)),"pin");
check(html.includes(js.split("async function phoneMain")[0])&&html.includes(get("Decimal12.js"))&&html.includes("connect-src 'none'"),"offline");
check(swift.includes("CLASSIFY_ERROR")&&swift.includes("OCR_ERROR")&&swift.includes("v.rate == current"),"retraction");
console.log(JSON.stringify({entries:Object.keys(seal.sha256).length,first,next,normal,counts,strict:lock.n,disagreements,sealHash:hash(get("seal.json"))},null,2));
