// These are geometry checks on a drawing mock, not real OCR, PNG or phone timing.
function narrowGeometry(source){
  class Size{constructor(width,height){Object.assign(this,{width,height})}}
  class Rect{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
  class Color{}
  class Canvas{
    setFillColor(){} fillRect(){}
    drawImageInRect(img,r){ this.r=r; this.img=img; }
    getImage(){return this}
  }
  const cases=[[1080,1440],[1152,1536],[1290,2796],[390,844],[2300,4600]];
  const run=(w,h,large=false)=>{
    const images=[{size:new Size(w,h)}],draws=[];
    let result,count=0;
    const Script={setShortcutOutput:t=>result=t,complete:()=>count++};
    const Data={fromPNG:dc=>{draws.push(dc);return {toBase64String:()=>large?"0".repeat(6100000):String(draws.length)}}};
    Function("args","DrawContext","Size","Rect","Color","Data","Script",source)({images},Canvas,Size,Rect,Color,Data,Script);
    if(count!==1)throw Error("completion");
    return {result,draws};
  };
  let checks=0;
  for(const [w,h] of cases){
    const {result,draws}=run(w,h);
    if(!result.ok||result.fineTop!=="1"||result.fineMid!=="2"||draws.length!==2)throw Error("order");
    const W=Math.min(1920,Math.round(w*1.6)), H=Math.round(h*W/w);
    for(const [i,[lo,hi]] of [[12,29],[54,72]].entries()){
      const dc=draws[i],a=Math.floor(lo*H/100),b=Math.ceil(hi*H/100);
      if(dc.r.y!==-a||dc.size.height!==b-a||dc.r.x!==0||dc.size.width!==W||
         dc.r.width!==W||dc.r.height!==H||dc.respectScreenScale!==false)throw Error("bounds");
      const required=i===0?[.15,.18,.23,.25]:[.61,.65];
      for(const y of required){
        if(y*H<a||y*H>=b)throw Error("text area");
        checks++;
      }
    }
  }
  const invalid=[run(1400,1050),run(180,390),run(1152,1536,true)];
  if(invalid.some(t=>t.result.ok||t.result.fineMid!==""||t.result.fineTop!==""))throw Error("partial leak");
  return {layouts:cases.length,verticalProbes:checks,rejected:invalid.length};
}
if(typeof module!=="undefined"&&require.main===module){
  console.log(narrowGeometry(require("node:fs").readFileSync(require("node:path").join(__dirname,"TightBands10.js"),"utf8")));
}
