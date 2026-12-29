// Tiny numeric OCR for explicit decimal price candidates on light screens.
// No merchant, currency, payable total or success inference. Offline research.
// Contrast masks plus connected components and normalized glyph distances.
function decimal12(){
  const glyphs=[
    ["01110","11011","10001","10001","10001","11011","01110"],
    ["00100","01100","00100","00100","00100","00100","00100"],
    ["01110","10001","00001","00010","00100","01000","11111"],
    ["11110","00001","00001","01110","00001","00001","11110"],
    ["00010","00110","01010","01010","10010","11111","00010"],
    ["01111","01000","11110","00001","00001","10001","01110"],
    ["00110","01000","10000","11110","10001","10001","01110"],
    ["11111","00001","00010","00100","00100","01000","01000"],
    ["01110","10001","10001","01110","10001","10001","01110"],
    ["01110","10001","10001","01111","00001","00010","01100"]
  ];
  function parts({w,h,data},kind){
    const z=new Uint8Array(w*h),q=new Int32Array(w*h),all=[];
    for(let i=0,p=0;i<w*h;i++,p+=3){
      const r=data[p],g=data[p+1],b=data[p+2];
      z[i]=+(kind==="warm"?r>=190&&r-g>54&&g-b>25:Math.max(r,g,b)<178&&Math.min(r,g,b)<144);
    }
    const src=z.slice();
    for(let i=0;i<z.length;i++)if(z[i]){
      let l=w,t=h,r=0,b=0,n=1,p=0;z[i]=0;q[0]=i;
      while(p<n){
        const u=q[p++],x=u%w,y=(u/w)|0;
        if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
        for(let a=-1;a<=1;a++)for(let j=-1;j<=1;j++){
          const v=u+j*w+a;
          if(x+a>=0&&x+a<w&&z[v]){q[n++]=v;z[v]=0}
        }
      }
      const W=r+1-l,H=b+1-t;
      if(H>=2&&H<=64&&n>=3&&W<=H*1.5&&l>0&&t>0&&b<h-1&&r<w-1)all.push({l,t,r,b,n,W,H});
    }
    return {src,w,all};
  }
  function glyph({src,w},a){
    if(a.W/a.H<.46){
      // Digit one: narrow stem concentrated on the right below the cap.
      let good=0,rows=0;
      for(let y=Math.floor(.36*a.H);y<a.H-1;y++){
        let right=0,left=0;
        for(let x=0;x<a.W;x++)if(src[(a.t+y)*w+a.l+x]){
          if(x<a.W*.33)left++;else right++;
        }
        good+=+(right>0&&left===0);rows++;
      }
      if(good>=.72*rows)return ["1",0];
    }
    let bins=Array(35).fill(0),ct=bins.slice();
    for(let i=0;i<a.H;i++)for(let j=0;j<a.W;j++){
      const k=Math.floor((i+.5)*7/a.H)*5+Math.floor((j+.5)*5/a.W);
      bins[k]+=src[(i+a.t)*w+j+a.l];ct[k]++;
    }
    const mask=bins.map((n,i)=>n/(ct[i]||1));
    const scores=glyphs.map((g,id)=>[String(id),[...g.join("")].reduce((z,v,i)=>z+(Number(v)-mask[i])**2,0)/35]);
    scores.sort((a,b)=>a[1]-b[1]);
    // An open lower-left edge distinguishes a five from a closed six.
    if(["5","6"].includes(scores[0][0]) && mask[20]+mask[21]<.35 && mask[24]>.45){
      return scores.find(item=>item[0]==="5");
    }
    return scores[0];
  }
  function recognize(f){
    const hits=[];
    for(const kind of ["warm","ink"]){
      const d=parts(f,kind);
      for(const dot of d.all.filter(a=>a.H<=11&&a.W/a.H>.5&&a.W/a.H<1.6&&a.n>=.52*a.H*a.W)){
        const left=d.all.filter(a=>a.H>=12&&a.H>=3*dot.H&&a.H<=12*dot.H&&a.W/a.H<.92&&a.r<dot.l&&dot.l-a.r<=.4*a.H&&Math.abs(a.b-dot.b)<=.13*a.H);
        if(left.length!==1)continue;
        const m=left[0],seq=d.all.filter(a=>a.H>=.82*m.H&&a.H<=1.18*m.H&&a.W/a.H<.92&&Math.abs(a.b-dot.b)<.16*m.H).sort((a,b)=>a.l-b.l);
        let i=seq.indexOf(m),j=i+1;if(i<0||!seq[j]||seq[j].l<=dot.r||seq[j].l-dot.r>.41*m.H)continue;
        while(i>0&&seq[i].l-seq[i-1].r<.37*m.H)i--;
        while(j+1<seq.length&&seq[j+1].l-seq[j].r<.37*m.H)j++;
        const a=seq.slice(i,j+1),k=a.indexOf(m)+1;
        if(k>6||a.length-k>2||a.length<2)continue;
        let v=a.map(t=>glyph(d,t));
        if(v.some(x=>x[1]>.24))continue;
        let chars=v.map(x=>x[0]);chars.splice(k,0,".");
        hits.push({candidate:chars.join(""),x:a[0].l,y:m.t,kind});
      }
    }return hits;
  }
  return {recognize,parts,glyph};
}
if(typeof module!=="undefined")module.exports=decimal12;
