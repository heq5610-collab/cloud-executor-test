"use strict";
// Inputs are local, public sample renders. No upload or live transactions.
function paired(bytes,cfg,rgb,white,legacy,center,features,glyphs) {
 const dec=center(legacy(),features,glyphs);
 function contrast(f,t,scale){
  const w=f.w*scale,h=f.h*scale,data=new Uint8Array(w*h*3);
  const grey=(x,y)=>{
   const i=3*(Math.min(f.h-1,Math.max(0,y))*f.w+Math.min(f.w-1,Math.max(0,x)));
   return .3*f.data[i]+.58*f.data[i+1]+.12*f.data[i+2];
  };
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const X=(i+.5)/scale-.5,Y=(j+.5)/scale-.5,x=Math.floor(X),y=Math.floor(Y),u=X-x,v=Y-y;
   const c=(1-v)*((1-u)*grey(x,y)+u*grey(x+1,y))+v*((1-u)*grey(x,y+1)+u*grey(x+1,y+1));
   const k=(j*w+i)*3;data[k]=data[k+1]=data[k+2]=c<t?0:255;
  }
  return {w,h,data};
 }
 function pool(rows){
  let result=[];
  for(const a of rows){
   const hit=result.find(b=>b.value===a.value&&Math.abs(b.x-a.x)<=2&&Math.abs(b.y-a.y)<=2);
   if(hit)hit.votes+=a.votes;else result.push({...a});
  }
  return result;
 }
 function one(f,top){
  const scan=(g,k)=>dec.recognize(g).map(r=>({value:r.candidate,x:Math.round(r.x/k),y:top+Math.round(r.y/k),votes:1}));
  const a4=pool(scan(f,1)), passes=[96,132,165,198].map(t=>pool(scan(contrast(f,t,3),3)));
  const a5=pool([...a4,...passes.flat()]).filter(a=>a.votes>=2);
  return {a4,a5};
 }
 return bytes.map((b,i)=>{
  const f=(b[25]===6?white(rgb):rgb()).decode(b);
  if(f.w!==166||f.h!==295)throw Error("unexpected render");
  const full=one(f,0),zones=cfg.zones.map(([a,b])=>one(rgb().band(f,a,b),Math.floor(f.h*a/100)));
  const union=Object.fromEntries(["a4","a5"].map(k=>[k,pool(zones.flatMap(z=>z[k]))]));
  return {id:cfg.images[i].id,full,zones,union,role:"UNKNOWN"};
 });
}
if(typeof module!=="undefined")module.exports=paired;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),cfg=require("./protocol.json"),hash=x=>require("node:crypto").createHash("sha256").update(x).digest("hex");
 const deps=Object.entries(cfg.prior).map(([key,sha])=>{
  const p="../previsit-p215-"+key;
  if(hash(fs.readFileSync(require.resolve(p)))!==sha)throw Error(key);
  return require(p);
 });
 const bytes=cfg.images.map((r,i)=>{
  const b=fs.readFileSync(process.argv[2+i]);
  if(hash(b.toString("base64"))!==r.base64Sha256)throw Error(r.id);
  return b;
 });
 console.log(JSON.stringify(paired(bytes,cfg,...deps.slice(0,3),require("./centers.cjs"),deps[3],deps[5]),null,2));
}
