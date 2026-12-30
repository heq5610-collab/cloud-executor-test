// Development on public documentation screenshots only. No transaction inference.
const jpeg=require('../previsit-p215-ads-a8-1-r18/jpeg.cjs')
const ocr=require('../previsit-p215-ads-a8-1-r18/ocr2.cjs')
module.exports=s=>{
 const img=jpeg(s),{w,h,p}=img,box=[0,Math.floor(.15*h),w,Math.floor(.5*h)]
 const read=(a,b)=>ocr(a,b).map(r=>({value:r.out,x:r.d[0].x,end:r.d.at(-1).x+r.d.at(-1).W,y:r.y,H:r.d[0].H}))
 const full=read(img),zone=read(img,box),light=read({w,h,p:p.map(v=>v>195?0:255)},box)
 const choose=a=>a.filter(r=>/^\d+\.\d\d$/.test(r.value)).sort((a,b)=>b.H-a.H)[0]
 const r=choose(zone.concat(light))
 let role='UNKNOWN',button=0,logo=0,thickness=0
 if(r){
  const c=(r.x+r.end)>>1,H=r.H
  // wide midtone band underneath; compact central contrast against flanks above
  let thick=0,run=0
  for(let y=Math.floor(.74*h);y<.92*h;y++){
   let n=0
   for(let x=c-4*H;x<c+4*H;x++){let v=p[y*w+x];if(v>75&&v<165)n++}
   button=Math.max(button,n/(8*H))
   run=n>6.4*H?run+1:0;thick=Math.max(thick,run)
  }
  for(let y=Math.max(0,r.y-6*H);y<r.y-1.5*H;y++){
   let b=(p[y*w+c-2*H]+p[y*w+c+2*H])/2,n=0
   for(let x=c-H;x<c+H;x++)if(Math.abs(p[y*w+x]-b)>65)n++
   logo=Math.max(logo,n/(2*H))
  }
  thickness=thick;role=thick>H*.25?'DUE':logo>.27?'SUCCESS_DISPLAY':'UNKNOWN'
 }
 return {w,h,full,zone,light,fullValue:choose(full)?.value??null,zoneValue:r?.value??null,button,logo,thickness,role}
}
