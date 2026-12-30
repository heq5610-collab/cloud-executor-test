const jpeg=require('../previsit-p215-ads-a8-1-r18/jpeg.cjs')
function iou([x,y,r,b],[l,t,u,v]){
 let a=Math.max(0,Math.min(r,u)-Math.max(x,l))*Math.max(0,Math.min(b,v)-Math.max(y,t))
 return a/((r-x)*(b-y)+(u-l)*(v-t)-a)
}
// Whole-image luminance edge groups, both foreground polarities.
// Group adjacent runs in a sliding strip; keep short text-like components.
function locate(s){
 const {w,h,p}=s.startsWith('iVBOR')?png(s):jpeg(s)
 let out=[]
 for(let [threshold,gap,dy] of [[32,4,2],[22,8,3],[42,14,3]]){
  let parts=[],recent=[]
  function root(a){while(a.parent)a=a.parent;return a}
  for(let y=1;y<h-1;y++){
   recent=recent.filter(e=>e.y>=y-dy)
   let row=[]
   for(let x=1;x<w-1;x++){
    let i=y*w+x
    if(Math.max(Math.abs(p[i+1]-p[i-1]),Math.abs(p[i+w]-p[i-w]))<threshold)continue
    let q=row.at(-1)
    if(q&&x-q.r<=gap){q.r=x+1;q.n++}
    else row.push({x,r:x+1,y,n:1})
   }
   for(let a of row){
    for(let b of recent){
     if(b.x>a.r+1||b.r<a.x-1)continue
     let A=root(a),B=root(b)
     if(A!==B)A.parent=B
    }
    parts.push(a)
   }
   recent.push(...row)
  }
  let groups=new Map()
  for(let a of parts){
   let k=root(a),b=groups.get(k)||[w,h,0,0,0]
   b[0]=Math.min(b[0],a.x);b[1]=Math.min(b[1],a.y)
   b[2]=Math.max(b[2],a.r);b[3]=Math.max(b[3],a.y+1);b[4]+=a.n;groups.set(k,b)
  }
  for(let [l,t,r,b,n] of groups.values()){
   let W=r-l,H=b-t,box=[l,t,r,b]
   if(H>=9&&H<=72&&W/H>=1.85&&W/H<=14&&n>=W*H*.14&&!out.some(a=>iou(box,a)>.6))out.push(box)
  }
 }
 return {w,h,out}
}
function score(out,labels){
 let used=new Set()
 return labels.map(g=>{
  let best=0,id=null
  out.forEach((a,i)=>{if(!used.has(i)&&iou(a,g)>best){best=iou(a,g);id=i}})
  if(best>=.5)used.add(id)
  return {word:g[4],id,best,hit:best>=.5}
 })
}
module.exports={locate,score}
function png(s){
 let b=[],x=0,n=0;for(let c of s.replace(/^data:[^,]*,/,'').replace(/\s/g,'')){if(c==='=')break;let v='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(c);if(v<0)throw Error('base64');x=x<<6|v;n+=6;if(n>=8)b.push(x>>(n-=8)&255)}
 const rgb=require('../previsit-p215-frames-r12/Pixels12.js')
 const white=require('../previsit-p215-case-r13/White13.js')
 const {w,h,data}=(b[25]===6?white(rgb):rgb()).decode(Uint8Array.from(b))
 const p=new Uint8Array(w*h)
 for(let k=0;k<p.length;k++)p[k]=Math.round(.299*data[k*3]+.587*data[k*3+1]+.114*data[k*3+2])
 return {w,h,p}
}
