"use strict";
function exercise(page){
 const script=page.match(/<script>([\s\S]+)<\/script>/)[1];
 const hooks={},target=id=>({value:"",dataset:{},textContent:"",addEventListener(k,f){hooks[id+k]=f}});
 const nodes=Object.fromEntries([...page.matchAll(/ id="([a-z]+)"/g)].map(m=>[m[1],target(m[1])]));
 const window=target("win"),document=Object.assign(target("doc"),{getElementById:id=>nodes[id]});
 if(/fetch\(|localStorage|sessionStorage|indexedDB|XMLHttp|\.innerHTML|document.cookie|WebSocket|sendBeacon|<script[^>]+src=/.test(page))throw Error("unexpected sink");
 new Function("window","document",script)(window,document);
 const checks={};
 nodes.snippet.value="先充值才肯给你我的微信";
 hooks.snippetinput(); checks.default=nodes.out.dataset.level==="CHECK";
 nodes.scope.value="CARD";hooks.scopechange();checks.bound=nodes.out.dataset.level==="PAUSE";
 nodes.scope.value="HISTORY";hooks.scopechange();checks.reported=nodes.out.dataset.level==="HISTORY";
 nodes.scope.value="CARD";nodes.snippet.value="会员首期8元，续费每月15元";hooks.snippetinput();
 checks.renew=nodes.out.dataset.level==="SERVICE"&&nodes.role.textContent==="首期 · 续期";
 for(const k of ["eraseclick","winpagehide","docvisibilitychange"]){
  document.hidden=true;nodes.snippet.value="test";hooks[k]();
  checks[k]=!nodes.snippet.value&&nodes.scope.value==="MIXED"&&!nodes.role.textContent;
 }
 if(!Object.values(checks).every(Boolean))throw Error(JSON.stringify(checks));
 return checks;
}
if(typeof module!=="undefined")module.exports=exercise;
