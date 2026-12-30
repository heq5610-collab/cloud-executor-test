module.exports=({w,h,p},box=[0,0,w,h])=>{
 let [L,T,R,B]=box,mask=new Uint8Array(w*h),glyph=[]
 for(let y=T;y<B;y++)for(let x=L;x<R;x++)if(p[y*w+x]<136)mask[y*w+x]=1
 for(let i=0;i<mask.length;i++){
 if(!mask[i])continue
 let q=[i],x0=w,x1=0,y0=h,y1=0;mask[i]=0
 for(let j=0;j<q.length;j++){let u=q[j],x=u%w,y=u/w|0
 x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 for(let v of [u-1,u+1,u-w,u+w,u-w-1,u-w+1,u+w-1,u+w+1])if(mask[v]&&Math.abs(v%w-x)<=1){mask[v]=0;q.push(v)}}
 let H=y1-y0+1,W=x1-x0+1
 if(H<2||H>h*.8||W>w*.4)continue
 let ink=(a,b,c,d)=>{let z=0,n=0;for(let y=Math.floor(y0+b*H);y<y0+d*H;y++)for(let x=Math.floor(x0+a*W);x<x0+c*W;x++){n++;if(p[y*w+x]<136)z++}return z/n}
 let seg=[[.28,0,.72,.2],[0,.18,.38,.42],[.62,.18,1,.42],[.29,.4,.71,.6],[0,.58,.38,.82],[.62,.58,1,.82],[.28,.8,.72,1]].map(v=>ink(...v))
 let bits=['1110111','0010010','1011101','1011011','0111010','1101011','1101111','1010010','1111111','1111011']
 let cost=bits.map(b=>seg.reduce((a,s,i)=>a+Math.abs(Math.min(s*1.8,1)-Number(b[i])),0))
 let char=W/H<.49?'1':seg[6]<.27&&seg[3]>.35&&seg[5]>.39?'4':String(cost.indexOf(Math.min(...cost)))
 glyph.push({x:x0,y:y0,W,H,char,seg:seg.map(s=>Math.round(s*10))})
 }
 let rows=[]
 for(let g of glyph.filter(g=>g.H>=Math.max(13,h*.018)&&g.W/g.H<.87&&g.W/g.H>.19).sort((a,b)=>a.x-b.x)){
 let r=rows.find(r=>Math.abs(r.y-g.y)<g.H*.18&&Math.abs(r.H-g.H)<g.H*.19&&g.x-r.end<g.H*.85)
 if(!r){r={y:g.y,H:g.H,end:g.x,d:[]};rows.push(r)}
 r.end=g.x+g.W;r.d.push(g)
 }
 return rows.filter(r=>r.d.length>=3).map(({d,y,H})=>{
 let out='',x=d[0].x
 let broken=glyph.some(g=>g.x<x&&x-g.x<H&&g.H<H*.55&&g.H>H*.28&&Math.abs(g.y-y)<.16*H)
 if(broken)return {out:null,reason:'fragmented leading glyph',y,d}
 if(glyph.some(g=>g.W>=g.H*1.6&&g.W<H*.6&&g.x<x&&x-g.x<H&&Math.abs(g.y-y-H*.5)<H*.2))out='-'
 for(let g of d){
 if(glyph.some(t=>t.x>=x&&t.x<g.x&&t.H<H*.28&&Math.abs(t.y+t.H-y-H)<H*.15))out+='.'
 if(!(g===d[0]&&g.seg[0]===0&&g.seg[3]>=8&&g.seg[1]>=3&&g.seg[2]>=3))out+=g.char;x=g.x+g.W}
 return {out,y,d}
 })
}