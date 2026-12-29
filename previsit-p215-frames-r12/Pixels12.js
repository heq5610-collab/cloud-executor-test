// R12 offline comparison helper for trusted, noninterlaced, RGB8 phone frames only.
// No disk, device, network or OCR APIs. Bounds limit test-fixture inputs.
function pixels12(){
  function check(x){if(!x)throw Error("Unexpected RGB PNG fixture")}
  const cat=(...list)=>{let z=new Uint8Array(list.reduce((n,v)=>n+v.length,0)),o=0;for(const v of list){z.set(v,o);o+=v.length}return z};
  const u32=x=>Uint8Array.of(x>>>24,x>>>16,x>>>8,x);
  const read=(d,i)=>new DataView(d.buffer,d.byteOffset,d.length).getUint32(i);
  const adler=d=>{let a=1,b=0;for(let v of d){a=(a+v)%65521;b=(b+a)%65521}return (b*65536+a)>>>0};
  const crc=d=>{let n=-1;for(const v of d){n^=v;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)}return (~n)>>>0};
  const tag=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
  const signature=Uint8Array.of(137,80,78,71,13,10,26,10);
  function inflate(d,size){
    check((d[0]&15)===8 && (d[0]*256+d[1])%31===0 && !(d[1]&32));
    const out=new Uint8Array(size);let pos=16,n=0,last=0;
    function bits(k){check(pos+k<=(d.length-4)*8);let x=0;for(let i=0;i<k;i++,pos++)x|=((d[pos>>3]>>(pos&7))&1)<<i;return x}
    function table(lens){
      let a=Array.from({length:16},()=>[]),code=0;
      for(let i=1;i<=15;i++){code*=2;for(let j=0;j<lens.length;j++)if(lens[j]===i){check(code<1<<i);a[i][code++]=j}}
      return ()=>{let c=0;for(let i=1;i<=15;i++){c=c*2+bits(1);if(a[i][c]!==undefined)return a[i][c]}check(false)}
    }
    while(!last){
      last=bits(1);let kind=bits(2);check(kind!==3);
      if(!kind){
        pos=(pos+7)&~7;let len=bits(16);check((len^bits(16))===65535&&n+len<=size);
        for(let j=0;j<len;j++)out[n++]=bits(8);continue;
      }
      let lit,dist;
      if(kind===1){
        lit=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dist=table(Array(32).fill(5));
      }else{
        let nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,cl=Array(19).fill(0),ls=[];
        const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
        for(let j=0;j<nc;j++)cl[order[j]]=bits(3);
        const sym=table(cl);
        while(ls.length<nl+nd){let x=sym();if(x<16)ls.push(x);else{
          check(x!==16||ls.length>0);let z=x===16?ls[ls.length-1]:0;
          let rep=x===16?bits(2)+3:x===17?bits(3)+3:bits(7)+11;
          while(rep--)ls.push(z);
        }}
        check(ls.length===nl+nd&&ls[256]>0);lit=table(ls.slice(0,nl));dist=table(ls.slice(nl));
      }
      for(;;){
        let x=lit();if(x===256)break;check(n<size);
        if(x<256){out[n++]=x;continue}
        check(x<=285);const li=x-257,le=Math.max(0,(li>>2)-1);
        let len=li===28?258:[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227][li]+bits(le);
        let di=dist();check(di<=29);let de=Math.max(0,(di>>1)-1);
        let off=di<4?di+1:1+((2+(di&1))<<de)+bits(de);check(off<=n&&n+len<=size);
        while(len--){out[n]=out[n-off];n++}
      }
    }
    check(n===size&&adler(out)===read(d,d.length-4));return out;
  }
  function decode(d){
    check(d.length<12e6&&signature.every((v,i)=>v===d[i]));
    let w,h,done=false,parts=[];
    for(let i=8;i+12<=d.length;){
      let n=read(d,i),k=String.fromCharCode(...d.subarray(i+4,i+8)),s=d.subarray(i+8,i+8+n);
      check(i+12+n<=d.length&&crc(d.subarray(i+4,i+8+n))===read(d,i+8+n));
      if(k==="IHDR"){w=read(s,0);h=read(s,4);check(i===8&&n===13&&w>0&&h>0&&w*h<=3200000&&s[8]===8&&s[9]===2&&!s[10]&&!s[11]&&!s[12])}
      if(k==="IDAT")parts.push(s);
      if(k==="IEND"){done=true;break}
      i+=n+12;check(parts.length<=256)
    }
    check(w&&h&&done&&parts.length);let m=w*3,raw=inflate(cat(...parts),(m+1)*h),data=new Uint8Array(m*h);
    for(let y=0,p=0,i=0;y<h;y++){
      let mode=raw[p++];check(mode<5);
      for(let x=0;x<m;x++,i++){
        let a=x<3?0:data[i-3],b=y?data[i-m]:0,c=x<3||!y?0:data[i-m-3],u=a+b-c;
        let aa=Math.abs(u-a),bb=Math.abs(u-b),cc=Math.abs(u-c);
        let q=mode===0?0:mode===1?a:mode===2?b:mode===3?(a+b)>>1:aa<=bb&&aa<=cc?a:bb<=cc?b:c;
        data[i]=raw[p++]+q;
      }
    }return {w,h,data}
  }
  function encode({w,h,data}){
    check(data.length===w*h*3&&w*h<=3200000&&w>0&&h>0);
    const chunk=(k,d)=>{let t=cat(tag(k),d);return cat(u32(d.length),t,u32(crc(t)))};
    const m=w*3,r=new Uint8Array(h*(m+1));for(let y=0;y<h;y++)r.set(data.subarray(y*m,(y+1)*m),y*(m+1)+1);
    let blocks=[Uint8Array.of(120,1)];
    for(let i=0;i<r.length;i+=65535){
      let a=r.subarray(i,i+65535),n=a.length;
      blocks.push(Uint8Array.of(i+n===r.length?1:0,n,n>>8,~n,~n>>8),a);
    }
    return cat(signature,chunk("IHDR",cat(u32(w),u32(h),Uint8Array.of(8,2,0,0,0))),chunk("IDAT",cat(...blocks,u32(adler(r)))),chunk("IEND",new Uint8Array(0)));
  }
  function band({w,h,data},lo,hi){
    check(0<=lo&&lo<hi&&hi<=100);
    let y=Math.floor(lo*h/100),z=Math.ceil(hi*h/100);
    return {w,h:z-y,data:data.slice(3*w*y,3*w*z)}
  }
  return {decode,encode,band};
}
if(typeof module!=="undefined")module.exports=pixels12;
