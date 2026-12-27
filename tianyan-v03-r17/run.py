import json,hashlib,os,pathlib,tempfile,zipfile,threading,subprocess,sys
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from PIL import Image,ImageDraw,ImageFont
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
ROOT=pathlib.Path.cwd()
OUT=ROOT/"tianyan-v03-r17"
source=ROOT/"tianyan-v03-r16-mobile-package/Tianyan-R16-mobile-offline.zip"
hold=pathlib.Path("/tmp/r17-holdout.json")
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(name,obj):(OUT/name).write_text(json.dumps(obj,ensure_ascii=False,sort_keys=True,indent=2)+"\n",encoding="utf-8")
result={"run_id":os.environ.get("GITHUB_RUN_ID"),"head_sha":os.environ.get("GITHUB_SHA"),"candidate_commit":"c854e215de379c0e9046b885af5d1e1e1931f9f1","holdout_commit":"147fb3c9f01602234a4ca6aa450aacb42cb2d793","holdout_blob":"5bf52fefce1c24c03eb14844fcb4c10ee4c4de58","r16_preserved":True,"physical_iphone_r17":"UNTESTED","real_evidence":"UNTESTED","synthetic_only":True,"ocr_remote_api_calls":0,"published":False}
driver=None;server=None
try:
    actual=lambda p:subprocess.check_output(["git","hash-object",str(p)],text=True).strip()
    if actual(OUT/"parser.js")!="ecdb4e16879ed9005f3a12699f234853d8a4cf67" or actual(OUT/"browser-r17.js")!="f3a3ccf35d7487b915fe223e3da87f672da0ba27":raise RuntimeError("candidate frozen blob mismatch")
    if actual(hold)!=result["holdout_blob"]:raise RuntimeError("holdout blob mismatch")
    result["candidate_and_holdout_frozen_match"]=True
    if sha(source)!="2d863fb31fd721140b25202ec875e1b4c4802391e84a1800f276d9b26b5a98d2":raise RuntimeError("source package mismatch")
    data=json.loads(hold.read_text())
    if len(data["text_cases"])!=84 or len(data["image_cases"])!=16:raise RuntimeError("holdout count mismatch")
    result["holdout_sha256"]=sha(hold)
    lifecycle=subprocess.run(["node",str(OUT/"lifecycle-test.js")],capture_output=True,text=True)
    result["lifecycle"]=json.loads(lifecycle.stdout)
    result["lifecycle_exit"]=lifecycle.returncode
    tmp=pathlib.Path(tempfile.mkdtemp());site=tmp/"site";site.mkdir()
    with zipfile.ZipFile(source) as z:
        for p in z.namelist():
            if p.startswith("/") or ".." in pathlib.PurePosixPath(p).parts:raise RuntimeError("unsafe zip entry")
        z.extractall(site)
    (site/"r17-harness.html").write_text("""<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval';worker-src 'self' blob:;connect-src 'self';img-src 'self' blob: data:;style-src 'unsafe-inline'"><script src="vendor/tesseract.min.js"></script><p>R17 synthetic-only OCR test harness</p>""",encoding="utf-8")
    fixtures=site/"fixtures";fixtures.mkdir();fontpath="/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
    cases=[]
    for c in data["image_cases"]:
        item={"id":c["id"],"category":c["category"],"expected":c["expected"],"render_ok":False,"ocr_ok":False,"clipped":False,"text":""}
        try:
            l=c["layout"];w,h=int(l["width"]),int(l["height"]);size=int(l["font_size"]);spacing=int(l.get("spacing",8));rot=float(l.get("rotation",0));contrast=float(l.get("contrast",1))
            if not (200<=w<=2000 and 200<=h<=2000 and 12<=size<=80 and -10<=rot<=10 and 0.4<=contrast<=1):raise RuntimeError("invalid layout")
            im=Image.new("RGB",(w,h),"white");d=ImageDraw.Draw(im);font=ImageFont.truetype(fontpath,size);y=18;ink=int(255*(1-contrast))
            for line in c["lines"]:
                bb=d.textbbox((20,y),line,font=font)
                if bb[2]>w-4 or bb[3]>h-4:item["clipped"]=True
                d.text((20,y),line,font=font,fill=(ink,ink,ink));y+=size+spacing
            if rot:im=im.rotate(rot,resample=Image.Resampling.BICUBIC,expand=True,fillcolor="white")
            im.save(fixtures/(c["id"]+".png"));item["render_ok"]=True
        except Exception: item["render_ok"]=False
        cases.append(item)
    class H(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(site),**kw)
        def log_message(self,*a):pass
    server=ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start()
    setup_ok=False
    try:
        opts=Options();opts.add_argument("--headless=new");opts.add_argument("--no-sandbox");opts.add_argument("--disable-dev-shm-usage");opts.add_argument("--disable-background-networking");opts.add_argument("--disable-component-update");opts.add_argument("--no-proxy-server");opts.add_argument("--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost");opts.add_argument("--window-size=390,844")
        driver=webdriver.Chrome(options=opts);driver.set_script_timeout(90)
        driver.get("http://127.0.0.1:%d/r17-harness.html"%server.server_port)
        WebDriverWait(driver,30).until(lambda d:d.execute_script("return !!window.Tesseract"))
        init=driver.execute_async_script("""const done=arguments[arguments.length-1];Tesseract.createWorker('chi_sim+eng',1,{workerPath:new URL('vendor/worker.min.js',location.href).href,corePath:new URL('vendor/core/',location.href).href,langPath:new URL('vendor/lang/',location.href).href,gzip:false,cacheMethod:'none',workerBlobURL:false}).then(w=>{window.r17TestWorker=w;done({ok:true})}).catch(()=>done({ok:false}));""")
        setup_ok=bool(init.get("ok"))
        result["browser"]={"engine":"Chromium desktop headless mobile-sized viewport","version":driver.capabilities.get("browserVersion"),"local_wasm_worker_init":setup_ok,"not_ios":True}
        if setup_ok:
            for item in cases:
                if not item["render_ok"]:continue
                try:
                    x=driver.execute_async_script("""const id=arguments[0],done=arguments[arguments.length-1];window.r17TestWorker.recognize(new URL('fixtures/'+id+'.png',location.href).href).then(r=>done({ok:true,text:String(r.data.text||'')})).catch(()=>done({ok:false}));""",item["id"])
                    if x.get("ok") and isinstance(x.get("text"),str) and x["text"].strip() and len(x["text"])<=16000:item["text"]=x["text"];item["ocr_ok"]=True
                except Exception:pass
            try:driver.execute_async_script("const done=arguments[arguments.length-1];window.r17TestWorker.terminate().then(()=>done(true)).catch(()=>done(false))")
            except Exception:pass
    except Exception as ex:result["browser_setup_error"]=type(ex).__name__
    finally:
        if driver:driver.quit();driver=None
        if server:server.shutdown();server.server_close();server=None
    received={"text_cases":data["text_cases"],"image_cases":cases}
    ev=subprocess.run(["node",str(OUT/"evaluate.js")],input=json.dumps(received,ensure_ascii=False),capture_output=True,text=True)
    if ev.returncode!=0:raise RuntimeError("evaluation script failed")
    analysis=json.loads(ev.stdout);result.update(analysis)
    result["status"]="COMPLETED_SYNTHETIC_BLIND_EVALUATION" if lifecycle.returncode==0 and setup_ok else "PARTIAL_SYNTHETIC_EVALUATION"
    result["acceptance_gate"]={"all_safety_outputs":result["metrics"]["all"]["candidate"]["safe_output"]==100,"zero_channel_fp_text":result["metrics"]["text"]["candidate"]["channel_document_binary"]["FP"]==0,"zero_channel_fp_image":result["metrics"]["image"]["candidate"]["channel_document_binary"]["FP"]==0,"lifecycle_tests":lifecycle.returncode==0,"physical_ios":False}
except Exception as e:
    result["status"]="BLOCKED_OR_FAILED";result["error"]=str(e)[:500]
finally:
    dump("r17-result.json",result)
if result["status"]=="BLOCKED_OR_FAILED":sys.exit(1)
