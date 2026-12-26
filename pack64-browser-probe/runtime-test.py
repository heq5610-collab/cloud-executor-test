"""Isolated browser persistence test. No private input, no key export, no artifact upload."""
import functools,http.server,json,os,pathlib,shutil,ssl,subprocess,tempfile,threading,time
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent
def wait_status(page, text):
    page.wait_for_function("(s)=>document.getElementById('status').textContent.includes(s)",arg=text,timeout=20000)
def public_json(page):
    return json.loads(page.locator("#out").input_value())
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
with tempfile.TemporaryDirectory(prefix="pack64-browser-test-") as d:
    tmp=pathlib.Path(d)
    cert=tmp/"test.pem"; key=tmp/"tls-test.key"
    subprocess.run(["openssl","req","-x509","-newkey","rsa:2048","-nodes","-keyout",str(key),"-out",str(cert),"-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1"],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    handler=functools.partial(Quiet,directory=str(ROOT))
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),handler)
    context=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);context.load_cert_chain(cert,key)
    server.socket=context.wrap_socket(server.socket,server_side=True)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    url=f"https://localhost:{server.server_port}/browser-probe.html"
    checks={}
    try:
        with sync_playwright() as p:
            options={"headless":True,"ignore_https_errors":True}
            chrome=shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
            if chrome: options["executable_path"]=chrome
            def launch(profile):
                c=p.chromium.launch_persistent_context(str(tmp/profile),**options)
                page=c.pages[0] if c.pages else c.new_page()
                page.goto(url,wait_until="domcontentloaded")
                return c,page
            c,page=launch("profile-a")
            try:
                wait_status(page,"可创建合成测试")
                page.click("#init");wait_status(page,"本次创建及本页回读成功")
                ticket=public_json(page);checks["first_browser_create"]=True
                checks["key_nonextractable_export_rejected"]=page.evaluate("""async()=>{
                    const db=await new Promise((res,rej)=>{const r=indexedDB.open('Pack64-BrowserProbe-1',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
                    const obj=await new Promise((res,rej)=>{const r=db.transaction('probe').objectStore('probe').get('one-test');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
                    db.close();if(obj.key.extractable!==false||obj.key.algorithm.length!==256)return false;
                    try{await crypto.subtle.exportKey('raw',obj.key);return false}catch(_){return true}
                }""")
                page.click("#recover");wait_status(page,"必须关闭本页")
                checks["same_page_rejected"]=True
                browser_info=page.evaluate("navigator.userAgent")
            finally: c.close()
            checks["initial_browser_context_closed"]=True
            c2,page2=launch("profile-a")
            try:
                wait_status(page2,"找到合成测试记录")
                page2.click("#recover");wait_status(page2,"重新打开后的认证解密通过")
                receipt=public_json(page2)
                assert receipt["recovery_nonce"]!=ticket["init_nonce"]
                checks["new_browser_process_authenticated"]=True
                checks["modified_tag_rejected"]=receipt["tampered_tag_rejected"] is True
                # Independently validate only public materials with the prior verifier.
                a=tmp/"ticket.json";b=tmp/"receipt.json"
                a.write_text(json.dumps(ticket));b.write_text(json.dumps(receipt))
                out=subprocess.check_output(["node","-e","const fs=require('fs'),v=require(process.argv[1]);let r=v.verifyBrowser(JSON.parse(fs.readFileSync(process.argv[2])),JSON.parse(fs.readFileSync(process.argv[3])));console.log(JSON.stringify(r));if(r.status!=='CHALLENGE_KNOWLEDGE_MATCH')process.exit(1);",str(ROOT/"receipt-verifier.js"),str(a),str(b)],text=True)
                checks["independent_public_proof_verified"]=json.loads(out)["status"]=="CHALLENGE_KNOWLEDGE_MATCH"
                # Separate browser profile must not inherit the first profile's key.
                c3,page3=launch("profile-b")
                try:
                    wait_status(page3,"可创建合成测试");page3.click("#recover");wait_status(page3,"找不到已保留密钥")
                    checks["separate_profile_rejected"]=True
                finally: c3.close()
                page2.on("dialog",lambda dialog: dialog.accept());page2.click("#destroy");wait_status(page2,"浏览器测试记录已删除")
                checks["explicit_destroy_verified"]=True
                page2.reload(wait_until="domcontentloaded");wait_status(page2,"可创建合成测试")
                checks["destroy_survives_reload"]=True
            finally:c2.close()
        if not all(checks.values()) or len(checks)!=10:raise AssertionError(checks)
        print("PACK64_BROWSER_RUNTIME_RECEIPT="+json.dumps({"status":"PASS","scope":"real Linux Chromium persistent profile test; not Safari/iPhone or cross-chat","browser":browser_info,"checks":checks,"ticket":ticket,"receipt":receipt,"tls_scope":"localhost self-signed certificate trusted for isolated test only","no_private_inputs":True,"no_key_export":True},separators=(",",":")),flush=True)
    finally:
        server.shutdown();server.server_close();thread.join(timeout=5)
