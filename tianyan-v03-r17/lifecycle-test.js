"use strict";
const fs=require("fs"),vm=require("vm"),assert=require("assert"),parser=require("./parser.js");
const source=fs.readFileSync("tianyan-v03-r17/browser-r17.js","utf8");
const result={};
const tick=()=>new Promise(r=>setImmediate(r));
function deferred(){let resolve,reject;const p=new Promise((a,b)=>{resolve=a;reject=b});return {p,resolve,reject};}
async function harness(){
 const els={},handlers={};const draws=[];
 for(const id of ["file","reset","run","safe","status","summary","digest","offline-status"]){els[id]={textContent:"",value:"",files:[],disabled:false,dataset:{state:"ready"},addEventListener:(e,f)=>handlers[id+":"+e]=f};}
 els.safe.width=600;els.safe.height=460;els.safe.getContext=()=>({fillRect(){},fillText(t){draws.push(t)}});
 const workers=[],bitmaps=[];
 const context={document:{getElementById:id=>els[id]},R17Parser:parser,Tesseract:{createWorker(){const d=deferred();workers.push(d);return d.p;}},createImageBitmap(){const b={width:200,height:300,closed:0,close(){this.closed++}};bitmaps.push(b);return Promise.resolve(b)},URL,location:{href:"http://localhost/"},setTimeout,clearTimeout,Promise,console};
 context.globalThis=context;
 vm.runInNewContext(source,context);
 const click=()=>handlers["run:click"]();
 const choose=()=>{els.file.files=[{type:"image/png",size:1000}];els.file.value="fixture.png";handlers["file:change"]();};
 function w(){const d=deferred();return {d,terminated:0,recognize(){return d.p},terminate(){this.terminated++;return Promise.resolve()}};}
 return {els,handlers,draws,workers,bitmaps,click,choose,w};
}
(async()=>{
 let h=await harness();h.choose();const p1=h.click();await tick();assert.equal(h.workers.length,1);
 h.choose();const p2=h.click();await tick();assert.equal(h.workers.length,2);
 const old=h.w(),fresh=h.w();h.workers[1].resolve(fresh);await tick();h.workers[0].resolve(old);await tick();
 fresh.d.resolve({data:{text:"支付渠道:微信支付\n订单号:123456789012345"}});
 await Promise.all([p1,p2]);assert.equal(old.terminated,1);assert.equal(fresh.terminated,1);assert(h.els.summary.textContent.includes("CHANNEL CANDIDATES: 1"));assert(!h.els.summary.textContent.includes("123456789"));assert.equal(h.els.run.disabled,false);result.late_create_worker_does_not_replace_new_task=true;
 h=await harness();h.choose();const p3=h.click();await tick();const first=h.w();h.workers[0].resolve(first);await tick();h.handlers["reset:click"]();h.choose();const p4=h.click();await tick();const second=h.w();h.workers[1].resolve(second);await tick();second.d.resolve({data:{text:"商户名称:星河测试有限公司"}});
 await p4;const summary=h.els.summary.textContent;first.d.resolve({data:{text:"支付渠道:支付宝"}});await p3;assert.equal(h.els.summary.textContent,summary);assert.equal(first.terminated,1);assert.equal(second.terminated,1);assert(!summary.includes("星河"));assert(!h.els.digest.textContent);result.late_recognition_discarded_and_terminated_once=true;
 h=await harness();h.choose();const p5=h.click();await tick();h.workers[0].reject(Error("synthetic private failure string"));await p5;assert(h.els.status.textContent.includes("未知拒判"));assert(!h.els.status.textContent.includes("private"));assert(!h.els.digest.textContent);assert.equal(h.els.run.disabled,false);result.worker_error_fail_closed_and_reset=true;
 h=await harness();h.els["offline-status"].dataset.state="failed";h.choose();await h.click();assert.equal(h.workers.length,0);assert.equal(h.els.run.disabled,true);assert(h.els.status.textContent.includes("未知拒判"));result.offline_gate_blocks_unready_worker=true;
 h=await harness();h.choose();h.els.file.files=[{type:"application/octet-stream",size:10}];await h.click();assert.equal(h.workers.length,0);assert(h.els.status.textContent.includes("未知拒判"));result.invalid_input_fail_closed=true;
 process.stdout.write(JSON.stringify({status:"PASS",checks:result}));
})().catch(e=>{process.stdout.write(JSON.stringify({status:"FAIL",checks:result,error:String(e).slice(0,200)}));process.exitCode=1;});
