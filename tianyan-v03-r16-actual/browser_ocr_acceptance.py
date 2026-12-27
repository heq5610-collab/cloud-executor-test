#!/usr/bin/env python3
"""New test only: browser WASM OCR directly from local synthetic image; no external OCR text injection."""
import hashlib,json,os,shutil,subprocess,tempfile,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from PIL import Image,ImageDraw,ImageFont
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
ROOT=Path(__file__).resolve().parent
R={"run_id":os.getenv("GITHUB_RUN_ID"),"head_sha":os.getenv("GITHUB_SHA"),"status":"ACTUAL_PARTIAL","checks":{},"scope":"synthetic-only local browser WASM direct image; Linux Chrome mobile viewport, not iPhone","real_iOS_tests":0,"real_user_transactions":0,"paid_api_calls":0}
def check(s,v):R["checks"][s]=bool(v)
def sha(b):return hashlib.sha256(b).hexdigest()
driver=None;server=None
try:
 with tempfile.TemporaryDirectory() as tmp:
    p=Path(tmp)/"synthetic.png"
    im=Image.new("RGB",(1200,640),"white");d=ImageDraw.Draw(im)
    fpath=subprocess.check_output(["fc-match","-f","%{file}","Noto Sans CJK SC"],text=True).strip();font=ImageFont.truetype(fpath,50)
    for i,t in enumerate(["商户名称：示例科技有限公司","合同主体：示例服务有限公司","支付渠道：微信支付","手机号：13800138000","订单号：123456789012345"]):d.text((60,35+i*105),t,font=font,fill="black")
    im.save(p);digest=sha(p.read_bytes())
    req=[]
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            req.append(self.path.split("?")[0]);super().do_GET()
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
    port=server.server_port;url="http://127.0.0.1:%d/browser-ocr.html"%port
    opt=Options();opt.add_argument("--headless=new");opt.add_argument("--no-sandbox");opt.add_argument("--disable-dev-shm-usage");opt.add_argument("--disable-background-networking");opt.add_argument("--disable-sync");opt.add_argument("--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1")
    opt.set_capability("goog:loggingPrefs",{"performance":"ALL","browser":"ALL"})
    opt.add_experimental_option("mobileEmulation",{"deviceMetrics":{"width":390,"height":844,"pixelRatio":2.0,"mobile":True,"touch":True}})
    binary=shutil.which("google-chrome") or shutil.which("chromium");opt.binary_location=binary
    drv=shutil.which("chromedriver") or str(Path(os.getenv("CHROMEWEBDRIVER",""))/"chromedriver")
    if not Path(drv).is_file():raise RuntimeError("installed driver unavailable")
    driver=webdriver.Chrome(service=Service(drv),options=opt);driver.get(url);wait=WebDriverWait(driver,100)
    elem=lambda s:driver.find_element(By.ID,s)
    elem("file").send_keys(str(p));elem("run").click()
    wait.until(lambda x:"本地OCR已完成" in elem("status").text or "识别不可用" in elem("status").text)
    status=elem("status").text;summary=elem("summary").text
    check("direct_browser_WASM_image_OCR_executed","本地OCR已完成" in status)
    check("full_SHA256_browser_vs_Python_exact",elem("digest").text.strip()=="SHA-256 "+digest)
    check("direct_OCR_candidate_present",bool(__import__("re").search(r"(MERCHANT|CONTRACT) CANDIDATES: [1-9]",summary)))
    check("safe_reconstruction_summary_no_original_private_values",all(x not in summary for x in ["13800138000","123456789012345","示例科技","示例服务"]))
    check("local_worker_and_language_requests",any("worker.min.js" in v for v in req) and any("chi_sim.traineddata" in v for v in req))
    check("local_WASM_resource_requested",any("wasm" in v for v in req))
    png=driver.execute_script("return document.getElementById('safe').toDataURL('image/png')")
    R["safe_reconstruction_canvas_digest"]=sha(png.encode())
    R["full_fixture_sha256"]=digest
    R["browser"]={"engine":driver.capabilities.get("browserName"),"version":driver.capabilities.get("browserVersion"),"viewport":driver.execute_script("return {width:innerWidth,height:innerHeight}"),"actual_iOS":False,"network_local_paths_count":len(req)}
    events=[]
    for v in driver.get_log("performance"):
        m=json.loads(v["message"])["message"]
        if m.get("method")=="Network.requestWillBeSent":events.append(m.get("params",{}).get("request",{}).get("url",""))
    external=[u for u in events if u.startswith(("http://","https://")) and not u.startswith("http://127.0.0.1:%d/"%port)]
    check("no_external_http_request_observed_in_main_browser_log",not external)
    R["request_counts"]={"main_browser_http_external":len(external),"local_server_gets":len(req)}
    R["status"]="SYNTHETIC_BROWSER_WASM_PASS" if all(R["checks"].values()) else "ACTUAL_PARTIAL"
except Exception as e:R["error"]=type(e).__name__+": "+str(e)[:500]
finally:
 if driver:driver.quit()
 if server:server.shutdown()
 R["limits"]=["headless Chromium mobile viewport only; no actual iOS","synthetic screenshot only; no real claim of OCR accuracy or privacy completeness","canvas reconstructed from count/status only, no original source pixels; not a complete image-level forensic redaction","main browser network log and loopback server requests; worker internal log coverage limited","local vendor assets built in runner; mobile installation not performed"]
 (ROOT/"browser-ocr-result.json").write_text(json.dumps(R,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
 print(json.dumps(R,ensure_ascii=False))
