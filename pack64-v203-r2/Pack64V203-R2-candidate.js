// Pack64V203-R2 candidate | offline | not device-tested
const source=String.raw`
// Pack64V2 | 2.0 preview | offline Scriptable and Node 22
async function engine(m) {
  const C=(typeof globalThis==='undefined'?window:globalThis).crypto,S=C&&C.subtle
  const fail=x=>{throw Error(x)}, ok=x=>x||fail("INVALID")
  if(!S)fail("NO_WEBCRYPTO")
  const utf=x=>new TextEncoder().encode(x)
  const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
  const enc=b=>{let s="";for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s)}
  const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("")
  const sha=async b=>hex(new Uint8Array(await S.digest("SHA-256",b)))
  const rand=n=>C.getRandomValues(new Uint8Array(n))
  const xor=(p,b)=>{for(let i=0;i<b.length;i++)p[i]^=b[i]}
  const rsa={name:"RSA-OAEP",hash:"SHA-256"}
  const aes=b=>S.importKey("raw",b,"AES-GCM",false,["encrypt","decrypt"])
  const crypt=async(k,h,i,b,open)=>{
    const iv=new Uint8Array(12);new DataView(iv.buffer).setUint32(8,i)
    const alg={name:"AES-GCM",iv,additionalData:utf(JSON.stringify([h,i])),tagLength:128}
    return new Uint8Array(await S[open?"decrypt":"encrypt"](alg,k,b))
  }
  if(m.op==="probe")return await sha(utf("abc"))
  if(m.op==="key"){
    let kp=await S.generateKey({...rsa,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,["encrypt","decrypt"])
    let pub=new Uint8Array(await S.exportKey("spki",kp.publicKey))
    return {pub:enc(pub),pin:await sha(pub),priv:enc(new Uint8Array(await S.exportKey("pkcs8",kp.privateKey)))}
  }
  if(m.op==="pack"){
    const b=bin(m.data),id=hex(rand(16)),size=m.size||65536,n=Math.ceil(b.length/size)
    ok(b.length>0&&b.length<=16777216&&[4096,65536].includes(size)&&["mp4","zip"].includes(m.type))
    let up=rand(32),down=rand(32),wrap=""
    if(m.pub){
      const spki=bin(m.pub)
      if(await sha(spki)!==m.pin)fail("PIN")
      const pk=await S.importKey("spki",spki,rsa,false,["encrypt"])
      ok(pk.algorithm.modulusLength===3072)
      wrap=enc(new Uint8Array(await S.encrypt({name:"RSA-OAEP"},pk,new Uint8Array([...up,...down]))))
    }
    const h=["PK2",id,n,size,b.length,wrap],key=await aes(up),rows=[],hashes=[]
    const add=async(i,a)=>{rows.push([i,enc(await crypt(key,h,i,a,false))])}
    for(let g=0;g<n;g+=4){
      let p=new Uint8Array(size)
      for(let j=g;j<Math.min(g+4,n);j++){
        let x=b.subarray(j*size,(j+1)*size);xor(p,x);hashes.push(await sha(x));await add(j+1,x)
      }
      await add(n+1+g/4,p)
    }
    const digest=await sha(b)
    let meta=enc(await crypt(key,h,0,utf(JSON.stringify([m.type,digest,hashes])),false))
    let count=b.length>4194304||m.split?5:1
    const packs=Array.from({length:count},(_,slot)=>({h,meta,slot,count,rows:rows.filter(([i])=>(count===1||slot===(i<=n?(i-1)%4:4)))}))
    return {packs,secret:{id,up:wrap?"":enc(up),down:enc(down),digest}}
  }
  if(m.op==="open"){
    const {h,meta,count}=m.packs[0], [v,id,n,size,len,wrap]=h
    ok(v==="PK2"&&/^[a-f0-9]{32}$/.test(id)&&[1,5].includes(count)&&Number.isInteger(len)&&len>0&&len<=16777216&&[4096,65536].includes(size)&&n===Math.ceil(len/size))
    let up,down
    if(wrap){
      let priv=await S.importKey("pkcs8",bin(m.priv),rsa,false,["decrypt"])
      let raw=new Uint8Array(await S.decrypt({name:"RSA-OAEP"},priv,bin(wrap)));ok(raw.length===64)
      up=raw.slice(0,32);down=raw.slice(32)
    }else{ok(m.secret.id===id&&m.secret.up);up=bin(m.secret.up);down=bin(m.secret.down)}
    let key=await aes(up),[type,digest,hashes]=JSON.parse(new TextDecoder().decode(await crypt(key,h,0,bin(meta),true)))
    ok(["zip","mp4"].includes(type)&&hashes.length===n)
    let rows=new Map(),slots=new Set(),fixed=[],bad=[]
    for(let p of m.packs){
      ok(JSON.stringify(p.h)===JSON.stringify(h)&&p.meta===meta&&p.count===count&&!slots.has(p.slot)&&Number.isInteger(p.slot)&&p.slot>=0&&p.slot<count)
      slots.add(p.slot)
      for(let [i,x] of p.rows){
        ok(Number.isInteger(i)&&i>=1&&i<=n+Math.ceil(n/4)&&!rows.has(i)&&(count===1||p.slot===(i<=n?(i-1)%4:4)))
        try{let a=await crypt(key,h,i,bin(x),true);ok(a.length===(i===n?len-size*(n-1):size));rows.set(i,a)}
        catch{rows.set(i,null);bad.push(i)}
      }
    }
    let output=new Uint8Array(len)
    for(let g=0;g<n;g+=4){
      let missing=[],pi=n+1+g/4,p=rows.get(pi)
      for(let i=g+1;i<=Math.min(n,g+4);i++){
        let a=rows.get(i);if(!a)missing.push(i);else if(p)xor(p,a)
      }
      if(missing.length>1||missing.length&&!p)fail("MISSING "+missing.join(","))
      if(missing.length){let i=missing[0];rows.set(i,p.slice(0,i===n?len-size*(n-1):size));fixed.push(i)}
      for(let i=g+1;i<=Math.min(n,g+4);i++){
        let a=rows.get(i);ok(await sha(a)===hashes[i-1]);output.set(a,(i-1)*size)
      }
    }
    ok(await sha(output)===digest)
    return {data:enc(output),type,fixed,bad,secret:{id,down:enc(down),digest}}
  }
  const {id,down,digest}=m.secret
  const k=await aes(bin(down)),header=["PK2-RETURN",id,digest]
  if(m.op==="reply"){
    // Fresh nonce per reply, independent of request counters.
    const iv=rand(12),b=bin(m.data)
    ok(["mp4","zip"].includes(m.type)&&b.length<=16777216)
    let plain=utf(JSON.stringify([m.type,await sha(b),m.data]))
    return {id,iv:enc(iv),body:enc(new Uint8Array(await S.encrypt({name:"AES-GCM",iv,additionalData:utf(JSON.stringify(header))},k,plain)))}
  }
  ok(m.op==="receive"&&m.reply.id===id)
  let raw=await S.decrypt({name:"AES-GCM",iv:bin(m.reply.iv),additionalData:utf(JSON.stringify(header))},k,bin(m.reply.body))
  let [type,hash,data]=JSON.parse(new TextDecoder().decode(raw))
  ok(["zip","mp4"].includes(type)&&await sha(bin(data))===hash)
  const receipt={format:"Pack64V203-auth-receipt",session_id:id,authenticated:true,algorithm:"AES-256-GCM",aad_sha256:await sha(utf(JSON.stringify(header))),ciphertext_with_tag_sha256:await sha(bin(m.reply.body)),envelope_sha256:await sha(utf(JSON.stringify([m.reply.id,m.reply.iv,m.reply.body]))),output_type:type,output_bytes:bin(data).length,output_sha256:hash,scope:"local-client-attestation"}
  return {type,data,receipt}
}
`
// SCRIPTABLE ENTRY
let phase="01 初始化"
async function phone(){
 let web,route="",report=[]
 const html="<!doctype html><html><head><meta charset='utf-8'><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'\"></head><body></body></html>"
 async function call(m){
   phase=({probe:"04 SHA-256",key:"05 RSA",pack:"06 加密分卷",open:"07 解密恢复",reply:"08 返回加密",receive:"09 返回解密"})[m.op]
   const js="void (function(){"+source+"\nengine("+JSON.stringify(m)+").then(function(x){completion(JSON.stringify({x:x}))},function(e){completion(JSON.stringify({error:e.message||'INVALID',kind:e.name}))})})()"
   const raw=await web.evaluateJavaScript(js,true)
   if(typeof raw!=="string")throw Error("BRIDGE")
   const result=JSON.parse(raw)
   if(result.error)throw Error(["NotSupportedError","OperationError","DataError","ReferenceError","TypeError"].includes(result.kind)?result.kind:result.error)
   return result.x
 }
 const fm=FileManager.local()
 const read=p=>{let k=fm.fileSize(p);if(!k||k>35000)throw Error("SIZE");return Data.fromFile(p)}
 const readReturn=p=>{let k=fm.fileSize(p);if(!k||k>40*1024*1024)throw Error("SIZE");return Data.fromFile(p)}
 const key=id=>{if(!/^[a-f0-9]{32}$/.test(id))throw Error("INVALID");return "Pack64V2."+id}
 const get=id=>{if(!Keychain.contains(key(id)))throw Error("NO_KEY");return JSON.parse(Keychain.get(key(id)))}
 const alert=async(title,message)=>{let a=new Alert();a.title=title;a.message=message;a.addAction("好");await a.presentAlert()}
 const pick=()=>{phase="12 文件选择";return DocumentPicker.open(["public.data"])}
 const expected="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
 const tag=Date.now().toString(36)
 for(const method of ["F","H","P","A"]){
   let tmp="",step="LOAD"
   try{
     web=new WebView()
     if(method==="F"||method==="P"){
       tmp=fm.joinPath(fm.temporaryDirectory(),"pk202-"+tag+method+".html")
       fm.writeString(tmp,html)
       await web.loadFile(method==="F"?"file://"+encodeURI(tmp):tmp)
     }else if(method==="H"){
       await web.loadHTML(html,"https://pk-"+tag+".invalid/")
     }else await web.loadHTML(html)
     step="BRIDGE"
     if(await web.evaluateJavaScript("void completion('PK202')",true)!=="PK202")throw Error(step)
     step="CAP"
     const cap=await web.evaluateJavaScript("void completion(!window.isSecureContext?'CTX':!window.crypto||!window.crypto.subtle?'API':typeof window.crypto.getRandomValues!=='function'?'RNG':'OK')",true)
     if(cap!=="OK"){report.push(method+"-"+(["CTX","API","RNG"].includes(cap)?cap:"CAP"));continue}
     step="SHA"
     if(await call({op:"probe"})!==expected){report.push(method+"-HASH");continue}
     route=method;break
   }catch(err){report.push(method+"-"+step)}
   finally{if(tmp){try{if(fm.fileExists(tmp))fm.remove(tmp)}catch(_){}}}
 }
 if(!route){phase="04 "+report.join(" / ");throw Error("NO_WEBCRYPTO")}
 phase="10 菜单和钥匙串"
 const marker="Pack64V202.selftest.ok"
 let mode=4
 if(Keychain.contains(marker)){
 let a=new Alert();a.title="Pack64 V2.0.2 · 本地处理"
 for(let name of ["本机加密","本机还原","发往已验证的接收端","解密返回结果","一键自检（不选文件）"])a.addAction(name)
 a.addCancelAction("取消")
 mode=await a.presentSheet();if(mode<0)return
 }
 if(mode===4){
   const pair=await call({op:"key"})
   const data="QUJD".repeat(8192)
   const {packs,secret}=await call({op:"pack",type:"mp4",size:4096,split:true,data,pub:pair.pub,pin:pair.pin})
   const result=await call({op:"open",packs:packs.filter(p=>p.slot!==1),priv:pair.priv})
   const reply=await call({op:"reply",type:result.type,secret:result.secret,data:result.data})
   const back=await call({op:"receive",reply,secret})
   if(back.data!==data||result.fixed.join(",")!=="2,6")throw Error("INVALID")
   phase="11 钥匙串读写"
   const testKey=key(secret.id)
   Keychain.set(testKey,secret.digest)
   try{if(Keychain.get(testKey)!==secret.digest)throw Error("NO_KEY")}finally{Keychain.remove(testKey)}
   Keychain.set(marker,"1")
   await alert("自检通过","已通过 "+route+" 路径。本机合成数据往返一致，已恢复第 2、6 卷，钥匙串可读写。未联网。")
   return
 }
 if(mode===0||mode===2){
   let pub="",pin=""
   if(mode===2){
     await alert("选择接收端公钥 JSON","只使用独立核实过指纹的公钥。测试运行器已退出时请勿发送。")
     let [file]=await pick();pub=JSON.parse(fm.readString(file)).pub
     let q=new Alert();q.title="粘贴独立渠道取得的公钥 SHA-256";q.addTextField("64 位十六进制");q.addAction("验证");q.addCancelAction("取消")
     if(await q.presentAlert()<0)return
     pin=q.textFieldValue(0).trim().toLowerCase()
   }
   let paths=await pick()
   for(let p of paths){
     let type=p.split(".").pop().toLowerCase()
     if(!["zip","mp4"].includes(type)||fm.fileSize(p)>16778)throw Error("SIZE")
     let {packs,secret}=await call({op:"pack",pub,pin,type,data:read(p).toBase64String()})
     phase="13 保存会话密钥"
     Keychain.set(key(secret.id),JSON.stringify(secret))
     if(get(secret.id).digest!==secret.digest)throw Error("NO_KEY")
     for(let pack of packs){
       const text=JSON.stringify(pack).replace(/\],\[/g,"],\n[")
       phase="14 导出分包"
       await DocumentPicker.exportString(text,"PK2-"+secret.id+"-"+(pack.slot+1)+"of"+pack.count+".json")
     }
   }
 }else{
   let paths=await pick()
   if(!paths.length||paths.length>5||(mode===3&&paths.length!==1))throw Error("INVALID")
   let packs=paths.map(p=>JSON.parse((mode===3?readReturn(p):read(p)).toRawString("utf-8")))
   let id=mode===1?packs[0].h[1]:packs[0].id,secret=get(id)
   let result=mode===1?await call({op:"open",packs,secret}):await call({op:"receive",reply:packs[0],secret})
   if(result.fixed?.length)await alert("已恢复并校验分卷",result.fixed.join(", "))
   phase="15 导出还原文件"
   const saved=await DocumentPicker.exportData(Data.fromBase64String(result.data),"PK2-"+id+"."+result.type)
   if(mode===3&&saved?.length){
      if(!result.receipt)throw Error("INVALID")
      phase="16 导出认证回执（不含密钥）"
      const proofSaved=await DocumentPicker.exportString(JSON.stringify(result.receipt,null,2),"PK2-"+id+"-auth-receipt.json")
      if(proofSaved?.length)Keychain.remove(key(id))
      else await alert("认证回执未确认保存","本机会话密钥已保留，请勿分享钥匙串。")
    }
 }
}
try{await phone()}catch(e){
 const a=new Alert();a.title="V2.0.2 · "+phase
 const msg=String(e?.message||"")
 a.message=/^MISSING [0-9,]+$/.test(msg)? "请补发数据卷 "+msg.slice(8):
 ({NO_WEBCRYPTO:"未通过安全检查，未打开素材。CTX 表示页面环境不受信任，API 表示缺少加密接口，HASH 表示摘要不符。",SIZE:"请选已下载的 MP4 或 ZIP，每份最多 16 MiB。",PIN:"公钥指纹不一致，已停止。",NO_KEY:"当前钥匙串没有对应密钥，或返回结果已保存。"})[msg]||"请保留源文件。诊断码 "+(["INVALID","BRIDGE","NotSupportedError","OperationError","DataError","ReferenceError","TypeError"].includes(msg)?msg:(["SyntaxError","TypeError","ReferenceError","RangeError"].includes(e?.name)?e.name:"HOST"))
 a.addAction("好");await a.presentAlert()
}
Script.complete()
