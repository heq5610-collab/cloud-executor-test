// Synthetic pixels only. A small grayscale raster checks clipping, ordering, scale and title mask.
// This mocks the Scriptable interface, not iOS OCR or real PNG encoding.
function testBands(code) {
  function check(v,m){if(!v)throw Error(m)}
  class Rect{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
  class Size{constructor(width,height){Object.assign(this,{width,height})}}
  class Point{constructor(x,y){Object.assign(this,{x,y})}}
  class Color{constructor(x){this.hex=x}}
  class Draw{
    set size(s){this.w=s.width;this.h=s.height;this.buf=new Uint8Array(this.w*this.h)}
    setFillColor(c){this.c=c.hex==="#ffffff"?255:0}
    fillRect({x,y,width,height}){
      for(let k=y;k<y+height;k++)this.buf.fill(this.c,k*this.w+x,k*this.w+x+width);
    }
    drawImageInRect(img,r){
      for(let y=Math.max(0,r.y);y<Math.min(this.h,r.y+r.height);y++){
        let sy=Math.floor((y-r.y)*img.size.height/r.height);
        for(let x=Math.max(0,r.x);x<Math.min(this.w,r.x+r.width);x++){
          const sx=Math.floor((x-r.x)*img.size.width/r.width);
          this.buf[y*this.w+x]=img.pixel(sx,sy);
        }
      }
    }
    drawImageAtPoint(img,p){this.drawImageInRect(img,new Rect(p.x,p.y,img.size.width,img.size.height))}
    getImage(){return {size:new Size(this.w,this.h),pixel:(x,y)=>this.buf[this.w*y+x]}}
  }
  function mock(images){
    let out,done=0,files=[];
    const Data={fromPNG:img=>{files.push(img);return {toBase64String:()=>"mock"+files.length}}};
    const Script={setShortcutOutput:x=>out=x,complete:()=>done++};
    Function("args","DrawContext","Rect","Point","Size","Color","Data","Script",code)({images},Draw,Rect,Point,Size,Color,Data,Script);
    check(done===1,"completion count");return {out,files};
  }
  function synthetic(width,height){
    return {size:new Size(width,height),pixel:(x,y)=>{
      const t=y/height;
      if(t<.055)return 1;
      if(t>=.90)return 2;
      if(t>.077&&t<.099)return (x/width>.23&&x/width<.77)?3:4;
      if(t>.5&&t<.52)return 5;
      if(t>.77&&t<.78)return 6;
      return 8;
    }};
  }
  const pages=[];
  for(const [w,h] of [[1290,2796],[1170,2532],[430,932]]){
    const {out,files}=mock([synthetic(w,h)]);
    check(out.ok&&out.middle==="mock1"&&out.lower==="mock2"&&files.length===2,"mapping");
    const info=files.map((img,i)=>{
      const {width,height}=img.size,seen=new Set();
      for(let y=0;y<height;y++)for(const q of [.04,.5,.96])seen.add(img.pixel(Math.floor(width*q),y));
      check(!seen.has(1)&&!seen.has(2)&&!seen.has(4),"bars and margins");
      check(seen.has(3)&&seen.has(5)&&seen.has(6)===!!i&&seen.has(255),"header and expected rows");
      return [width,height];
    });
    pages.push({input:[w,h],output:info});
  }
  const one=synthetic(1290,2796);
  const bad=[[],[one,one],[synthetic(1290,1520)],[synthetic(2796,1290)],[synthetic(250,542)],[synthetic(2100,4550)]];
  for(const b of bad){const {out,files}=mock(b);check(!out.ok&&!out.middle&&!out.lower&&!files.length,"invalid frame");}
  return {pages,rejected:bad.length};
}
if(typeof module!=="undefined"&&require.main===module)console.log(testBands(require("node:fs").readFileSync(require("node:path").join(__dirname,"ComplaintBands8.js"),"utf8")));
