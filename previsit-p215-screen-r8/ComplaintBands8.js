// P21.5 R8.1 complaint detail ONLY. Use one already redacted, full, upright iPhone screenshot.
// Scriptable shortcut "Images" input. Results are sensitive image data in memory, never for sharing.
// Decode middle and lower separately using the Shortcuts Base64 Decode action, then Extract Text.
// Do NOT display or copy this dictionary. Keep OCR input/output on this device.
function layout8(w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<360||w>1800||h/w<2.13||h/w>2.20||h>3900)return null;
  const W=Math.min(1480,Math.round(w*1.65)), H=Math.round(h*W/w);
  const line=(a,b)=>({first:Math.floor(H*a),last:Math.ceil(H*b)});
  return {W,H,spacer:18,title:line(.061,.112),titleMargin:Math.floor(.174*W),
    body:[line(.30,.735),line(.448,.891)]};
}
function extract8(images){
  const stop=code=>({ok:false,code,middle:"",lower:""});
  if(!Array.isArray(images)||images.length!==1||!images[0]||!images[0].size)return stop("ONE_UPRIGHT_IMAGE");
  const original=images[0],p=layout8(original.size.width,original.size.height);
  if(!p)return stop("UNSUPPORTED_ASPECT");
  const {W,H,title,body,spacer,titleMargin}=p;
  function blank(h){
    const dc=new DrawContext();
    dc.opaque=true; dc.respectScreenScale=false; dc.size=new Size(W,h);
    dc.setFillColor(new Color("#ffffff"));dc.fillRect(new Rect(0,0,W,h));return dc;
  }
  const labelHeight=title.last-title.first;
  const hdr=blank(labelHeight);
  hdr.drawImageInRect(original,new Rect(0,-title.first,W,H));
  hdr.fillRect(new Rect(0,0,titleMargin,labelHeight));
  hdr.fillRect(new Rect(W-titleMargin,0,titleMargin,labelHeight));
  const titleImage=hdr.getImage();
  const render=b=>{
    const offset=labelHeight+spacer;
    const frame=blank(offset+b.last-b.first);
    frame.drawImageInRect(original,new Rect(0,offset-b.first,W,H));
    frame.fillRect(new Rect(0,0,W,offset));
    frame.drawImageAtPoint(titleImage,new Point(0,0));
    return Data.fromPNG(frame.getImage()).toBase64String();
  };
  const middle=render(body[0]),lower=render(body[1]);
  if(!middle||!lower||middle.length+lower.length>8000000)return stop("CHECK_SIZE");
  return {ok:true,code:"OCR_REQUIRED",middle,lower};
}
function send8(){
  let result;
  try{result=extract8(args.images);}catch(e){result={ok:false,code:"DEVICE_ERROR",middle:"",lower:""};}
  Script.setShortcutOutput(result);
  Script.complete();
}
send8();
