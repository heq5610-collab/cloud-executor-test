"use strict";
// Isolated correction: only thin, light or red foreground components are considered.
// Price candidates are diagnostics. They never enter the phone page.
function createCorrection(legacy,features,templates){
  const distance=(a,b)=>{
    let e=.40*(a[0]-b[0])**2;
    for(let i=1;i<a.length;i++)e+=((a[i]-b[i])/255)**2/(a.length-1);
    return e;
  };
  function classify(d,c){
    const v=features.vector(d,c),scores={};
    for(const [s,b] of templates)scores[s]=Math.min(scores[s]??Infinity,distance(v,b));
    const best=Object.keys(scores).sort((a,b)=>scores[a]-scores[b]);
    if(scores[best[0]]>.175)return legacy.glyph(d,c)[0]==="Y"?"$":"?";
    if(scores[best[1]]-scores[best[0]]<.002)return "?";
    return best[0];
  }
  function scan(frame){
    if(!Number.isInteger(frame.w)||!Number.isInteger(frame.h)||frame.w<1||frame.h<1||
       frame.w*frame.h>4000000||frame.data.length!==frame.w*frame.h*3)throw Error("invalid frame");
    const out=[];
    for(const kind of ["ink","red","light"]){
      const f=kind==="light"?{...frame,data:frame.data.map(x=>255-x)}:frame;
      const d=legacy.parts(f,kind==="red"?"red":"ink");
      if(d.all.length>14000)continue;
      const chars=d.all.filter(a=>a.H>=8&&a.W/a.H>.15&&a.W/a.H<1.06&&a.n>=.1*a.H*a.W);
      const marks=d.all.filter(a=>a.H<=14&&a.W/a.H>=.48&&a.W/a.H<=1.95&&a.n>=.38*a.H*a.W);
      const cache=new Map();
      function code(a){if(!cache.has(a))cache.set(a,classify(d,a));return cache.get(a)}
      for(const dot of marks){
        const left=chars.filter(a=>a.r<dot.l&&dot.l-a.r<=.46*a.H&&Math.abs(a.b-dot.b)<.17*a.H&&a.H>=2.8*dot.H&&a.H<=26*dot.H);
        if(left.length!==1)continue;
        const m=left[0],h=m.H,b=m.b;
        if(marks.some(a=>a!==dot&&Math.abs(a.l-dot.l)<.14*h&&dot.t-a.t>.28*h&&dot.t-a.t<.9*h))continue;
        const row=chars.filter(a=>Math.abs(a.b-b)<.21*h&&a.H>.76*h&&a.H<1.34*h).sort((a,b)=>a.l-b.l);
        let i=row.indexOf(m),j=i+1;
        if(!row[j]||row[j].l<=dot.r||row[j].l-dot.r>.48*h)continue;
        const comma=(a,c)=>d.all.some(t=>t.l>a.r&&t.r<c.l&&t.H<=.55*h&&t.H>=.12*h&&t.W<.32*h&&t.b>b-.09*h&&t.b<=b+.39*h);
        while(i>0){
          const p=row[i-1],q=row[i],gap=q.l-p.r;
          if(gap>.42*h && !((row.indexOf(m)-i+1)%3===0&&gap<.90*h&&comma(p,q)))break;
          i--;if(code(p)==="$")break;
        }
        while(j+1<row.length&&row[j+1].l-row[j].r<=.39*h)j++;
        const group=row.slice(i,j+1);let k=group.indexOf(m)+1;
        if(k>9||group.length-k!==2)continue;
        const prefix=group[0],codes=group.map(code);
        if(k>=2&&(codes[0]==="$"||(codes[0]==="?"&&prefix.H>=1.10*h&&prefix.t<m.t&&prefix.b>b))){group.shift();codes.shift();k--}
        if(codes.some(s=>!/^\d$/.test(s)))continue;
        const minus=d.all.some(a=>a.W>.29*h&&a.W<=1.18*h&&a.H<.25*h&&a.r<prefix.l&&
          prefix.l-a.r<=.60*h&&Math.abs(a.t+a.H/2-m.t-.51*h)<.19*h);
        codes.splice(k,0,".");
        out.push({candidate:(minus?"-":"")+codes.join(""),x:Math.round((group[0].l+group[group.length-1].r)/2),y:Math.round((group[0].t+group[0].b)/2),kind});
      }
    }
    return out;
  }
  return {recognize:scan,classify};
}
if(typeof module!=="undefined")module.exports=createCorrection;
