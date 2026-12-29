"use strict";
// Research candidate, not an amount to pay. No UI or network.
function createA4(legacy) {
  function shape(d,a){
    // Count enclosed background components with 4-connectivity.
    const {W,H}=a,N=W*H;
    const on=(x,y)=>d.src[(a.t+y)*d.w+a.l+x];
    const seen=new Uint8Array(N),holes=[];
    for(let j=0;j<N;j++){
      if(seen[j]||on(j%W,(j/W)|0))continue;
      const q=[j];seen[j]=1;let border=false,ty=0;
      for(let i=0;i<q.length;i++){
        const m=q[i],x=m%W,y=m/W|0;ty+=y;
        border=border||x===0||x===W-1||y===0||y===H-1;
        for(const k of [m-W,m+W,m-1,m+1]){
          if(k<0||k>=N||seen[k]||Math.abs(k%W-x)>1||on(k%W,k/W|0))continue;
          seen[k]=1;q.push(k);
        }
      }
      if(!border&&q.length>=Math.max(2,.011*N))holes.push({y:(ty/q.length+.5)/H,n:q.length/N});
    }
    const box=(x0,y0,x1,y1)=>{
      let t=0,v=0;
      for(let y=Math.floor(y0*H);y<Math.ceil(y1*H);y++)
        for(let x=Math.floor(x0*W);x<Math.ceil(x1*W);x++){v+=on(x,y);t++}
      return v/t;
    };
    const cap=y=>{
      let l=W,r=-1;
      for(let i=0;i<Math.max(1,Math.floor(.075*H));i++)
        for(let x=0;x<W;x++)if(on(x,y?H-1-i:i)){l=Math.min(l,x);r=Math.max(r,x)}
      return (r-l+1)/W<=.44 && Math.abs((r+l+1)/(2*W)-.5)<.17;
    };
    const z=legacy.glyph(d,a);
    const stem=cap(0)&&cap(1)&&W/H>.33&&!holes.length;
    const center=box(.37,.15,.63,.85);
    if(holes.length===2)return {v:"8",stem:false};
    if(holes.length===1){
      const {y,n}=holes[0];
      if(y>.39&&y<.61&&n>.10)return {v:"0",stem:false};
      if(y<=.42){
        const right=box(.64,.66,1,.86),foot=box(.08,.84,.48,1);
        if((z[0]==="4"||center>.48)&&foot<.08&&right>.22&&box(.68,.86,1,1)>.25)return {v:"4",stem:false};
        return {v:"9",stem:false};
      }
      if(y>=.58)return {v:"6",stem:false};
    }
    if(z[0]==="Y"||stem)return {v:z[0],stem:true};
    if(W/H<.44&&box(.48,.24,1,.92)>.30)return {v:"1",stem:false};
    if(!holes.length){
      const a1=box(0,.22,.42,.35),a2=box(.62,.21,1,.35),b1=box(0,.66,.36,.8),b2=box(.65,.65,1,.8);
      const top=box(.18,0,.82,.15),bottom=box(.16,.85,.84,1);
      if(a1>.22&&a2<.17&&b2>.18&&top>.32)return {v:"5",stem:false};
      if(b1>.24&&b2<.12&&bottom>.34&&a2>.24)return {v:"2",stem:false};
      if(top>.42&&bottom<.38&&a1<.14&&box(.76,.75,1,.99)<.1&&box(.2,.32,.45,.49)<.18&&W/H>.46)return {v:"7",stem:false};
      if(a1<.18&&b1<.23&&a2>.21&&b2>.23&&W/H>.44&&bottom>.26)return {v:"3",stem:false};
    }
    return {v:z[1]>.33?null:z[0],stem:false};
  }
  function recognize(frame){
    if(!Number.isInteger(frame.w)||!Number.isInteger(frame.h)||frame.w<1||frame.h<1||
       frame.w*frame.h>4000000||frame.data.length!==frame.w*frame.h*3)throw Error("invalid frame");
    const out=[];
    const inv={...frame,data:frame.data.map(x=>255-x)};
    for(const kind of ["ink","red","light"]){
      const d=legacy.parts(kind==="light"?inv:frame,kind==="red"?"red":"ink");
      if(d.all.length>14000)continue;
      const chars=d.all.filter(a=>a.H>=9&&a.W/a.H>.15&&a.W/a.H<1&&a.n>=.105*a.H*a.W);
      const marks=d.all.filter(a=>a.H<=12&&a.W/a.H>=.42&&a.W/a.H<=1.95&&a.n>=.4*a.H*a.W);
      for(const dot of marks){
        const left=chars.filter(a=>a.r<dot.l&&dot.l-a.r<=.45*a.H&&Math.abs(a.b-dot.b)<.16*a.H&&a.H>=3*dot.H&&a.H<=26*dot.H);
        if(left.length!==1)continue;
        const m=left[0],h=m.H,baseline=m.b;
        if(marks.some(a=>a!==dot&&Math.abs(a.l-dot.l)<.14*h&&dot.t-a.t>.28*h&&dot.t-a.t<.9*h))continue;
        const row=chars.filter(a=>Math.abs(a.b-baseline)<.19*h&&a.H>.76*h&&a.H<1.29*h).sort((a,b)=>a.l-b.l);
        let i=row.indexOf(m),j=i+1;
        if(!row[j]||row[j].l<=dot.r||row[j].l-dot.r>.43*h)continue;
        const sep=(a,b)=>d.all.some(s=>s.l>a.r&&s.r<b.l&&s.H<.42*h&&s.H>=.11*h&&s.W<.26*h&&s.b>baseline-.1*h&&s.b<baseline+.32*h);
        while(i>0&&(row[i].l-row[i-1].r<=.41*h||
              ((row.indexOf(m)-i+1)%3===0&&row[i].l-row[i-1].r<.82*h&&sep(row[i-1],row[i]))))i--;
        while(j+1<row.length&&row[j+1].l-row[j].r<=.4*h)j++;
        let group=row.slice(i,j+1),k=group.indexOf(m)+1;
        if(k>9||group.length-k!==2)continue;
        let codes=group.map(a=>shape(d,a));
        const prefix=group[0];
        const typical=group.slice(1).map(a=>a.H).sort((a,b)=>a-b);
        const mid=typical[Math.floor(typical.length/2)];
        // A symbol taller on both edges than the numeral baseline, or a
        // central stem through a curved glyph, is not a leading digit.
        if(k>=2&&(codes[0].stem||(prefix.H>=1.12*mid&&prefix.t<m.t&&prefix.b>baseline&&prefix.W>.4*h))){
          group.shift();codes.shift();k--;
        }
        if(codes.some(z=>!z.v||z.stem))continue;
        const x=group[0].l,y=group[0].t;
        const sign=d.all.some(a=>a.W>.30*h&&a.W<=1.15*h&&a.H<.24*h&&a.r<prefix.l&&
          prefix.l-a.r<=.48*h&&Math.abs(a.t+a.H/2-m.t-.51*h)<.19*h);
        const v=codes.map(z=>z.v);v.splice(k,0,".");
        out.push({candidate:(sign?"-":"")+v.join(""),x,y,kind});
      }
    }
    return out;
  }
  return {recognize};
}
if(typeof module!=="undefined")module.exports=createA4;
