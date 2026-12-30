module.exports=(img,[l,t,r,b],ocr)=>{
 let w=(r-l)*3,h=(b-t)*3,p=new Uint8Array(w*h),hist=new Uint32Array(256)
 for(let i=0;i<p.length;i++){p[i]=img.p[(t+Math.floor(i/w/3))*img.w+l+Math.floor(i%w/3)];hist[p[i]]++}
 let n=0,lo=0,hi=255
 while(lo<255&&(n+=hist[lo])<p.length*.03)lo++
 n=0;while(hi>0&&(n+=hist[hi])<p.length*.25)hi--
 if(hi-lo<55)return []
 for(let i=0;i<p.length;i++)p[i]=Math.min(255,Math.max(0,255*(p[i]-lo)/(hi-lo)))
 return ocr({w,h,p})
}