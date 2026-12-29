"use strict";
// Prototype features derived from public illustrations, using fractional cell overlap.
function vector(d,a){
 const z=[a.W/a.H],N=9,M=13;
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){
   let ink=0;
   const left=x*a.W/N,right=(x+1)*a.W/N,up=y*a.H/M,down=(y+1)*a.H/M;
   for(let j=Math.floor(up);j<Math.ceil(down);j++)for(let i=Math.floor(left);i<Math.ceil(right);i++){
     const w=Math.min(i+1,right)-Math.max(i,left),h=Math.min(j+1,down)-Math.max(j,up);
     ink+=d.src[(a.t+j)*d.w+i+a.l]*w*h;
   }
   z.push(Math.round(255*ink*N*M/(a.W*a.H)));
 }
 return z;
}
function fit(legacy,frames,labels){
 const data=[];
 for(const [index,f] of frames.entries()){
   const d=legacy.parts(f,"ink");
   for(const {box:[x,y,u,v],symbols} of labels[index]){
     const row=d.all.filter(a=>a.l>=x&&a.t>=y&&a.r<u&&a.b<v).sort((a,b)=>a.l-b.l);
     if(row.length!==symbols.length)throw Error("annotation alignment");
     row.forEach((a,i)=>{if(/[\d$]/.test(symbols[i]))data.push([symbols[i],vector(d,a)])});
   }
 }
 return data;
}
if(typeof module!=="undefined")module.exports={vector,fit};
