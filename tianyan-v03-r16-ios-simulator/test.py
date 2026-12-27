import hashlib,json,os,platform,plistlib,subprocess,sys,tempfile,time,zipfile
from pathlib import Path
R=Path.cwd()
P=R/"tianyan-v03-r16-mobile-package"
O=R/"tianyan-v03-r16-ios-simulator"
result={"run_id":os.environ.get("GITHUB_RUN_ID"),"head_sha":os.environ.get("GITHUB_SHA"),"physical_iphone":"UNTESTED","safari_pwa_installation":"UNTESTED","real_checkout_evidence":"UNTESTED","engine":"iOS Simulator WKWebView harness","synthetic_only":True,"checks":{}}
def save(): (O/"ios-result.json").write_text(json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True)+"\n")
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ck(k,v):
    result["checks"][k]=bool(v);save()
    if not v:raise RuntimeError(k)
def cmd(args,timeout=120):return subprocess.check_output(args,stderr=subprocess.STDOUT,text=True,timeout=timeout)
def sim(*args,timeout=120):return cmd(["xcrun","simctl",*args],timeout)
tmp=Path(tempfile.mkdtemp());srv=None;udid=None
try:
    receipt=json.loads((P/"package-result.json").read_text()); manifest=json.loads((P/"package-manifest.json").read_text());z=P/"Tianyan-R16-mobile-offline.zip"
    result["source_run"]=receipt["run_id"];result["zip_sha256_actual"]=sha(z);result["zip_bytes_actual"]=z.stat().st_size
    ck("independent_github_zip_binary_sha256",sha(z)==receipt["package_sha256"]=="2d863fb31fd721140b25202ec875e1b4c4802391e84a1800f276d9b26b5a98d2" and z.stat().st_size==15021630)
    ck("independent_manifest_sha256",sha(P/"package-manifest.json")==receipt["package_manifest_sha256"])
    extracted=tmp/"site";extracted.mkdir()
    with zipfile.ZipFile(z) as f:
        if set(f.namelist())!=set(manifest["files"]):raise RuntimeError("zip list mismatch")
        f.extractall(extracted)
    ck("independent_zip_contents_sha256",all(sha(extracted/p)==m["sha256"] and (extracted/p).stat().st_size==m["bytes"] for p,m in manifest["files"].items()))
    result["xcode"]=cmd(["xcodebuild","-version"]).strip();result["architecture"]=platform.machine()
    dev=json.loads(sim("list","devices","available","-j"))["devices"]
    choices=[(r,d) for r,ds in dev.items() if ".iOS-" in r for d in ds if d.get("isAvailable",True) and d["name"].startswith("iPhone")]
    result["available_iphone_count"]=len(choices)
    if not choices:
        result["status"]="BLOCKED_NO_SIMULATOR";save();sys.exit(0)
    runtime,device=choices[-1];udid=device["udid"];result["simulator"]={"runtime":runtime,"name":device["name"]};save()
    if device["state"]!="Booted":sim("boot",udid,timeout=90)
    sim("bootstatus",udid,"-b",timeout=150)
    ck("ios_simulator_booted",True)
    bundle=tmp/"R16Harness.app";bundle.mkdir()
    bid="org.tianyan.r16.offline.harness"
    with (bundle/"Info.plist").open("wb") as f:
        plistlib.dump({"CFBundleExecutable":"R16Harness","CFBundleIdentifier":bid,"CFBundleName":"R16Harness","CFBundleDisplayName":"R16 Harness","CFBundlePackageType":"APPL","CFBundleShortVersionString":"1.0","CFBundleVersion":"1","LSRequiresIPhoneOS":True,"MinimumOSVersion":"15.0","UILaunchScreen":{},"UIDeviceFamily":[1],"WKAppBoundDomains":["localhost","127.0.0.1"],"NSAppTransportSecurity":{"NSAllowsLocalNetworking":True}},f)
    sdk=cmd(["xcrun","--sdk","iphonesimulator","--show-sdk-path"]).strip()
    arch=platform.machine()
    cmd(["xcrun","--sdk","iphonesimulator","swiftc","-sdk",sdk,"-target",arch+"-apple-ios15.0-simulator","-framework","UIKit","-framework","WebKit","-parse-as-library",str(O/"App.swift"),"-o",str(bundle/"R16Harness")],timeout=120)
    cmd(["codesign","--force","--sign","-",str(bundle)])
    sim("install",udid,str(bundle));ck("ios_harness_installed",True)
    data=Path(sim("get_app_container",udid,bid,"data").strip())/"Documents"/"result.json"
    srv=subprocess.Popen([sys.executable,"-m","http.server","8765","--bind","127.0.0.1","--directory",str(extracted)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    time.sleep(1)
    def read_phase(phase):
        for _ in range(80):
            if data.exists():
                try:
                    j=json.loads(data.read_text())
                    if j.get("phase")==phase and j.get("status")!="STARTED":return j
                except (json.JSONDecodeError,OSError):pass
            time.sleep(1.5)
        return {"status":"NO_TERMINAL_RECEIPT","phase":phase}
    if data.exists():data.unlink()
    sim("launch",udid,bid,"online")
    online=read_phase("online");result["online"]=online;save()
    ck("ios_webkit_initial_cache",online.get("status")=="ONLINE_CACHE_READY" and online.get("web",{}).get("controller") is True)
    sim("terminate",udid,bid)
    srv.terminate();srv.wait(timeout=10);srv=None
    if data.exists():data.unlink()
    sim("launch",udid,bid,"offline")
    offline=read_phase("offline");result["offline"]=offline;save()
    ck("ios_webkit_cold_launch_server_off",offline.get("web",{}).get("cache")=="ready")
    ck("ios_webkit_offline_ocr",offline.get("status")=="OFFLINE_OCR_COMPLETED")
    s=offline.get("web",{}).get("summary","")
    ck("ios_webkit_summary_no_raw_values","NO PAYMENT CLEARANCE" in s and "星河" not in s and "123456789" not in s)
    result["status"]="SIMULATOR_WEBKIT_PASS"
except SystemExit:raise
except Exception as e:
    result["status"]="BLOCKED_OR_FAILED";result["error"]=str(e)[-2000:];save()
finally:
    if srv:srv.terminate()
    if udid:
        try:sim("shutdown",udid,timeout=30)
        except Exception:pass
    save()
