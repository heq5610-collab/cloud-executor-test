import os,json,hashlib,pathlib,subprocess,tempfile,zipfile,threading,shutil,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from PIL import Image,ImageDraw,ImageFont
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.support.ui import WebDriverWait
R=pathlib.Path.cwd();O=R/"tianyan-v03-r17";P=R/"tianyan-v03-r16-mobile-package/Tianyan-R16-mobile-offline.zip"
result={"run_id":os.environ.get("GITHUB_RUN_ID"),"head_sha":os.environ.get("GITHUB_SHA"),"source_run":"52040969283","candidate_commit":"c854e215de379c0e9046b885af5d1e1e1931f9f1","holdout_commit":"147fb3c9f01602234a4ca6aa450aacb42cb2d793","synthetic_only":True,"text_cases_reexecuted":0,"lifecycle_cases_reexecuted":0,"published":False,"physical_iphone_r17":"UNTESTED","real_evidence":"UNTESTED","image_only":True}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def blob(p):return subprocess.check_output(["git","hash-object",str(p)],text=True).strip()
def save(): (O/"r17-image-recovery.json").write_text(json.dumps(result,ensure_ascii=False,sort_keys=True,indent=2)+"\n",encoding="utf-8")
driver=None;server=None
try:
    if blob(O/"parser.js")!="ecdb4e16879ed9005f3a12699f234853d8a4cf67" or blob(O/"browser-r17.js")!="f3a3ccf35d7487b915fe223e3da87f672da0ba27":raise RuntimeError("candidate changed")
    hold=pathlib.Path("/tmp/r17-holdout.json")
    if blob(hold)!="5bf52fefce1c24c03eb14844fcb4c10ee4c4de58" or sha(P)!="2d863fb31fd721140b25202ec875e1b4c4802391e84a1800f276d9b26b5a98d2":raise RuntimeError("holdout/vendor changed")
    d=json.loads(hold.read_text());assert len(d["image_cases"])==16
    tmp=pathlib.Path(tempfile.mkdtemp());site=tmp/"site";site.mkdir()
    with zipfile.ZipFile(P) as z:
        for p in z.namelist():
            if p.startswith("/") or ".." in pathlib.PurePosixPath(p).parts:raise RuntimeError("unsafe zip")
        z.extractall(site)
    (site/"r17-harness.html").write_text("""<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval';worker-src 'self' blob:;connect-src 'self';img-src 'self' blob: data:;style-src 'unsafe-inline'"><script src="vendor/tesseract.min.js"></script><p>R17 synthetic image-only recovery</p>""",encoding="utf-8")
    fixtures=site/"fixtures";fixtures.mkdir();fontpath="/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc";cases=[];engines={}
    for c in d["image_cases"]:
        item={"id":c["id"],"category":c["category"],"expected":c["expected"],"render_ok":False,"ocr_ok":False,"clipped":False,"text":""}
        try:
            l=c["layout"];w,h=int(l["width"]),int(l["height"]);size=int(l["font_size"]);spacing=int(l.get("spacing",8));rot=float(l.get("rotation",0));contrast=float(l.get("contrast",1))
            assert 200<=w<=2000 and 200<=h<=2000 and 12<=size<=80 and -10<=rot<=10 and 0.4<=contrast<=1
            im=Image.new("RGB",(w,h),"white");draw=ImageDraw.Draw(im);font=ImageFont.truetype(fontpath,size);y=18;ink=int(255*(1-contrast))
            for line in c["lines"]:
                bb=draw.textbbox((20,y),line,font=font)
                if bb[2]>w-4 or bb[3]>h-4:item["clipped"]=True
                draw.text((20,y),line,font=font,fill=(ink,ink,ink));y+=size+spacing
            if rot:im=im.rotate(rot,resample=Image.Resampling.BICUBIC,expand=True,fillcolor="white")
            im.save(fixtures/(c["id"]+".png"));item["render_ok"]=True
        except Exception:pass
        cases.append(item)
    class H(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(site),**kw)
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        # Use proven R16 Chrome option set and explicit installed driver; do not use a different remote OCR engine.
        os.environ["NO_PROXY"]="localhost,127.0.0.1";os.environ["no_proxy"]="localhost,127.0.0.1"
        opts=Options();opts.add_argument("--headless=new");opts.add_argument("--no-sandbox");opts.add_argument("--disable-dev-shm-usage");opts.add_argument("--window-size=390,844");opts.add_experimental_option("mobileEmulation",{"deviceMetrics":{"width":390,"height":844,"pixelRatio":2}})
        chrome=shutil.which("google-chrome") or shutil.which("google-chrome-stable") or shutil.which("chromium")
        chromedriver=shutil.which("chromedriver")
        result["browser_preflight"]={"chrome_found":bool(chrome),"chromedriver_found":bool(chromedriver)}
        if chrome:opts.binary_location=chrome
        driver=webdriver.Chrome(service=Service(executable_path=chromedriver),options=opts) if chromedriver else webdriver.Chrome(options=opts)
        driver.set_script_timeout(90);driver.get("http://127.0.0.1:%d/r17-harness.html"%server.server_port)
        WebDriverWait(driver,30).until(lambda x:x.execute_script("return !!window.Tesseract"))
        init=driver.execute_async_script("""const done=arguments[arguments.length-1];Tesseract.createWorker('chi_sim+eng',1,{workerPath:new URL('vendor/worker.min.js',location.href).href,corePath:new URL('vendor/core/',location.href).href,langPath:new URL('vendor/lang/',location.href).href,gzip:false,cacheMethod:'none',workerBlobURL:false}).then(w=>{window.r17TestWorker=w;done({ok:true})}).catch(()=>done({ok:false}));""")
        result["browser"]={"version":driver.capabilities.get("browserVersion"),"local_wasm_worker_init":bool(init.get("ok")),"not_ios":True}
        if init.get("ok"):
            for item in cases:
                if not item["render_ok"]:continue
                try:
                    a=driver.execute_async_script("""const id=arguments[0],done=arguments[arguments.length-1];window.r17TestWorker.recognize(new URL('fixtures/'+id+'.png',location.href).href).then(r=>done({ok:true,text:String(r.data.text||'')})).catch(()=>done({ok:false}));""",item["id"])
                    if a.get("ok") and isinstance(a.get("text"),str) and a["text"].strip() and len(a["text"])<=16000:
                        item["text"]=a["text"];item["ocr_ok"]=True;engines[item["id"]]="BROWSER_WASM"
                except Exception:pass
            try:driver.execute_async_script("const done=arguments[arguments.length-1];window.r17TestWorker.terminate().then(()=>done(true)).catch(()=>done(false))")
            except Exception:pass
    except Exception as ex:result["browser_setup_error"]={"type":type(ex).__name__,"message":str(ex).splitlines()[0][:300]}
    finally:
        if driver:driver.quit();driver=None
        if server:server.shutdown();server.server_close();server=None
    # Only unresolved image cases, never re-run a successful OCR. Local CLI is a distinct engine.
    missing=[x for x in cases if x["render_ok"] and not x["ocr_ok"]]
    if missing:
        result["fallback_engine"]=subprocess.check_output(["tesseract","--version"],text=True).splitlines()[0]
        for item in missing:
            try:
                p=subprocess.run(["tesseract",str(fixtures/(item["id"]+".png")),"stdout","--tessdata-dir",str(site/"vendor/lang"),"-l","chi_sim+eng","--psm","6"],capture_output=True,text=True,timeout=30)
                if p.returncode==0 and p.stdout.strip() and len(p.stdout)<=16000:item["text"]=p.stdout;item["ocr_ok"]=True;engines[item["id"]]="LOCAL_CPU_TESSERACT"
            except Exception:pass
    ev=subprocess.run(["node",str(O/"evaluate.js")],input=json.dumps({"text_cases":[],"image_cases":cases},ensure_ascii=False),capture_output=True,text=True)
    if ev.returncode!=0:raise RuntimeError("evaluation failed")
    result.update(json.loads(ev.stdout));result["image_engine_by_id"]={x["id"]:engines.get(x["id"],"UNAVAILABLE") for x in cases};result["engine_counts"]={k:list(result["image_engine_by_id"].values()).count(k) for k in ["BROWSER_WASM","LOCAL_CPU_TESSERACT","UNAVAILABLE"]}
    result["status"]="IMAGE_OCR_EVALUATED" if len(engines)==16 else "PARTIAL_IMAGE_OCR_EVALUATED"
except Exception as e:result["status"]="BLOCKED_OR_FAILED";result["error"]=str(e)[:300]
finally:save()
if result["status"]=="BLOCKED_OR_FAILED":sys.exit(1)
