// Tiny numeric OCR for explicit decimal price candidates on light screens.
// No merchant, currency, payable total or success inference. Offline research.
// Contrast masks plus connected components and normalized glyph distances.
function decimal13(){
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
      z[i]=+(kind==="red"?r-g>=7&&g<=166:g<193&&Math.max(r,g,b)-Math.min(r,g,b)<37);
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
      if(H>=1&&H<=64&&n>=1&&W<=64&&l>0&&t>0&&b<h-1&&r<w-1)all.push({l,t,r,b,n,W,H});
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
    // Reject yuan-sign stems, recover open-topped 5 vs mirrored 3/6.
    if(a.W/a.H>.69 && mask[32]>.5 && mask[30]+mask[34]<.35 &&
       mask[0]+mask[4]>.7 && mask[2]<.33)return ["Y",0];
    if(mask[0]+mask[1]+mask[2]+mask[3]>2.45&&mask[5]+mask[6]>.65&&
       mask[8]+mask[9]<.35&&mask[23]+mask[24]>.48&&mask[20]+mask[21]<.48)return ["5",0];
    if(mask[0]+mask[1]<.45 && mask[20]+mask[21]>.78 &&
       mask[24]>.48 && mask[30]+mask[31]+mask[32]+mask[33]+mask[34]>1.45 &&
       mask[22]<.4 && mask[3]+mask[4]<.6)return ["6",0];
    const scores=glyphs.map((g,id)=>[String(id),[...g.join("")].reduce((z,v,i)=>z+(Number(v)-mask[i])**2,0)/35]);
    scores.sort((a,b)=>a[1]-b[1]);
    // An open lower-left edge distinguishes a five from a closed six.
    if(["5","6"].includes(scores[0][0]) && mask[20]+mask[21]<.35 && mask[24]>.45){
      return scores.find(item=>item[0]==="5");
    }
    return scores[0];
  }
  function recognize(f) {
    if(!Number.isInteger(f.w)||!Number.isInteger(f.h)||f.w<1||f.h<1||f.w*f.h>4000000||f.w*f.h*3!==f.data.length)throw Error("invalid RGB");
    let hits=[];
    for(const kind of ["red","ink"]){
      let d=parts(f,kind);
      if(d.all.length>14000)continue;
      const ds=d.all.filter(a=>a.H>=10&&a.W/a.H<.96&&a.W/a.H>.21&&a.n>=.12*a.W*a.H);
      for(const dot of d.all.filter(a=>a.H<=9&&a.W/a.H>=.45&&a.W/a.H<=1.6&&a.n>=.45*a.H*a.W)){
        let left=ds.filter(a=>a.H>=3*dot.H&&a.H<=22*dot.H&&a.r<dot.l&&dot.l-a.r<=.46*a.H&&Math.abs(a.b-dot.b)<=.16*a.H);
        if(left.length!==1)continue;
        let m=left[0],seq=ds.filter(a=>a.H>=.80*m.H&&a.H<=1.22*m.H&&Math.abs(a.b-dot.b)<.18*m.H).sort((a,b)=>a.l-b.l);
        // The lower mark of a digital clock colon is not a decimal.
        if(d.all.some(a=>a!==dot && a.H<.4*m.H && a.W<.4*m.H &&
           Math.abs(a.l-dot.l)<=.13*m.H && dot.t-a.t>.30*m.H && dot.t-a.t<.90*m.H))continue;
        let i=seq.indexOf(m),j=i+1;
        if(!seq[j]||seq[j].l<=dot.r||seq[j].l-dot.r>.45*m.H)continue;
        while(i>0&&seq[i].l-seq[i-1].r<=.42*m.H)i--;
        while(j+1<seq.length&&seq[j+1].l-seq[j].r<=.42*m.H)j++;
        let group=seq.slice(i,j+1),k=group.indexOf(m)+1;
        if(k>7||group.length-k!==2)continue;
        let v=group.map(a=>glyph(d,a));
        if(v[0][0]==="Y"){group.shift();v.shift();k--}
        if(k<1||k>6||v.some(([c,p])=>c==="Y"||p>.31))continue;
        let x=group[0].l,y=m.t;
        const minus=d.all.some(a=>a.W>=.38*m.H&&a.W<=1.1*m.H&&a.H<=.24*m.H&&a.r<x&&x-a.r<=.32*m.H&&Math.abs(a.t+a.H/2-y-.5*m.H)<.18*m.H);
        let chars=v.map(a=>a[0]);chars.splice(k,0,".");
        hits.push({candidate:(minus?"-":"")+chars.join(""),x,y,kind});
      }
    }
    return hits;
  }
  return {recognize,parts,glyph};
}
if(typeof module!=="undefined")module.exports=decimal13;
