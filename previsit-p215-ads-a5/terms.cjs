"use strict";
// Narrow supported layout: two dark printed price labels followed by integer digits.
// A private calibration frame supplies only label masks, never digits. No network, no storage.
// Only the detailed subscription line is a target. Repeated CTA/footer displays are excluded.
function terms(reference,pix,decimal,make,features,glyphs,zones){
 const legacy=decimal(),engine=make(legacy,features,glyphs);
 function mask(f){
  if(f.w!==512||f.h>1108||f.h<1||f.data.length!==3*f.w*f.h)throw Error("layout");
  // Local contrast by row: handles translucent overlays. Numbers remain candidates.
  const data=new Uint8Array(f.data.length);
  for(let y=0;y<f.h;y++){
   let bins=new Uint16Array(256),target=Math.floor(.85*f.w);
   for(let x=0;x<f.w;x++)bins[f.data[3*(y*f.w+x)+1]]++;
   let bg=0;while(bg<255&&(target-=bins[bg])>0)bg++;
   for(let x=0;x<f.w;x++){
    let k=3*(y*f.w+x);
    data[k]=data[k+1]=data[k+2]=f.data[k+1]<.77*bg?0:255;
   }
  }
  return legacy.parts({w:f.w,h:f.h,data},"ink");
 }
 const src=mask(reference);
 const keys=[["intro",42,716,61],["renewal",142,716,63]].map(([role,x,y,w])=>{
  let bits=[];
  for(let j=0;j<15;j++)for(let i=0;i<w;i++)bits.push(src.src[(y+j)*512+x+i]);
  return {role,w,bits};
 });
 function scan(f,offset){
  const d=mask(f),out=[];
  for(const c of d.all){
   if(c.H<10||c.H>14||c.W>11||c.W<3)continue;
   const code=engine.classify(d,c); if(!/^[0-9]$/.test(code))continue;
   for(const key of keys){
    let best=Infinity;
    for(let gap=1;gap<=7;gap++)for(let dy=0;dy<=4;dy++){
     const left=c.l-gap-key.w,top=c.t-dy;
     if(left<0||top<0||top+15>f.h)continue;
     const max=Math.min(best,Math.floor(key.bits.length*.105));
     let err=0;
     for(let j=0,k=0;j<15&&err<=max;j++)for(let i=0;i<key.w&&err<=max;i++)
       err+=key.bits[k++]^d.src[(top+j)*512+left+i];
     if(err<=max)best=err;
    }
    if(!Number.isFinite(best))continue;
    let n=code,last=c;
    for(;;){
     const next=d.all.filter(t=>t.l>last.r&&t.l-last.r<=5&&Math.abs(t.b-c.b)<=1&&
        Math.abs(t.t-c.t)<=1&&t.W<=11&&t.H>=10);
     if(!next.length)break;
     if(next.length!==1||n.length>5){n=null;break}
     const s=engine.classify(d,next[0]);
     if(!/^[0-9]$/.test(s)){n=null;break}
     last=next[0];n+=s;
    }
    if(!n||d.all.some(t=>t.l>last.r&&t.l-last.r<=4&&t.H<=4&&Math.abs(t.b-c.b)<3))continue;
    out.push({role:key.role,integer:n,x:c.l,y:c.t+offset});
   }
  }
  return out;
 }
 return f=>{
   const full=scan(f,0),bands=zones.map(([a,b])=>scan(pix().band(f,a,b),Math.floor(f.h*a/100)));
   const pooled=[...new Map(bands.flat().map(v=>[JSON.stringify(v),v])).values()];
   const labels=full.filter(r=>pooled.some(v=>JSON.stringify(v)===JSON.stringify(r)));
   const consistent=labels.length===2&&labels[0].role!==labels[1].role&&Math.abs(labels[0].y-labels[1].y)<3;
   return {full,bands,pooled,review:consistent?"COMPARE_INTRO_AND_RENEWAL":"CHECK_MANUALLY",paid:"UNKNOWN",merchant:null};
 };
}
if(typeof module!=="undefined")module.exports=terms;
