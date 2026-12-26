"""New scope: bounded browser-profile retention while a separate chat returns a public ticket.
No historical media, no keys exported, no paid artifacts. Identity of the chat is operator asserted.
"""
import functools,hashlib,http.server,json,os,pathlib,shutil,ssl,subprocess,tempfile,threading,time
from playwright.sync_api import sync_playwright,expect
ROOT=pathlib.Path(__file__).resolve().parent
BR="verify/pack64-browser-cross-chat-20261226"
PREFIX="pack64-browser-probe"
TICKET=f"{PREFIX}/cross-chat-ticket.json"
REQUEST=f"{PREFIX}/cross-chat-request.json"
RECEIPT=f"{PREFIX}/cross-chat-receipt.json"
WINDOW=420
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(o):return (json.dumps(o,separators=(",",":"),ensure_ascii=True)+"\n").encode("ascii")
def git(*a):return subprocess.check_output(["git",*a],stderr=subprocess.PIPE)
def publish(path,obj,message):
    pathlib.Path(path).write_bytes(pack(obj))
    git("add","--",path)
    git("-c","user.name=github-actions[bot]","-c","user.email=41898282+github-actions[bot]@users.noreply.github.com","commit","-qm",message+" [skip ci]")
    git("push","origin","HEAD:refs/heads/"+BR)
    return git("rev-parse","HEAD").decode().strip()
def wait_status(page,s):expect(page.locator("#status")).to_contain_text(s,timeout=20000)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def main():
    with tempfile.TemporaryDirectory(prefix="pack64-cross-chat-") as d:
        tmp=pathlib.Path(d)
        cert=tmp/"tls.pem";tlskey=tmp/"tls.key"
        subprocess.run(["openssl","req","-x509","-newkey","rsa:2048","-nodes","-keyout",str(tlskey),"-out",str(cert),"-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1"],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
        ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.load_cert_chain(cert,tlskey);server.socket=ctx.wrap_socket(server.socket,server_side=True)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        url=f"https://localhost:{server.server_port}/browser-probe.html"
        chrome=shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
        opts={"headless":True,"ignore_https_errors":True}
        if chrome:opts["executable_path"]=chrome
        try:
            with sync_playwright() as p:
                def launch():
                    c=p.chromium.launch_persistent_context(str(tmp/"profile"),**opts)
                    page=c.pages[0] if c.pages else c.new_page()
                    page.goto(url,wait_until="domcontentloaded")
                    return c,page
                c,page=launch()
                try:
                    wait_status(page,"可创建合成测试")
                    page.click("#init");wait_status(page,"不可导出检查通过")
                    t=json.loads(page.locator("#out").input_value())
                finally:c.close()
                issue=int(time.time()); env={"version":"PACK64-BROWSER-CROSS-CHAT-1","scope":"new synthetic random challenge only","run_id":os.environ["GITHUB_RUN_ID"],"branch":BR,"source_commit":os.environ["GITHUB_SHA"],"session":t["id"],"issued_unix":issue,"expires_unix":issue+WINDOW,"request_path":REQUEST,"public_ticket":t,"key_retention":"browser process closed; nonextractable key in isolated temporary IndexedDB profile; expires with runner; no phone key access","chat_provenance":"requester must explicitly use a new chat; GitHub cannot independently attest chat identity"}
                pin=publish(TICKET,env,"Publish closed-browser cross-chat recovery ticket")
                expect_sha=sha(pack(env))
                print("PACK64_CROSS_CHAT_READY="+json.dumps({"ticket_commit":pin,"ticket_sha256":expect_sha,"expires_unix":env["expires_unix"],"run_id":env["run_id"]},separators=(",",":")),flush=True)
                end=time.monotonic()+WINDOW; req=None; req_commit=None
                while time.monotonic()<end:
                    time.sleep(4)
                    try:git("fetch","--quiet","origin","refs/heads/"+BR);raw=git("show","FETCH_HEAD:"+REQUEST)
                    except subprocess.CalledProcessError:continue
                    req=json.loads(raw);req_commit=git("rev-parse","FETCH_HEAD").decode().strip()
                    assert set(req)=={"version","session","ticket_commit","ticket_sha256","chat_origin"}
                    assert req=={"version":env["version"],"session":env["session"],"ticket_commit":pin,"ticket_sha256":expect_sha,"chat_origin":"OPERATOR_CONFIRMED_NEW_CHAT"}
                    git("merge","--ff-only","FETCH_HEAD")
                    break
                if req is None or int(time.time())>=env["expires_unix"]:
                    publish(RECEIPT,{"status":"EXPIRED","run_id":env["run_id"],"ticket_commit":pin,"key_retention":"temporary browser profile removed on exit","library_native_mp4":"NOT_RUN"},"Seal cross-chat expiry")
                    print("PACK64_CROSS_CHAT_EXPIRED",flush=True);return
                c2,page2=launch()
                try:
                    wait_status(page2,"找到合成测试记录")
                    page2.click("#recover");wait_status(page2,"重新打开后的认证解密通过")
                    receipt=json.loads(page2.locator("#out").input_value())
                    a=tmp/"ticket.json";b=tmp/"receipt.json"
                    a.write_text(json.dumps(t));b.write_text(json.dumps(receipt))
                    validation=json.loads(subprocess.check_output(["node","-e","const f=require('fs'),v=require(process.argv[1]);let r=v.verifyBrowser(JSON.parse(f.readFileSync(process.argv[2])),JSON.parse(f.readFileSync(process.argv[3])));console.log(JSON.stringify(r));if(r.status!=='CHALLENGE_KNOWLEDGE_MATCH')process.exit(1);",str(ROOT/"receipt-verifier.js"),str(a),str(b)],text=True))
                    page2.on("dialog",lambda dia:dia.accept());page2.click("#destroy");wait_status(page2,"浏览器测试记录已删除")
                finally:c2.close()
                result={"status":"PASS_BOUNDED_BROWSER_RESTORE","run_id":env["run_id"],"ticket_commit":pin,"ticket_sha256":expect_sha,"request_commit":req_commit,"request_chat_origin":"OPERATOR_ASSERTED_NEW_CHAT_NOT_PLATFORM_ATTESTED","browser_closed_before_ticket":True,"browser_restarted_after_request":True,"device_receipt":receipt,"independent_verifier":validation,"key_destroyed":True,"scope":"Linux Chromium; synthetic challenge only; not iOS or durable beyond runner","library_native_mp4":"NOT_RUN"}
                publish(RECEIPT,result,"Seal bounded external-chat browser recovery proof")
                print("PACK64_CROSS_CHAT_AUTHENTICATED",flush=True)
        finally:server.shutdown();server.server_close();thread.join(timeout=5)
main()
