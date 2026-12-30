const jpeg=require('../previsit-p215-ads-a8-1-r18/jpeg.cjs')
function features({w,h,p},[l,t,r,b]){
 if(r>w||b>h)throw Error('unexpected resolution')
 let edge=[]
 for(let x=l;x<r;x++)edge.push(p[t*w+x],p[(b-1)*w+x])
 const background=edge.sort((a,b)=>a-b)[edge.length>>1]
 let grid=[[],[]]
 for(let y=0;y<12;y++)for(let x=0;x<48;x++){
  let z=0
  for(let a=0;a<4;a++)for(let d=0;d<4;d++){
   let X=l+Math.floor((x+(a+.5)/4)*(r-l)/48),Y=t+Math.floor((y+(d+.5)/4)*(b-t)/12)
   z+=Math.abs(p[Y*w+X]-background)
  }
  grid[x<24?0:1].push(z/16)
 }
 return grid.map(v=>{
  let mean=v.reduce((a,b)=>a+b)/v.length,f=v.map(x=>x-mean)
  let norm=Math.hypot(...f)||1
  return f.map(x=>x/norm)
 })
}
module.exports=(sources,boxes)=>{
 let v=[]
 sources.forEach((s,k)=>{
  let img=s.startsWith('iVBOR')?png(s):jpeg(s)
  boxes.forEach(([i,box],n)=>{if(i===k)v[n]=features(img,box)})
 })
 return v.map(u=>{
  let scores=v.slice(0,2).map((ref,i)=>{
   let halves=u.map((a,j)=>a.reduce((sum,b,k)=>sum+b*ref[j][k],0))
   return {label:['支付成功','退款成功'][i],halves,mean:(halves[0]+halves[1])/2}
  }).sort((a,b)=>b.mean-a.mean)
  let [a,b]=scores
  return {prediction:a.mean>=.42&&Math.min(...a.halves)>=.28&&a.mean-b.mean>=.10?a.label:'UNKNOWN',scores}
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
