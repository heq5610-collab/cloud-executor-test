// Baseline interleaved JPEG. Return first component (Y for YCbCr), no EXIF rotation.
module.exports=function jpeg64(s){
let b=[],x=0,n=0;for(let c of s.replace(/^data:[^,]*,/,'').replace(/\s/g,'')){if(c==='=')break;let v='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(c);if(v<0)throw Error('base64');x=x<<6|v;n+=6;if(n>=8)b.push(x>>(n-=8)&255)}
let i=0,u=()=>{if(i>=b.length)throw Error('EOF');return b[i++]},word=()=>u()*256+u(),Q=[],H=[],C=[],w,h,W=1,T=1,dri=0,Z=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];if(word()!=65496)throw Error('SOI');
for(;;){if(u()!=255)throw Error('marker');let m=u();while(m===255)m=u();let end=i+word();if(end>b.length||end<i)throw Error('length');
if(m===219)while(i<end){let t=u();Q[t&15]=Array.from({length:64},()=>t>>4?word():u())}
if(m===196)while(i<end){let h=H[u()]=[],L=b.slice(i,i+=16),a=0;for(let l of L){a*=2;let r=[];h.push(r);while(l--)r[a++]=u()}}
if(m===221)dri=word();if(m===192){if(u()!=8)throw Error('precision');h=word();w=word();for(let j=u();j--;){let id=u(),t=u(),a=t>>4,d=t&15;if(!a||!d||a>4||d>4)throw Error('size');C.push({id,a,d,q:u(),dc:0});W=Math.max(W,a);T=Math.max(T,d)}}
if(m===218){if(!w||!h||w*h>5e7||u()!=C.length||C[0].a!=W||C[0].d!=T)throw Error('baseline only');
let scan=C.map(()=>{let id=u(),c=C.find(z=>z.id===id),t=u();c.D=H[t>>4];c.A=H[16+(t&15)];return c});if(u()||u()!=63||u())throw Error('scan');let p=new Uint8Array(w*h),bits=0,B,mc=0,K=Array.from({length:64},(_,k)=>Math.cos((2*(k>>3)+1)*(k%8)*Math.PI/16)*(k%8?0.5:Math.SQRT1_2/2));
function bit(){if(!bits){B=u();if(B===255&&u()!==0)throw Error('stuff');bits=8}return B>>--bits&1}
function sym(t){let a=0;for(let r of t){a=a*2+bit();if(r[a]!=null)return r[a]}throw Error('huff')}
function val(l){if(!l)return 0;let a=0;for(let j=l;j--;)a=a*2+bit();return a<2**(l-1)?a+1-2**l:a}
let A=new Float64Array(64),R=A.slice();for(let y=0;y<h;y+=8*T)for(let x=0;x<w;x+=8*W){if(dri&&mc&&mc%dri===0){bits=0;if(u()!=255)throw Error('restart');let m=u();while(m===255)m=u();if((m&248)!=208)throw Error('rst');for(let c of C)c.dc=0}mc++;
for(let c of scan)for(let j=0;j<c.d;j++)for(let k=0;k<c.a;k++){let q=Q[c.q];A.fill(0);A[0]=(c.dc+=val(sym(c.D)))*q[0];for(let z=1;z<64;z++){let v=sym(c.A);if(!v)break;z+=v>>4;if(z>=64)throw Error('ac');A[Z[z]]=val(v&15)*q[z]}
if(c!==C[0])continue;for(let t=0;t<64;t++){let v=0;for(let r=0;r<8;r++)v+=A[(t&56)+r]*K[8*(t%8)+r];R[t]=v}
for(let t=0;t<64;t++){let X=x+8*k+t%8,Y=y+8*j+(t>>3);if(X>=w||Y>=h)continue;let v=128;for(let r=0;r<8;r++)v+=R[8*r+t%8]*K[(t&56)+r];p[Y*w+X]=Math.min(255,Math.max(0,Math.round(v)))}}}return {w,h,p}
}i=end}}
