// Development on public documentation screenshots only. No transaction inference.
const jpeg=require('../previsit-p215-ads-a8-1-r18/jpeg.cjs')
const ocr=require('../previsit-p215-ads-a8-1-r18/ocr2.cjs')
const base=img=>{
 const {w,h,p}=img,box=[0,Math.floor(.15*h),w,Math.floor(.5*h)]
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

module.exports=(s,boxes)=>{
 const src=s.startsWith('iVBOR')?png(s):jpeg(s)
 return boxes.map(([l,t,right,b])=>{
  let w=right-l,h=b-t,p=new Uint8Array(w*h)
  if(right>src.w||b>src.h) throw Error('check rendition size '+src.w+' '+src.h)
  for(let y=0;y<h;y++)p.set(src.p.slice((t+y)*src.w+l,(t+y)*src.w+right),y*w)
  const a=base({w,h,p})
  // R20 same-panel regression. Preserve negatives, allow a fallback outside the band.
  const pick=rows=>rows.filter(r=>/^-?\d+\.\d\d$/.test(r.value)).sort((x,y)=>y.H-x.H)[0]
  const f=pick(a.full),z=pick(a.zone.concat(a.light)),r=z||f
  let role='UNKNOWN'
  // Avoid declaring settlement from a logo. Keep only a portrait dark-text
  // checkout candidate, with a broad button below and a central price.
  if(r && w<h && f && f.value===r.value && !r.value.startsWith('-') &&
     Math.abs((r.x+r.end)/2-w/2)<.12*w && r.y>.28*h && r.y<.65*h){
   let run=0
   for(let y=Math.floor(.74*h);y<.93*h;y++){
    let n=0
    for(let x=0;x<w;x++)if(p[w*y+x]>75&&p[w*y+x]<165)n++
    run=n>.7*w?run+1:0
    if(run>r.H*.3)role='DUE'
   }
  }
  return {...a,dev:{full:f?.value??null,zone:z?.value??null,merged:r?.value??null,role}}
 })
}

function png(s){
 let b=[],x=0,n=0;for(let c of s.replace(/^data:[^,]*,/,'').replace(/\s/g,'')){if(c==='=')break;let v='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(c);if(v<0)throw Error('base64');x=x<<6|v;n+=6;if(n>=8)b.push(x>>(n-=8)&255)}
 const rgb=require('../previsit-p215-frames-r12/Pixels12.js')
 const white=require('../previsit-p215-case-r13/White13.js')
 const {w,h,data}=(b[25]===6?white(rgb):rgb()).decode(Uint8Array.from(b))
 const p=new Uint8Array(w*h)
 for(let k=0;k<p.length;k++)p[k]=Math.round(.299*data[k*3]+.587*data[k*3+1]+.114*data[k*3+2])
 return {w,h,p}
}
