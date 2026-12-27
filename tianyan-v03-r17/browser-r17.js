(()=>{
"use strict";
const $=id=>document.getElementById(id);
let active=null,serial=0;
const terminated=new WeakSet();
const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
function gate(){const e=$("offline-status");return !e||e.dataset.state==="ready";}
function render(lines){
 const c=$("safe"),ctx=c?.getContext("2d");if(!ctx)return;
 ctx.fillStyle="#142d38";ctx.fillRect(0,0,c.width,c.height);
 ctx.fillStyle="#ffffff";ctx.font="22px sans-serif";
 for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],24,48+i*38);
}
const neutral=()=>render(["R17 / UNKNOWN REVIEW","NO PAYMENT CLEARANCE"]);
function owns(j){return active===j&&!j.cancelled;}
function stopWorker(w){
 if(!w||terminated.has(w))return;
 terminated.add(w);
 try{Promise.resolve(w.terminate()).catch(()=>{});}catch(_){}
}
function closeBitmap(j){if(!j.bitmap)return;const b=j.bitmap;j.bitmap=null;try{b.close();}catch(_){}}
function dispose(j){if(!j)return;j.cancelled=true;closeBitmap(j);const w=j.worker;j.worker=null;stopWorker(w);}
function cancel(){const j=active;active=null;dispose(j);}
function clean(status){set("summary","未识别；UNKNOWN REVIEW");set("digest","");set("status",status);neutral();}
function reset(){cancel();$("file").value="";clean("已清空；未知拒判。");$("run").disabled=!gate();}
function withTimeout(p,ms){
 let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error("timeout")),ms);})]).finally(()=>clearTimeout(t));
}
$("file").addEventListener("change",()=>{cancel();clean("图片已改变，未识别。");$("run").disabled=!gate();});
$("reset").addEventListener("click",reset);
$("run").addEventListener("click",async()=>{
 if(!gate()){cancel();clean("离线组件未就绪，未知拒判。");$("run").disabled=true;return;}
 cancel();
 const j={id:++serial,cancelled:false,worker:null,bitmap:null};active=j;
 clean("准备本地OCR…");$("run").disabled=true;
 try{
  const f=$("file").files?.[0];
  if(!f||!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size<=0||f.size>8*1024*1024)throw Error("invalid");
  if(!globalThis.Tesseract||!globalThis.R17Parser||!globalThis.createImageBitmap)throw Error("capability");
  const pendingBitmap=Promise.resolve(createImageBitmap(f)).then(b=>{
    if(!owns(j)){try{b.close();}catch(_){}throw Error("stale");}
    j.bitmap=b;return b;
  });
  const b=await withTimeout(pendingBitmap,15000);
  if(!owns(j))return;
  if(!b.width||!b.height||b.width*b.height>12000000)throw Error("pixels");
  closeBitmap(j);
  set("status","本地模型识别中…");
  const pending=Promise.resolve(Tesseract.createWorker("chi_sim+eng",1,{
    workerPath:new URL("vendor/worker.min.js",location.href).href,
    corePath:new URL("vendor/core/",location.href).href,
    langPath:new URL("vendor/lang/",location.href).href,
    gzip:false,cacheMethod:"none",workerBlobURL:false
  })).then(w=>{
    if(!owns(j)){stopWorker(w);throw Error("stale");}
    j.worker=w;return w;
  });
  const w=await withTimeout(pending,60000);
  if(!owns(j))return;
  const rec=await withTimeout(Promise.resolve(w.recognize(f)),90000);
  if(!owns(j))return;
  const raw=typeof rec?.data?.text==="string"?rec.data.text:"";
  if(!raw.trim()||raw.length>16000)throw Error("unusable");
  const parsed=R17Parser.extract(raw),lines=R17Parser.summarize(parsed);
  if(!owns(j))return;
  set("summary",lines.join("\n"));set("digest","");render(lines);
  set("status","本地OCR已完成；仅匿名候选及待核查计数，无付款安全结论。");
 }catch(_){if(owns(j))clean("识别不可用或失败；未知拒判。");}
 finally{
  const wasActive=owns(j);
  if(wasActive)active=null;
  dispose(j);
  if(wasActive){$("file").value="";$("run").disabled=!gate();}
 }
});
neutral();
})();