// P21.5 R10.1. Scriptable, images from Shortcuts. One redacted upright photo.
// The private output contains image pixels. Do not log, save, sync or share this dictionary.
// After decoding each band as PNG use local Extract Text, not a remote OCR service.
function layout10(w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<360||w>2300||h>4600||h/w<1.2||h/w>2.30)return null;
  const W=Math.min(1920,Math.round(w*1.6)),H=Math.round(h*W/w);
  const band=(lo,hi)=>[Math.floor(H*lo),Math.ceil(H*hi)];
  return {W,H,fineTop:band(.12,.29),fineMid:band(.54,.72)};
}
function crop10(images){
  const stop=code=>({ok:false,code,fineTop:"",fineMid:""});
  if(!Array.isArray(images)||images.length!==1||!images[0]||!images[0].size)return stop("ONE_IMAGE");
  const src=images[0],p=layout10(src.size.width,src.size.height);
  if(!p)return stop("CHECK_ORIENTATION_AND_SIZE");
  const out={ok:true,code:"LOCAL_OCR_REQUIRED"};
  let bytes=0;
  for(const key of ["fineTop","fineMid"]){
    const [lo,hi]=p[key];
    const dc=new DrawContext();
    dc.opaque=true;dc.respectScreenScale=false;dc.size=new Size(p.W,hi-lo);
    dc.setFillColor(new Color("#ffffff"));dc.fillRect(new Rect(0,0,p.W,hi-lo));
    dc.drawImageInRect(src,new Rect(0,-lo,p.W,p.H));
    const code=Data.fromPNG(dc.getImage()).toBase64String();
    if(!code||(bytes+=code.length)>12000000)return stop("CHECK_SIZE");
    out[key]=code;
  }
  return out;
}
let result;
try {result=crop10(args.images)} catch(e){result={ok:false,code:"DEVICE_ERROR",fineTop:"",fineMid:""}}
Script.setShortcutOutput(result);
Script.complete();
