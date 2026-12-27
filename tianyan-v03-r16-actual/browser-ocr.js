(()=>{
"use strict";const $=id=>document.getElementById(id);let epoch=0,worker=null;
const set=(id,x)=>{$(id).textContent=x;};
function render(lines){const c=$("safe"),ctx=c.getContext("2d");ctx.fillStyle="#142d38";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#ffffff";ctx.font="24px sans-serif";for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],24,48+i*38);}
function reset(){epoch++;$("file").value="";set("status","未识别");set("digest","");set("summary","未识别");render(["R16","UNKNOWN / REVIEW"]);if(worker){const w=worker;worker=null;w.terminate().catch(()=>{});}$("run").disabled=false;}
function extract(raw){const seen=new Set(),roles={merchant:0,contract:0,channel:0},counts={private:0};for(const line of raw.normalize("NFKC").split(/\r?\n/)){
 const s=line.replace(/\s+/g,"");
 if(/手机号|电话|身份证|订单号|收款人|账号|https?:|(?:\d[ -]?){9,}/.test(s)){counts.private++;continue;}
 const match=/^(商户名称|合同主体):([\u3400-\u9fffA-Za-z]{2,40}(?:有限公司|有限责任公司|股份有限公司))$/.exec(s);
 if(match&&!seen.has(s)){seen.add(s);roles[match[1]==="商户名称"?"merchant":"contract"]++;continue;}
 if(/^支付渠道:(微信支付|支付宝|银联)$/.test(s)&&!seen.has(s)){seen.add(s);roles.channel++;}
 }return {roles,private:counts.private};}
$("file").addEventListener("change",()=>{epoch++;set("status","图片已改变，未识别");set("digest","");set("summary","未识别");render(["R16","UNKNOWN / REVIEW"]);});
$("reset").addEventListener("click",reset);
$("run").addEventListener("click",async()=>{
 const g=++epoch;let bitmap=null,w=null;set("summary","未识别");set("digest","");render(["R16","UNKNOWN / REVIEW"]);$("run").disabled=true;
 try{const f=$("file").files[0];if(!f||!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size<=0||f.size>8*1024*1024)throw Error("invalid");
 if(!globalThis.Tesseract||!globalThis.crypto?.subtle||!globalThis.createImageBitmap)throw Error("capability");
 bitmap=await createImageBitmap(f);if(bitmap.width*bitmap.height>12000000)throw Error("pixels");bitmap.close();bitmap=null;
 const hash=await crypto.subtle.digest("SHA-256",await f.arrayBuffer());if(g!==epoch)return;
 const digest=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");set("digest","SHA-256 "+digest);
 set("status","本地模型识别中…");w=await Tesseract.createWorker("chi_sim+eng",1,{workerPath:new URL("vendor/worker.min.js",location.href).href,corePath:new URL("vendor/core/",location.href).href,langPath:new URL("vendor/lang/",location.href).href,gzip:false,cacheMethod:"none",workerBlobURL:false});worker=w;
 if(g!==epoch)return;
 const rec=await w.recognize(f);if(g!==epoch)return;
 const raw=typeof rec?.data?.text==="string"?rec.data.text:"";if(!raw.trim()||raw.length>16000)throw Error("empty");
 const r=extract(raw),lines=["R16 / UNKNOWN REVIEW","MERCHANT CANDIDATES: "+r.roles.merchant,"CONTRACT CANDIDATES: "+r.roles.contract,"CHANNEL CANDIDATES: "+r.roles.channel,"PRIVATE / OTHER FLAGS: "+r.private,"NO PAYMENT CLEARANCE"];
 render(lines);set("summary",lines.join("\n"));set("status","本地OCR已完成；仅待核实字段计数，未独立验真。");
 }catch(_){if(g===epoch){set("status","识别不可用或失败，未知拒判。");set("summary","未识别");render(["R16","UNKNOWN / REVIEW"]);}}
 finally{if(bitmap)bitmap.close();if(w){try{await w.terminate()}catch(_){}if(worker===w)worker=null;}if(g===epoch){$("file").value="";$("run").disabled=false;}}
});render(["R16","UNKNOWN / REVIEW"]);
})();