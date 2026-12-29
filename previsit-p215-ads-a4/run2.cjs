"use strict";
function run(cfg,fixtures,rgbReader,whiteReader,legacy,maker,fix,features,templates){
 const rgb=rgbReader(),rgba=whiteReader(rgbReader),prior=legacy(),old=maker(prior),candidate=fix(prior,features,templates);
 return cfg.items.map(({id},i)=>{
   const bytes=fixtures[i],f=(bytes[25]===6?rgba:rgb).decode(bytes);
   function read(det){
     const full=det.recognize(f),bands={};
     for(const [zone,[lo,hi]] of Object.entries(cfg.zones)){
       const top=Math.floor(f.h*lo/100);
       bands[zone]=det.recognize(rgb.band(f,lo,hi)).map(r=>({...r,y:r.y+top}));
     }
     return {full,bands};
   }
   return {id,w:f.w,h:f.h,legacy:read(old),candidate:read(candidate)};
 });
}
if(typeof module!=="undefined")module.exports=run;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),cfg=require("./supplement.json");
 const digest=x=>crypto.createHash("sha256").update(x).digest("hex");
 const deps=["Pixels12.js","White13.js","Decimal13.js"].map(n=>{
   const path="../previsit-p215-"+(n==="Pixels12.js"?"frames-r12/":"case-r13/")+n;
   if(digest(fs.readFileSync(require.resolve(path)))!==cfg.prior[n])throw Error("module "+n);
   return require(path);
 });
 const data=cfg.items.map((r,i)=>{
   const b=fs.readFileSync(process.argv[2+i]);
   if(digest(b.toString("base64"))!==r.base64TextSha256)throw Error("fixture "+r.id);
   return b;
 });
 console.log(JSON.stringify(run(cfg,data,...deps,require("./numeric.cjs"),require("./correction.cjs"),require("./fit.cjs"),require("./glyphs.json")),null,2));
}
