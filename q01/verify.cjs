'use strict'
// Offline, fixed-profile matrix verification. No network, file writes or payload output.
// Inputs are 33 lines of 0/1 (1=dark). Only byte mode v4-M, mask 2, canonical padding.
// Restrict the verifier's scope rather than accepting ambiguous, damaged or unsupported input.
const readBlocks = (A=>{
const n=A.length,v=(n-17)/4,bit=(x,y)=>+A[y][x],out=[];
if(v<1||v>10||v%1||A.some(r=>r.length!==n))return out;
let a=0,b=0;
for(let i=0;i<15;i++){
 a|=(i<8?bit(8,i+(i>=6?1:0)):bit(i===8?7:14-i,8))<<i;
 b|=(i<8?bit(n-1-i,8):bit(8,n-15+i))<<i
}
const centers=v===1?[]:v<7?[6,n-7]:[6,(n-1)/2,n-7],raw=[];
for(let c=n-1;c>0;c-=2){if(c===6)c--;
for(let t=0;t<n;t++)for(let x=c;x>=c-1;x--){
 let y=((c+1)&2)?t:n-1-t,p=x*y;
 if(x===6||y===6||(x<9&&y<9)||(x<9&&y>=n-8)||(x>=n-8&&y<9)||v>=7&&(x<6&&y>=n-11||y<6&&x>=n-11))continue;
 if(centers.some(i=>centers.some(j=>Math.abs(x-i)<=2&&Math.abs(y-j)<=2&&!(i===6&&(j===6||j===n-7)||i===n-7&&j===6))))continue;
 raw.push([x,y,bit(x,y),p])
}}
const N=raw.length>>3,wt=z=>z.toString(2).split('1').length-1;
function mul(x,y){let s=0;for(;y;y>>=1){if(y&1)s^=x;x=x<<1^(x&128?285:0)}return s}
for(let f=0;f<32;f++){
 let rem=f;for(let j=0;j<10;j++)rem=(rem<<1)^(rem&512?1335:0);
 const fmt=(f<<10)^rem^21522,d=[wt(a^fmt),wt(b^fmt)];
 if(Math.min(...d)>3)continue;
 const m=f&7,l=(f>>3)^1,e=[[7,10,15,20,26,18,20,24,30,18],[10,16,26,18,24,16,18,22,22,26],[13,22,18,26,18,24,18,22,20,24],[17,28,22,16,22,28,26,26,24,28]][l][v-1],k=[[1,1,1,1,1,2,2,2,2,4],[1,1,1,2,2,4,4,4,5,5],[1,1,2,2,4,4,6,6,8,8],[1,1,2,4,4,4,5,6,8,8]][l][v-1];
 const w=new Uint8Array(N);
 raw.forEach(([x,y,z,p],i)=>{w[i>>3]|=(z^+([ (x+y)%2,y%2,x%3,(x+y)%3,((y>>1)+Math.floor(x/3))%2,p%2+p%3,(p%2+p%3)%2,((x+y)%2+p%3)%2 ][m]===0))<<(7-i%8)});
 let h=0,s=Math.floor(N/k)-e,blocks=Array.from({length:k},(_,i)=>Array(s+(i>=k-N%k?1:0)));
 for(let j=0;j<=s;j++)for(let B of blocks)if(j<B.length)B[j]=w[h++];
 for(let j=0;j<e;j++)for(let B of blocks)B.push(w[h++]);
 let rs=blocks.map(B=>{let fails=0,x=1;for(let j=0;j<e;j++,x=mul(x,2))if(B.reduce((u,z)=>mul(u,x)^z,0))fails++;return fails});
 let info={v,m,level:'LMQH'[l],N,d,rs,valid:false};out.push(info);if(rs.some(Boolean))continue;
 let data=blocks.flatMap(B=>B.slice(0,-e)),pos=0,str='',modes=[];
 function read(len){if(pos+len>data.length*8)throw 0;let val=0;while(len--)val=2*val+((data[pos>>3]>>(7-pos++%8))&1);return val}
 try{while(pos+4<=data.length*8){let mode=read(4);if(!mode)break;modes.push(mode);
 if(mode===7){let z=read(8);if(z>=192)read(16);else if(z>=128)read(8);continue}
 if(mode!==4)throw 0;
 let count=read(v>=10?16:8);
 while(count--)str+=String.fromCharCode(read(8));
 }info.valid=!!str;info.payload=str;info.modes=modes}catch{}
}return out
})
const reconstruct = (payload)=>{
// Independent QR v4-M re-encoder. One ASCII byte-mode segment, mask 2.
if(!/^[\x20-\x7e]{1,62}$/.test(payload))throw Error("Invalid byte-mode input")
const bin=(n,w)=>n.toString(2).padStart(w,'0')
const data=("0100"+bin(payload.length,8)+[...payload].map(ch=>bin(ch.charCodeAt(0),8)).join("")+"0000").match(/.{8}/g).map(b=>parseInt(b,2))
for(let i=0;data.length<64;i++)data.push(i%2?17:236)
const power=[1],log=[0];for(let i=0;i<255;i++){log[power[i]]=i;power.push((power[i]*2)^(power[i]>=128?0x11d:0))}
const mul=(a,b)=>a*b===0?0:power[(log[a]+log[b])%255]
let g=[1];for(let j=0;j<18;j++){g.push(0);for(let i=j+1;i>0;i--)g[i]^=mul(g[i-1],power[j])}
function extend(words){let tmp=words.concat(Array(18).fill(0));for(let i=0;i<32;i++){const v=tmp[i];for(let j=0;j<=18;j++)tmp[i+j]^=mul(g[j],v)}return words.concat(tmp.slice(32))}
let even=extend(data.slice(0,32)),odd=extend(data.slice(32)),seq=even.map((x,i)=>bin(x,8)+bin(odd[i],8)).join("")+"0000000"
const z=Array.from({length:33},()=>Array(33).fill(-1))
for(let i=0;i<33;i++)z[6][i]=z[i][6]=1-(i%2)
function box(x,y,w){for(let r=0;r<33;r++)for(let c=0;c<33;c++){let d=Math.max(Math.abs(r-y),Math.abs(c-x));if(d<=w)z[r][c]=+(w===4?d!==2&&d!==4:d!==1)}}
box(3,3,4);box(3,29,4);box(29,3,4);box(26,26,2);
// Standard precomputed 15-bit format word for M, mask 2.
const fmt="101111001111100";
for(let i=0;i<15;i++){let j=i<6?i:i<8?i+1:18+i;z[8][j]=+fmt[i];z[i<7?32-i:i<9?15-i:14-i][8]=+fmt[i]}
z[25][8]=1;z[8][25]=+fmt[7];
let right=32,dir=-1,k=0;
while(right>0){for(let y=dir===-1?32:0;y>=0&&y<=32;y+=dir){for(let x of [right,right-1])if(z[y][x]===-1)z[y][x]=Number(seq[k++])^Number(x%3===0)}right-=2;if(right===6)right--;dir=-dir}
if(k!==807)throw Error('Wrong data area');return z
}

function check(input, pageHost) {
  const unknown = {verified:false,decision:"UNKNOWN"}
  const hostPattern=/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
  if(typeof pageHost!=="string" || !hostPattern.test(pageHost) || pageHost.length>253) return unknown
  if(!Array.isArray(input)||input.length!==33||!input.every(r=>typeof r==="string"&&/^[01]{33}$/.test(r)))return unknown
  const rows=readBlocks(input)
  if(rows.length!==1) return unknown
  const v=rows[0]
  if(!v.valid||v.v!==4||v.level!=="M"||v.m!==2||v.d.some(Boolean)||v.rs.some(Boolean)||v.modes.join()!=="4")return unknown
  if(!/^[\x21-\x7e]{1,62}$/.test(v.payload)||v.payload.includes('\\'))return unknown
  const url=/^https:\/\/([^\/?#]+)(?:[\/?#].*)?$/i.exec(v.payload)
  if(!url||!hostPattern.test(url[1]))return unknown
  const expected=reconstruct(v.payload)
  if(!expected.every((r,i)=>r.join('')===input[i]))return unknown
  const source=pageHost.toLowerCase(),target=url[1].toLowerCase()
  return {verified:true,verifiedModules:1089,exactHostMatch:source===target,
     differentTld:source.split('.').pop()!==target.split('.').pop(),
     decision:"VERIFY_INDEPENDENTLY",operator:"UNKNOWN",payee:"UNKNOWN",fraud:"UNKNOWN"}
}

function selftest() {
  const good=reconstruct("https://share.example.org/?s=test").map(r=>r.join(''))
  const origin="one.example.com"
  const a=check(good,origin), b=check(good,"share.example.org"), c=check(good,"two.example.org")
  if(!a.verified || a.exactHostMatch || !a.differentTld || !b.verified || !b.exactHostMatch || !c.verified || c.exactHostMatch || c.differentTld) throw Error("host")
  for(let i=0;i<1089;i++){
    const t=good.slice(),y=Math.floor(i/33),x=i%33
    t[y]=t[y].slice(0,x)+(1-Number(t[y][x]))+t[y].slice(x+1)
    if(check(t,origin).verified)throw Error("bit "+i)
  }
  for(const s of ["http://x.example.org/","https://a@x.example.org/","https://x.example.org:8080/","no-url"]){
    if(check(reconstruct(s).map(r=>r.join('')),origin).verified)throw Error("unsupported")
  }
  if(check(good.slice(1),origin).verified)throw Error("shape")
  return {host:3,singleModuleMutationsRejected:1089,unsupportedRejected:5}
}
module.exports={check,selftest}
if(require.main===module){
  if(process.argv[2]==="--selftest") console.log(JSON.stringify(selftest()))
  else {
    const lines=require("node:fs").readFileSync(0,"utf8").trim().split(/\r?\n/)
    console.log(JSON.stringify(check(lines,process.argv[2])))
  }
}
