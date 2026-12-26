// Pack64 1.0 | offline | no clipboard, network, logs or input filenames
const limit=10*1024*1024, chunk=1024;
const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function check(ok,msg="校验失败，已停止导出"){if(!ok)throw Error(msg)}
function decode(s){
  s=s.replace(/\s/g,"");
  check(s.length%4===0);
  let out=new Uint8Array(s.length/4*3-(s.endsWith("==")?2:s.endsWith("=")?1:0));
  let v=0,b=0,n=0;
  for(let i=0;i<s.length&&s[i]!=="=";i++){
    let k=abc.indexOf(s[i]);check(k>=0);
    v=(v<<6)|k;b+=6;
    if(b>=8){b-=8;out[n++]=v>>>b}
  }
  check(n===out.length && !(v&((1<<b)-1)));return out;
}
function encode(a){
  let s="";
  for(let i=0;i<a.length;i+=3){
    let x=(a[i]<<16)|(a[i+1]<<8)|a[i+2];
    s+=abc[x>>>18]+abc[(x>>>12)&63]+(i+1<a.length?abc[(x>>>6)&63]:"=")+(i+2<a.length?abc[x&63]:"=");
  }
  return s;
}
const K=[],H=[];
for(let n=2;K.length<64;n++){
  let prime=true;
  for(let i=2;i*i<=n;i++)if(n%i===0){prime=false;break}
  if(prime){K.push((Math.pow(n,1/3)*4294967296)|0);if(H.length<8)H.push((Math.sqrt(n)*4294967296)|0)}
}
function rot(x,n){return (x>>>n)|(x<<(32-n))}
function sha(a){
  let S=H.slice(),w=new Int32Array(64),L=a.length;
  const padded=(L+72)&~63;
  for(let p=0;p<padded;p+=64){
    for(let i=0;i<16;i++){
      let v=0;
      for(let j=p+i*4;j<p+i*4+4;j++)
        v=(v<<8)|(j<L?a[j]:j===L?128:j>=padded-4?((L*8)>>>((padded-1-j)*8))&255:0);
      w[i]=v;
    }
    let [a0,b,c,d,e,f,g,h]=S;
    for(let i=0;i<64;i++){
      if(i>=16){
        let x=w[i-15],y=w[i-2];
        w[i]=w[i-16]+(rot(x,7)^rot(x,18)^(x>>>3))+w[i-7]+(rot(y,17)^rot(y,19)^(y>>>10));
      }
      let t=(h+(rot(e,6)^rot(e,11)^rot(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0;
      let u=(rot(a0,2)^rot(a0,13)^rot(a0,22))+((a0&b)^(a0&c)^(b&c));
      h=g;g=f;f=e;e=(d+t)|0;d=c;c=b;b=a0;a0=(t+u)|0;
    }
    let z=[a0,b,c,d,e,f,g,h];for(let i=0;i<8;i++)S[i]=(S[i]+z[i])|0;
  }
  return S.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
}
function pack(a,id,ext){
  check(a.length>0 && a.length<=limit);
  let parts=[],hash=sha(a);
  for(let i=0;i<a.length;i+=chunk){
    let x=a.subarray(i,i+chunk),data=encode(x),digest=sha(x),back=decode(data);
    check(back.length===x.length && sha(back)===digest);
    parts.push(JSON.stringify({index:parts.length+1,bytes:x.length,sha256:digest,base64:data}));
  }
  return '{"id":'+id+',"type":"'+ext+'","bytes":'+a.length+',"sha256":"'+hash+'","count":'+parts.length+',"parts":[\n'+parts.join(",\n")+'\n]}';
}
async function main(){
  check(sha(new Uint8Array([97,98,99]))==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  let paths=await DocumentPicker.open(["public.data"]);
  if(!paths||!paths.length)return;
  const fm=FileManager.local(),files=[];
  let total=0;
  const warning="本版一次合计最多 10 MiB，请减少文件或选用较小样本";
  for(let path of paths){
    let m=/\.(mp4|zip)$/i.exec(path);
    check(m,"只接受 MP4 和 ZIP 文件");
    let kb=fm.fileSize(path);
    check(kb!==null && kb>=0 && kb*1000<=limit,warning);
    let a=decode(Data.fromFile(path).toBase64String());
    total+=a.length;check(total<=limit,warning);
    files.push(pack(a,files.length+1,m[1].toLowerCase()));
  }
  let output='{"format":"Pack64-v1","chunkBytes":1024,"fileCount":'+files.length+',"files":[\n'+files.join(",\n")+'\n]}\n';
  await DocumentPicker.exportString(output,"Pack64-"+Date.now()+".json");
}
try{await main()}catch(e){
  const alert=new Alert();
  alert.title="未完成导出";
  alert.message=/^(本版|只接受|校验失败)/.test(e.message)?e.message:"操作已取消或文件不可读，请确认文件已下载到本机。";
  alert.addAction("知道了");await alert.presentAlert();
}
Script.complete();
