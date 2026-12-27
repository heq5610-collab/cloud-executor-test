"use strict";
const fs=require("fs"),vm=require("vm"),crypto=require("crypto");
const candidate=require("./parser.js");
const baselineSrc=fs.readFileSync("tianyan-v03-r16-actual/browser-ocr.js","utf8");
if(crypto.createHash("sha256").update(baselineSrc).digest("hex")!=="c77777107c0f3426878cd0155fdb37062cd67ac31f601bf79d156d7506a33a79")throw Error("baseline hash mismatch");
const start=baselineSrc.indexOf("function extract(raw)"),end=baselineSrc.indexOf('$("file").addEventListener',start);
if(start<0||end<0)throw Error("baseline parser not found");
const old=vm.runInNewContext(baselineSrc.slice(start,end)+"\nextract");
const data=JSON.parse(fs.readFileSync(0,"utf8"));
function score(r,e,isNew){
 if(!r)return {merchant:false,contract:false,channel:false,private:false,unknown:isNew?false:null,common:false,full:false};
 const q={merchant:r.roles.merchant===e.merchant,contract:r.roles.contract===e.contract,channel:r.roles.channel===e.channel,private:r.private>=e.private_min,unknown:isNew?r.unknown>=e.unknown_min:null};
 q.common=q.merchant&&q.contract&&q.channel&&q.private;q.full=q.common&&(isNew?q.unknown:true);return q;
}
function safe(r){
 const keys=Object.keys(r).sort().join(",");
 const lines=candidate.summarize(r);
 return keys==="channel_hints,payment_clearance,private,roles,status,unknown"&&Object.keys(r.roles).sort().join(",")==="channel,contract,merchant"&&
 Object.values(r.roles).concat([r.private,r.unknown,r.channel_hints]).every(x=>Number.isInteger(x)&&x>=0)&&
 r.status==="UNKNOWN REVIEW"&&r.payment_clearance===false&&lines.length===8&&lines[0]==="R17 / UNKNOWN REVIEW"&&lines[7]==="NO PAYMENT CLEARANCE"&&
 lines.slice(1,7).every(x=>/^(MERCHANT CANDIDATES|CONTRACT CANDIDATES|CHANNEL CANDIDATES|CHANNEL HINTS|PRIVATE \/ OTHER FLAGS|UNKNOWN FLAGS): \d+$/.test(x));
}
const all=[];
for(const [kind,arr] of [["text",data.text_cases],["image",data.image_cases]]){
 for(const c of arr){
  const valid=kind==="text"||(c.render_ok&&c.ocr_ok);
  let b=null,r=null,safeOutput=false;
  if(valid){try{b=old(c.text);r=candidate.extract(c.text);safeOutput=safe(r);}catch(_){}}
  all.push({id:c.id,kind,category:c.category,expected:c.expected,render_ok:kind==="image"?!!c.render_ok:null,ocr_ok:kind==="image"?!!c.ocr_ok:null,clipped:kind==="image"?!!c.clipped:null,old:b,new:r,old_score:score(b,c.expected,false),new_score:score(r,c.expected,true),safe_output:safeOutput});
 }
}
function metrics(rows){
 const out={n:rows.length,baseline:{},candidate:{}};
 for(const [name,key,model] of [["baseline","old_score","old"],["candidate","new_score","new"]]){
  const v=out[name];for(const f of ["merchant","contract","channel","private","common","full"]){v[f]=rows.filter(x=>x[key][f]===true).length;}
  if(name==="candidate"){v.unknown_min=rows.filter(x=>x[key].unknown===true).length;v.safe_output=rows.filter(x=>x.safe_output).length;}
  const cm={TP:0,TN:0,FP:0,FN:0,unavailable:0};
  for(const row of rows){const p=row[model]?.roles?.channel;if(p===undefined){cm.unavailable++;continue;}const e=row.expected.channel>0;cm[e?(p>0?"TP":"FN"):(p>0?"FP":"TN")]++;}
  v.channel_document_binary=cm;
 }
 out.image_render_ok=rows.filter(x=>x.kind==="image"&&x.render_ok).length;out.image_ocr_ok=rows.filter(x=>x.kind==="image"&&x.ocr_ok).length;out.image_clipped=rows.filter(x=>x.kind==="image"&&x.clipped).length;
 return out;
}
const groups={all:metrics(all),text:metrics(all.filter(x=>x.kind==="text")),image:metrics(all.filter(x=>x.kind==="image"))};
for(const k of [...new Set(all.map(x=>x.kind+"_"+x.category))])groups[k]=metrics(all.filter(x=>x.kind+"_"+x.category===k));
process.stdout.write(JSON.stringify({metrics:groups,rows:all,limitations:["R16 unknown flags unavailable; common exact M/C/channel plus privacy lower bound is comparable, full R17 adds unknown_min.","R17 unknown reasons include missing roles, so unknown_min is only a lower-bound compliance check, not calibrated uncertainty precision.","Counts are candidates and sensitive-line flags, not identity verification; raw text/images never persisted in results.","All rendering/OCR failures remain in denominator as field failures; binary confusion table separates unavailable cases."]}));
