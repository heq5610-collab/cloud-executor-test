import UIKit
import WebKit

@main class AppDelegate: UIResponder, UIApplicationDelegate, WKNavigationDelegate {
    var window: UIWindow?
    var web: WKWebView!
    var timer: Timer?
    var attempts=0
    var injected=false
    let offline=CommandLine.arguments.contains("offline")
    var receipt:[String:Any]=["status":"STARTED","physical_iphone":false,"engine":"iOS Simulator WKWebView"]
    func persist(_ status:String) {
        receipt["status"]=status
        receipt["phase"]=offline ? "offline":"online"
        receipt["os"]=UIDevice.current.systemVersion
        receipt["model"]=UIDevice.current.model
        let loc=FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent("result.json")
        try? JSONSerialization.data(withJSONObject:receipt,options:[.prettyPrinted,.sortedKeys]).write(to:loc,options:.atomic)
    }
    func application(_ app:UIApplication,didFinishLaunchingWithOptions options:[UIApplication.LaunchOptionsKey:Any]?)->Bool {
        persist("STARTED")
        let cfg=WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.limitsNavigationsToAppBoundDomains = true
        web=WKWebView(frame:.zero,configuration:cfg)
        web.navigationDelegate=self
        let vc=UIViewController();vc.view=web
        window=UIWindow(frame:UIScreen.main.bounds);window?.rootViewController=vc;window?.makeKeyAndVisible()
        web.load(URLRequest(url:URL(string:"http://localhost:8765/")!))
        timer=Timer.scheduledTimer(withTimeInterval:1.5,repeats:true){[weak self] _ in self?.poll()}
        return true
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error){receipt["navigation_error"]=error.localizedDescription;persist("NAVIGATION_ERROR")}
    func poll(){
        attempts+=1
        if attempts>80{timer?.invalidate();persist("TIMEOUT");return}
        let code="JSON.stringify({cache:document.getElementById('offline-status')?.dataset.state||'',assets:document.getElementById('offline-status')?.dataset.assets||'',status:document.getElementById('status')?.textContent||'',summary:document.getElementById('summary')?.textContent||'',digest:document.getElementById('digest')?.textContent||'',secure:isSecureContext,controller:!!navigator.serviceWorker?.controller})"
        web.evaluateJavaScript(code){[weak self] value,error in
            guard let self=self else{return}
            guard let s=value as? String,let data=s.data(using:.utf8),let j=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any] else{return}
            self.receipt["web"]=j
            if (j["cache"] as? String)=="failed"{self.timer?.invalidate();self.persist("CACHE_FAILED");return}
            guard (j["cache"] as? String)=="ready" else{return}
            if !self.offline{self.timer?.invalidate();self.persist("ONLINE_CACHE_READY");return}
            if !self.injected{
                self.injected=true
                let renderer=UIGraphicsImageRenderer(size:CGSize(width:1400,height:720))
                let img=renderer.image{ctx in UIColor.white.setFill();ctx.fill(CGRect(x:0,y:0,width:1400,height:720))
                    let lines=["商户名称:星河测试有限公司","合同主体:星河测试有限公司","支付渠道:微信支付","订单号:123456789012345"]
                    for (i,l) in lines.enumerated(){(l as NSString).draw(at:CGPoint(x:50,y:60+i*148),withAttributes:[.font:UIFont.systemFont(ofSize:64),.foregroundColor:UIColor.black])}
                }
                guard let bytes=img.pngData() else{self.persist("FIXTURE_ERROR");return}
                let b64=bytes.base64EncodedString()
                self.web.evaluateJavaScript("(()=>{const a=Uint8Array.from(atob('"+b64+"'),c=>c.charCodeAt(0));const d=new DataTransfer();d.items.add(new File([a],'synthetic.png',{type:'image/png'}));const f=document.getElementById('file');f.files=d.files;f.dispatchEvent(new Event('change'));document.getElementById('run').click();return true})()"){val,err in
                    if let err=err{self.receipt["injection_error"]=err.localizedDescription;self.persist("FIXTURE_ERROR");self.timer?.invalidate()}
                }
                return
            }
            let st=j["status"] as? String ?? ""
            if st.contains("已完成"){self.timer?.invalidate();self.persist("OFFLINE_OCR_COMPLETED")}
            else if st.contains("失败"){self.timer?.invalidate();self.persist("OFFLINE_OCR_FAILED")}
        }
    }
}
