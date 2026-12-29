// Synthetic pixels only. A small grayscale raster checks clipping, ordering, scale and overlap.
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
  const fixtures=[[360,432],[540,960],[1152,1536],[1290,2796],[2300,4600]];
  let rows=0,overlap=0;
  for(const [w,h] of fixtures){
    const src={size:new Size(w,h),pixel:(x,y)=>(x*37+y*13)%251};
    const W=Math.min(1480,Math.round(w*1.4)),H=Math.round(W*h/w);
    const {out,files}=mock([src]);
    check(out.ok&&files.length===3&&out.top==="mock1"&&out.center==="mock2"&&out.bottom==="mock3","order");
    const count=new Uint8Array(H);
    for(const [idx,[a,b]] of [[0,42],[28,76],[56,100]].entries()){
      const lo=Math.floor(H*a/100),hi=Math.ceil(H*b/100),file=files[idx];
      check(file.size.height===hi-lo&&file.size.width===W,"height");
      for(let y=lo;y<hi;y++){
        count[y]++;
        for(const x of [0,W>>1,W-1])check(file.pixel(x,y-lo)===src.pixel(Math.floor(x*w/W),Math.floor(y*h/H)),"offset");
      }
    }
    check(count.every(v=>v===1||v===2),"row coverage");
    check(count[Math.floor(.33*H)]===2&&count[Math.floor(.63*H)]===2,"overlap");
    rows+=H;overlap+=count.filter(x=>x===2).length;
  }
  const neg=[[],[{},{}],null,[{size:new Size(320,700)}],[{size:new Size(1080,720)}],[{size:new Size(900,2200)}]];
  for(const a of neg)check(mock(a).out.ok===false,"reject");
  return {fixtures:fixtures.length,rows,overlap,invalidInputs:neg.length};
}
if(typeof module!=="undefined"&&require.main===module){
  console.log(testBands(require("node:fs").readFileSync(require("node:path").join(__dirname,"PhotoBands9.js"),"utf8")));
}
