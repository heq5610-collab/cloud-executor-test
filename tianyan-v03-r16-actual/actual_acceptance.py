#!/usr/bin/env python3
"""Synthetic-only R16 real runner acceptance. No actual merchant/user data."""
import csv, hashlib, io, json, os, re, subprocess, tempfile, time, traceback
from pathlib import Path
from datetime import datetime, timezone
from PIL import Image, ImageDraw, ImageFont
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
ROOT=Path(__file__).resolve().parent
HTML=ROOT.parent/"tianyan-v03-r16"/"tianyan-r16-offline.html"
RESULT=ROOT/"actual-result.json"
R={"version":"V0.3-R16 device actual supplemental","timestamp_utc":datetime.now(timezone.utc).isoformat(),"run_id":os.getenv("GITHUB_RUN_ID"),"head_sha":os.getenv("GITHUB_SHA"),"fixture":"synthetic screen, no real user/merchant data","checks":{},"limits":["Linux headless Chromium mobile viewport, not physical iOS","Tesseract CPU Chinese OCR, not mobile native OCR","synthetic screen only, no real transaction evidence","experimental screenshot mask; OCR misses may leave secrets inside retained OCR boxes; no guarantee; never upload a user screenshot","no inference of payment safety or accuracy"]}
def sha(b):return hashlib.sha256(b).hexdigest()
def check(k,v):R["checks"][k]=bool(v)
def run(*a):return subprocess.check_output(a,stderr=subprocess.STDOUT,text=True,timeout=90)
def role_line(text):
    # Explicit labels, bounded company names, no personal numbers/URL or separators; only candidate regions.
    if re.fullmatch(r"(商户名称|合同主体|经营主体)[:：][\u3400-\u9fffA-Za-z]{2,40}(?:有限公司|有限责任公司|股份有限公司)",text):
        return True
    return bool(re.fullmatch(r"支付渠道[:：](微信支付|支付宝|银联)",text))
def generate_fixture(p):
    fontpath=run("fc-match","-f","%{file}","Noto Sans CJK SC").strip()
    im=Image.new("RGB",(1200,700),"white");d=ImageDraw.Draw(im)
    font=ImageFont.truetype(fontpath,48);small=ImageFont.truetype(fontpath,28)
    d.text((42,25),"合成验收截图 / SYNTHETIC ONLY",font=small,fill="#173a52")
    fields=["商户名称：示例科技有限公司","合同主体：示例服务有限公司",
      "支付渠道：微信支付","手机号：13800138000","订单号：123456789012345","收款人：模拟个人"]
    bands=[]
    for i,line in enumerate(fields):
        y=85+i*92;d.text((60,y),line,font=font,fill="black");bands.append((0,y-5,1200,y+74))
    im.save(p);return im,bands
def ocr_lines(p):
    t=run("tesseract",str(p),"stdout","-l","chi_sim+eng","--psm","6","tsv")
    items={}
    for row in csv.DictReader(io.StringIO(t),delimiter="\t"):
        if row.get("level")!="5" or not row.get("text","").strip():continue
        try:
            k=tuple(int(row[x]) for x in ["page_num","block_num","par_num","line_num"])
            x,y,w,h=(int(row[z]) for z in ["left","top","width","height"]);c=float(row["conf"])
        except (ValueError,KeyError):continue
        if w<=0 or h<=0:continue
        items.setdefault(k,[]).append((row["text"],x,y,x+w,y+h,c))
    lines=[]
    for _,words in sorted(items.items()):
        text="".join(x[0] for x in words)
        text=re.sub(r"\s+","",text).replace("：",":")
        box=(min(x[1] for x in words),min(x[2] for x in words),max(x[3] for x in words),max(x[4] for x in words))
        lines.append({"text":text,"box":box,"minimum_conf":min(x[5] for x in words)})
    return lines
def redact(im,lines,bands,p):
    # Default-deny pixel mask. Only bounded, explicit allowlisted OCR line boxes are copied.
    mask=Image.new("1",im.size,0);d=ImageDraw.Draw(mask);retained=[]
    for line in lines:
        box=line["box"];x1,y1,x2,y2=box
        if line["minimum_conf"]<45 or not role_line(line["text"]):continue
        if not(0<=x1<x2<=im.width and 0<=y1<y2<=im.height):continue
        d.rectangle((x1,y1,x2-1,y2-1),fill=1);retained.append(box)
    out=Image.composite(im,Image.new("RGB",im.size,"black"),mask)
    # Re-encode with no original metadata; never write user image in this workflow.
    out.save(p,format="PNG")
    reopened=Image.open(p).convert("RGB")
    unknown_ok=all(px==(0,0,0) for px,keep in zip(reopened.getdata(),mask.getdata()) if not keep)
    sensitive_ok=all(reopened.crop(b).getbbox() is None for b in bands[3:])
    check("nonallowlisted_pixels_opaque_black",unknown_ok)
    check("all_three_synthetic_sensitive_bands_black",sensitive_ok)
    check("at_least_one_allowlisted_region_visible",len(retained)>0 and reopened.getbbox() is not None)
    R["redaction"]={"algorithm":"default-black, only explicit recognized high-enough-confidence company/channel line boxes restored; mandatory private human inspection","retained_regions":len(retained),"output_sha256":sha(p.read_bytes()),"source_pixel_count":im.width*im.height,"retained_pixel_count":sum(1 for k in mask.getdata() if k),"reencoded_png":True}
    return out
def browser(p,raw,dir_):
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.chrome.options import Options
    from selenium.webdriver.chrome.service import Service
    import shutil
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    page_dir=Path(dir_);(page_dir/"index.html").write_bytes(HTML.read_bytes())
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(page_dir)))
    Thread(target=server.serve_forever,daemon=True).start()
    opt=Options();opt.add_argument("--headless=new");opt.add_argument("--no-sandbox");opt.add_argument("--disable-dev-shm-usage");opt.add_argument("--disable-background-networking");opt.add_argument("--disable-sync");opt.add_argument("--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1")
    opt.add_experimental_option("mobileEmulation",{"deviceMetrics":{"width":390,"height":844,"pixelRatio":2.0,"mobile":True,"touch":True},"userAgent":"Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"})
    driver=None
    try:
        binary=shutil.which("google-chrome") or shutil.which("chromium")
        if binary:opt.binary_location=binary
        driver_path=shutil.which("chromedriver")
        if not driver_path:
            root=os.getenv("CHROMEWEBDRIVER","");candidate=Path(root)/"chromedriver";driver_path=str(candidate) if candidate.is_file() else None
        if not driver_path:raise RuntimeError("Installed ChromeDriver not found; no automatic driver download")
        driver=webdriver.Chrome(service=Service(driver_path),options=opt)
        driver.set_page_load_timeout(25)
        wait=WebDriverWait(driver,15)
        driver.get("http://127.0.0.1:%s/index.html"%server.server_port)
        elem=lambda x:driver.find_element(By.ID,x)
        check("real_browser_R16_loaded","天眼" in driver.title and elem("r16-text").is_displayed())
        # Real input from actual optical recognition, never manufactured OCR field values.
        driver.execute_script("arguments[0].value=arguments[1];arguments[0].dispatchEvent(new Event('input',{bubbles:true}));",elem("r16-text"),raw)
        elem("r16-extract").click()
        summary=elem("r16-summary").text;local=elem("r16-candidates").get_attribute("textContent")
        check("real_browser_ocr_text_pipeline", "候选线索" in summary and elem("r16-text").get_attribute("value")=="" )
        check("real_browser_company_candidate", "示例" in local and "有限公司" in local)
        check("real_browser_summary_excludes_sensitive_values",all(x not in summary for x in ["13800138000","123456789012345","模拟个人"]))
        # Actual WebCrypto file hashing on the synthetic PNG, via actual file input in a secure loopback context.
        driver.execute_script("arguments[0].closest('details').open=true;",elem("operator-file"))
        elem("operator-file").send_keys(str(p))
        digest=sha(p.read_bytes())
        wait.until(lambda d: digest[:16] in elem("operator-hash").text)
        check("actual_webcrypto_file_hash_matches_python",digest[:16] in elem("operator-hash").text)
        # No payment or real risk assertion.
        elem("run").click()
        check("actual_R15_missing_evidence_rejected","待人工复核" in elem("result").text)
        R["browser"]={"engine":driver.capabilities.get("browserName"),"version":driver.capabilities.get("browserVersion"),"viewport":driver.execute_script("return {innerWidth,innerHeight,devicePixelRatio}"),"actual_iOS":False,"secure_context":driver.execute_script("return isSecureContext"),"rendered_screenshot_sha256":sha(driver.get_screenshot_as_png()),"native_textdetector_available":driver.execute_script("return typeof globalThis.TextDetector==='function'"),"network_policy":"local server only, no user screenshot"}
    finally:
        if driver:driver.quit()
        server.shutdown()
def main():
    R["R16_html_sha256"]=sha(HTML.read_bytes())
    R["ocr_engine"]=run("tesseract","--version").splitlines()[0];R["languages"]=run("tesseract","--list-langs").splitlines()
    with tempfile.TemporaryDirectory(prefix="r16synthetic-") as tmp:
        p=Path(tmp)/"synthetic.png";red=Path(tmp)/"masked.png"
        im,bands=generate_fixture(p);R["synthetic_sha256"]=sha(p.read_bytes())
        lines=ocr_lines(p);raw="\n".join(x["text"] for x in lines)
        R["OCR"]={"real_execution":True,"source":"synthetic only","line_count":len(lines),"recognized_text_sha256":sha(raw.encode()),"allowlisted_lines":sum(role_line(x["text"]) for x in lines),"raw_text_not_persisted":True}
        check("real_Chinese_OCR_nonempty",len(raw)>0 and bool(re.search(r"[\u3400-\u9fff]",raw)))
        check("real_OCR_phone_present_before_redaction","13800138000" in raw)
        redact(im,lines,bands,red)
        try:browser(p,raw,tmp)
        except Exception as exc:R["browser_error"]=type(exc).__name__+": "+str(exc)[:400]
try:
    main()
except Exception as exc:R["execution_error"]=type(exc).__name__+": "+str(exc)[:400]
finally:
    R["status"]="ACTUAL_PARTIAL" if not R["checks"] or not all(R["checks"].values()) or R.get("browser_error") or R.get("execution_error") else "SYNTHETIC_REAL_RUN_PASS"
    R["real_user_transactions"]=0;R["real_iOS_tests"]=0;R["paid_api_calls"]=0
    RESULT.write_text(json.dumps(R,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(R,ensure_ascii=False))
