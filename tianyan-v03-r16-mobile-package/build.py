import hashlib,json,os,shutil,subprocess,tempfile,threading,zipfile,time
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from PIL import Image,ImageDraw,ImageFont
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.chrome.options import Options

ROOT=Path.cwd()
SRC=ROOT/"tianyan-v03-r16-actual"
OUT=ROOT/"tianyan-v03-r16-mobile-package"
OUT.mkdir(exist_ok=True)
PKG=Path(tempfile.mkdtemp())/"mobile"
PKG.mkdir()
NPM=Path("/tmp/r16npm")
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,s): p.write_text(s,encoding="utf-8")
def js(p,obj): write(p,json.dumps(obj,ensure_ascii=False,sort_keys=True,indent=2)+"\n")
def allfiles(): return {p.relative_to(PKG).as_posix():{"bytes":p.stat().st_size,"sha256":sha(p)} for p in sorted(PKG.rglob("*")) if p.is_file()}
result={"run_id":os.environ.get("GITHUB_RUN_ID"),"head_sha":os.environ.get("GITHUB_SHA"),"physical_iphone":"UNTESTED","real_checkout_evidence":"UNTESTED","synthetic_only":True,"checks":{}}
def ck(k,v):
    result["checks"][k]=bool(v)
    if not v: raise AssertionError(k)
try:
    expected={"browser-ocr.html":"4888e426809478c873e4c8720aef10df113b79fefe242b31f5f262f34ee11d25","browser-ocr.js":"c77777107c0f3426878cd0155fdb37062cd67ac31f601bf79d156d7506a33a79"}
    ck("frozen_sources_sha256",all(sha(SRC/k)==v for k,v in expected.items()))
    html=(SRC/"browser-ocr.html").read_text()
    html=html.replace("form-action 'none';","manifest-src 'self'; form-action 'none';").replace("</head>",'<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"></head>').replace("<section><p>","<section><p id=\"offline-status\" aria-live=\"polite\">正在校验离线组件…</p><p>",1).replace("需本机静态服务和已部署的本地语言模型；","首次需要 HTTPS 静态服务下载并验证组件；离线状态须完成校验。").replace("</body>",'<script src="register.js"></script></body>')
    write(PKG/"index.html",html)
    shutil.copy2(SRC/"browser-ocr.js",PKG/"browser-ocr.js")
    vendor=PKG/"vendor"; (vendor/"core").mkdir(parents=True); (vendor/"lang").mkdir()
    mods=NPM/"node_modules"
    for name in ("tesseract.min.js","worker.min.js"): shutil.copy2(mods/"tesseract.js"/"dist"/name,vendor/name)
    for p in (mods/"tesseract.js-core").glob("*.wasm*"):
        if p.is_file(): shutil.copy2(p,vendor/"core"/p.name)
    for lang in ("chi_sim","eng"): shutil.copy2(Path("/usr/share/tesseract-ocr/5/tessdata")/(lang+".traineddata"),vendor/"lang"/(lang+".traineddata"))
    lic=PKG/"licenses";lic.mkdir()
    for name in ("tesseract.js","tesseract.js-core"):
        paths=list((mods/name).glob("LICENSE*"))+list((mods/name).glob("NOTICE*"))
        if not paths: raise RuntimeError("missing license "+name)
        for p in paths:
            if p.is_file(): shutil.copy2(p,lic/(name+"-"+p.name))
    for lang in ("chi-sim","eng"): shutil.copy2(Path("/usr/share/doc")/("tesseract-ocr-"+lang)/"copyright",lic/("traineddata-"+lang+"-copyright.txt"))
    shutil.copy2(NPM/"package-lock.json",PKG/"build-dependencies-lock.json")
    for n in (192,512):
        im=Image.new("RGB",(n,n),"#123842"); d=ImageDraw.Draw(im)
        d.ellipse((n*.18,n*.18,n*.82,n*.82),outline="#e0efe8",width=max(1,n//24));d.ellipse((n*.37,n*.37,n*.63,n*.63),fill="#70d0bf")
        im.save(PKG/("icon-%d.png"%n))
    js(PKG/"manifest.webmanifest",{"id":"./","name":"天眼·反诈 R16 离线研究","short_name":"天眼 R16","start_url":"./","scope":"./","display":"standalone","background_color":"#f3f7f8","theme_color":"#123842","icons":[{"src":"icon-%d.png"%n,"sizes":"%dx%d"%(n,n),"type":"image/png"} for n in (192,512)]})
    write(PKG/"register.js",'''(async()=>{const s=document.getElementById("offline-status"),run=document.getElementById("run");run.disabled=true;try{if(!isSecureContext||!navigator.serviceWorker)throw Error("unsupported");let reg=await navigator.serviceWorker.getRegistration();if(!reg)reg=await navigator.serviceWorker.register("./sw.js",{scope:"./"});await navigator.serviceWorker.ready;for(let i=0;i<100&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,200));const c=navigator.serviceWorker.controller;if(!c)throw Error("controller");const status=await new Promise((resolve,reject)=>{const ch=new MessageChannel();const timer=setTimeout(()=>reject(Error("timeout")),15000);ch.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)};c.postMessage("CACHE_STATUS",[ch.port2])});if(!status.ok||status.present!==status.expected)throw Error("incomplete");s.dataset.state="ready";s.dataset.assets=String(status.present);s.textContent="离线组件已核验（"+status.present+"项）。可本地识别；无付款安全结论。";run.disabled=false;}catch(e){s.dataset.state="failed";s.textContent="离线组件未就绪：未知拒判。请在安全来源重新初始化。";}})();''')
    write(PKG/"README.txt","R16 mobile offline candidate. Extract the ZIP; serve the folder on a trustworthy HTTPS origin or localhost. Do not open file://. First visit requires full asset download and verification. iPhone: Safari Share > Add to Home Screen only after verification. No remote OCR, no user image upload, no payment clearance. Use only lawful pre-redacted screenshots. Real physical iPhone and real checkout evidence are untested. Browser storage can be evicted; re-initialize if not ready.")
    inventory=allfiles()
    js(PKG/"assets-manifest.json",inventory)
    assets={p:m["sha256"] for p,m in allfiles().items()}
    version=hashlib.sha256(json.dumps(assets,sort_keys=True).encode()).hexdigest()[:16]
    sw='const ASSETS='+json.dumps(assets,sort_keys=True)+';\nconst CACHE="tianyan-r16-mobile-'+version+'-"+self.registration.scope;\n'+'''const abs=p=>new URL(p,self.registration.scope).href;
async function digest(buf){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buf)),x=>x.toString(16).padStart(2,"0")).join("");}
self.addEventListener("install",e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const [p,h] of Object.entries(ASSETS)){const url=abs(p),r=await fetch(url,{cache:"no-store",credentials:"same-origin"});if(!r.ok||await digest(await r.clone().arrayBuffer())!==h)throw Error("asset integrity "+p);await cache.put(url,r);}await self.skipWaiting();})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data!=="CACHE_STATUS"||!e.ports[0])return;e.waitUntil((async()=>{const c=await caches.open(CACHE);let present=0;for(const p of Object.keys(ASSETS)){if(await c.match(abs(p)))present++;}e.ports[0].postMessage({ok:present===Object.keys(ASSETS).length,present,expected:Object.keys(ASSETS).length});})());});
self.addEventListener("fetch",e=>{e.respondWith((async()=>{const u=new URL(e.request.url);const scope=self.registration.scope;if(e.request.method!=="GET"||!u.href.startsWith(scope))return new Response("blocked",{status:403});u.search="";u.hash="";let p=u.href.slice(scope.length);if(p==="")p="index.html";if(!Object.prototype.hasOwnProperty.call(ASSETS,p))return new Response("not packaged",{status:404});return (await (await caches.open(CACHE)).match(abs(p)))||new Response("offline asset missing",{status:503});})());});'''
    write(PKG/"sw.js",sw)
    full=allfiles(); js(OUT/"package-manifest.json",{"files":full,"source_sha256":expected,"tesseract_js":json.loads((mods/"tesseract.js"/"package.json").read_text())["version"],"tesseract_core":json.loads((mods/"tesseract.js-core"/"package.json").read_text())["version"],"language_packages":subprocess.check_output(["dpkg-query","-W","tesseract-ocr-chi-sim","tesseract-ocr-eng"],text=True)})
    zpath=OUT/"Tianyan-R16-mobile-offline.zip"
    with zipfile.ZipFile(zpath,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(full):
            zi=zipfile.ZipInfo(p,(2026,12,27,0,0,0));zi.compress_type=zipfile.ZIP_DEFLATED;zi.external_attr=0o644<<16;z.writestr(zi,(PKG/p).read_bytes())
    fresh=Path(tempfile.mkdtemp())
    with zipfile.ZipFile(zpath) as z: z.extractall(fresh)
    ck("zip_independent_unpack_all_sha256",all(sha(fresh/p)==m["sha256"] for p,m in full.items()) and len(list(p for p in fresh.rglob("*") if p.is_file()))==len(full))
    result.update({"package_bytes":zpath.stat().st_size,"package_sha256":sha(zpath),"package_file_count":len(full),"cached_asset_count":len(assets),"package_manifest_sha256":sha(OUT/"package-manifest.json")})
    ck("zip_second_sha256_tool",subprocess.check_output(["sha256sum",str(zpath)],text=True).split()[0]==result["package_sha256"])
    ck("zip_size_for_git",zpath.stat().st_size<50*1024*1024)
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(fresh),**kw)
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    opts=Options();opts.add_argument("--headless=new");opts.add_argument("--no-sandbox");opts.add_argument("--disable-dev-shm-usage");opts.add_argument("--window-size=390,844")
    opts.add_experimental_option("mobileEmulation",{"deviceMetrics":{"width":390,"height":844,"pixelRatio":2}})
    driver=webdriver.Chrome(options=opts)
    try:
        driver.get("http://127.0.0.1:%d/"%server.server_port)
        wait=WebDriverWait(driver,150)
        wait.until(lambda d:d.find_element(By.ID,"offline-status").get_attribute("data-state") in ("ready","failed"))
        ck("verified_service_worker_cache",driver.find_element(By.ID,"offline-status").get_attribute("data-state")=="ready" and int(driver.find_element(By.ID,"offline-status").get_attribute("data-assets"))==len(assets))
        result["browser"]=driver.capabilities.get("browserVersion")
        result["viewport"]=driver.execute_script("return {width:innerWidth,height:innerHeight}")
        driver.execute_cdp_cmd("Network.enable",{})
        driver.execute_cdp_cmd("Network.emulateNetworkConditions",{"offline":True,"latency":0,"downloadThroughput":0,"uploadThroughput":0})
        server.shutdown(); server.server_close()
        driver.refresh()
        wait.until(lambda d:d.find_element(By.ID,"offline-status").get_attribute("data-state") in ("ready","failed"))
        ck("offline_cold_reload_without_server",driver.find_element(By.ID,"offline-status").get_attribute("data-state")=="ready" and not driver.execute_script("return navigator.onLine"))
        img=Image.new("RGB",(1400,720),"white");d=ImageDraw.Draw(img)
        font=ImageFont.truetype("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",64)
        for i,s in enumerate(["商户名称:星河测试有限公司","合同主体:星河测试有限公司","支付渠道:微信支付","订单号:123456789012345"]):d.text((54,65+i*148),s,font=font,fill="black")
        fixture=fresh.parent/"synthetic.png";img.save(fixture)
        driver.find_element(By.ID,"file").send_keys(str(fixture))
        driver.find_element(By.ID,"run").click()
        wait.until(lambda d:("已完成" in d.find_element(By.ID,"status").text or "失败" in d.find_element(By.ID,"status").text))
        summary=driver.find_element(By.ID,"summary").text
        status=driver.find_element(By.ID,"status").text
        result["offline_ocr_summary"]=summary
        result["offline_ocr_status"]=status
        ck("offline_ocr_actual", "已完成" in status)
        ck("offline_field_detection","MERCHANT CANDIDATES: 1" in summary and "CONTRACT CANDIDATES: 1" in summary and "CHANNEL CANDIDATES: 1" in summary)
        ck("offline_redaction_no_raw_values","星河" not in summary and "123456789" not in summary and "NO PAYMENT CLEARANCE" in summary)
        ck("offline_input_digest",driver.find_element(By.ID,"digest").text=="SHA-256 "+sha(fixture))
        ck("offline_reset", driver.find_element(By.ID,"file").get_attribute("value")=="")
    finally:
        driver.quit()
    result["status"]="PASS"
except Exception as e:
    result["status"]="FAIL";result["error"]=repr(e)[:500]
    raise
finally:
    js(OUT/"package-result.json",result)
