// Pack64 V2.0.3-R3: read-only iOS Scriptable audit, candidate not phone-tested.
// Select the MP4 downloaded from ChatGPT Library and the historical reply JSON.
// No network, no Keychain writes/deletion, no source export and no key in receipt.
const engine="async function audit(m) {\n const C=globalThis.crypto,S=C&&C.subtle;if(!S)throw Error(\"NO_WEBCRYPTO\");\n const utf=x=>new TextEncoder().encode(x), bin=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)), sha=async b=>Array.from(new Uint8Array(await S.digest(\"SHA-256\",b)),x=>x.toString(16).padStart(2,\"0\")).join(\"\");\n if(m.op===\"probe\")return await sha(utf(\"abc\"));\n const v=bin(m.video), raw=bin(m.reply), reply=JSON.parse(new TextDecoder().decode(raw));\n if(typeof reply.id!==\"string\"||typeof reply.iv!==\"string\"||typeof reply.body!==\"string\")throw Error(\"BAD_ENVELOPE\");\n const c=bin(reply.body), iv=bin(reply.iv);\n const r={format:\"Pack64V203-R3-readonly-audit\",session_id:reply.id,video_bytes:v.length,video_sha256:await sha(v),reply_file_sha256:await sha(raw),ciphertext_with_tag_sha256:await sha(c),envelope_sha256:await sha(utf(JSON.stringify([reply.id,reply.iv,reply.body]))),key_status:m.secret?\"PRESENT\":\"ABSENT\",auth_status:\"NOT_RUN\",output_sha256:null,output_bytes:null,output_type:null,output_matches_video:null,scope:\"local-client-attestation; not a zero-knowledge proof\"};\n const exp={id:\"4bae2a8ea483fa6f995e9b8a534f5e2d\",bytes:22685,video:\"d26f69af44b33b3922e3cbe04f2e307573a635f235c4a153c465bfb0a48ea84d\",cipher:\"743339031772f90a3b224d2ffa93db599b38ae27d1abe0dd76d2734f38feacba\",envelope:\"b62563034d8453cb78bed43373596508b11a7ffc1bfd085e2249becc180c38ce\"};\n r.video_matches_expected=r.video_bytes===exp.bytes&&r.video_sha256===exp.video;\n r.reply_matches_expected=reply.id===exp.id&&r.ciphertext_with_tag_sha256===exp.cipher&&r.envelope_sha256===exp.envelope;\n if(!r.reply_matches_expected){r.auth_status=\"WRONG_REPLY\";return r}\n if(!m.secret){r.auth_status=\"KEY_ABSENT\";return r}\n if(m.secret.id!==reply.id||typeof m.secret.down!==\"string\"||typeof m.secret.digest!==\"string\"){r.auth_status=\"KEY_RECORD_INVALID\";return r}\n try {\n   const k=await S.importKey(\"raw\",bin(m.secret.down),\"AES-GCM\",false,[\"decrypt\"]);\n   const aad=utf(JSON.stringify([\"PK2-RETURN\",reply.id,m.secret.digest]));\n   const p=await S.decrypt({name:\"AES-GCM\",iv,additionalData:aad,tagLength:128},k,c);\n   const [type,hash,data]=JSON.parse(new TextDecoder().decode(p));\n   const b=bin(data), actual=await sha(b);\n   r.output_type=type;r.output_bytes=b.length;r.output_sha256=actual;r.aad_sha256=await sha(aad);\n   r.auth_status=([\"zip\",\"mp4\"].includes(type)&&actual===hash)?\"AUTHENTICATED_HASH_VERIFIED\":\"AUTHENTICATED_BUT_MANIFEST_BAD\";\n   r.output_matches_video=r.auth_status===\"AUTHENTICATED_HASH_VERIFIED\"&&type===\"mp4\"&&b.length===v.length&&actual===r.video_sha256;\n }catch(e){r.auth_status=\"AUTH_OR_DECODE_FAILED\"}\n return r;\n}";
async function main(){
 const fm=FileManager.local();
 const msg=async(title,message)=>{let a=new Alert();a.title=title;a.message=message;a.addAction("好");await a.presentAlert()};
 const html="<!doctype html><html><head><meta charset='utf-8'><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'\"></head><body></body></html>";
 let web=null;
 async function call(m){
   let raw=await web.evaluateJavaScript("void (function(){"+engine+"\naudit("+JSON.stringify(m)+").then(x=>completion(JSON.stringify({x})),()=>completion(JSON.stringify({error:'AUDIT_FAILED'})))})()",true);
   let q=JSON.parse(raw);if(q.error)throw Error(q.error);return q.x;
 }
 const tag=Date.now().toString(36);
 for(const method of ["F","H","P","A"]){
   let tmp="";
   try{
     web=new WebView();
     if(method==="F"||method==="P"){tmp=fm.joinPath(fm.temporaryDirectory(),"pk203r3-"+tag+method+".html");fm.writeString(tmp,html);await web.loadFile(method==="F"?"file://"+encodeURI(tmp):tmp)}
     else if(method==="H")await web.loadHTML(html,"https://pk-"+tag+".invalid/");
     else await web.loadHTML(html);
     if(await call({op:"probe"})==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")break;
     web=null;
   }catch(_){web=null}
   finally{if(tmp){try{if(fm.fileExists(tmp))fm.remove(tmp)}catch(_){}}}
 }
 if(!web)throw Error("NO_WEBCRYPTO");
 await msg("Pack64 R3 只读审计","请一次选中从 ChatGPT 文件库下载的 PK2 还原视频，以及历史 reply.json。不会上传或删除会话密钥。");
 const paths=await DocumentPicker.open(["public.data"]);
 if(!paths||paths.length!==2)throw Error("SELECT_TWO_FILES");
 const vp=paths.find(p=>/\.mp4$/i.test(p)),rp=paths.find(p=>/\.json$/i.test(p));
 if(!vp||!rp)throw Error("SELECT_MP4_AND_JSON");
 const read=p=>{const n=fm.fileSize(p);if(!n||n>40*1024*1024)throw Error("SIZE");return Data.fromFile(p)};
 const video=read(vp),reply=read(rp),j=JSON.parse(reply.toRawString("utf-8"));
 if(!/^[a-f0-9]{32}$/.test(j.id))throw Error("BAD_SESSION_ID");
 const k="Pack64V2."+j.id;
 let secret=null,keyRecordError=false;
 if(Keychain.contains(k)){try{secret=JSON.parse(Keychain.get(k))}catch(_){keyRecordError=true}}
 const receipt=await call({op:"audit",video:video.toBase64String(),reply:reply.toBase64String(),secret});
 secret=null;
 if(keyRecordError){receipt.key_status="PRESENT_INVALID_RECORD";receipt.auth_status="KEY_RECORD_INVALID"}
 receipt.input_source_declared="user-selected downloaded Library restored MP4; not independently attested";
 receipt.browser_probe="SHA256_ABC_PASS";receipt.audit_timestamp=new Date().toISOString();
 await DocumentPicker.exportString(JSON.stringify(receipt,null,2),"Pack64-R3-"+j.id+"-audit.json");
 await msg("审计回执已请求导出","视频 SHA-256："+(receipt.video_matches_expected?"一致":"不一致")+"\n认证解密："+receipt.auth_status+"\n请只上传审计 JSON，不上传密钥。");
}
try{await main()}catch(e){const a=new Alert();a.title="Pack64 R3 审计未完成";a.message="请检查所选文件与本地 WebCrypto 环境；不会修改钥匙串。";a.addAction("好");await a.presentAlert()}
