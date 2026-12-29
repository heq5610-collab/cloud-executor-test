async function pageTest(html){
  const script=html.split("<script>")[1].split("</script>")[0];
  const mount=new Function("document","window",script);
  const checks=[];
  function check(x,n){if(!x)throw Error(n);checks.push(n)}
  function mock(withOCR){
    const e=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>[m[1],{value:"",disabled:false,checked:false,hidden:false,textContent:"",dataset:{}}]));
    e.preview.getContext=()=>({drawImage(){},fillRect(){}});
    const d={getElementById:k=>e[k]},q=[],cuts=[],w={addEventListener(k,c){this[k]=c}};
    if(withOCR){
      w.TextDetector=class {detect(){return q.shift()()}};
      w.createImageBitmap=async(f,...a)=>{if(a.length)cuts.push(a);return {width:600,height:1001,close(){this.closed=true}}};
    }
    mount(d,w);
    return {e,w,q,cuts,mode:()=>e.out.dataset.mode};
  }
  const m=mock(false);
  check(m.e.file.disabled&&m.mode()==="EMPTY","manual fallback");
  m.e.risk.onclick();check(m.mode()==="PAUSE","exchange demo");
  m.e.normal.onclick();check(m.mode()==="BASIC","service demo");
  m.e.full.oninput();check(m.mode()==="CHECK"&&!m.e.confirm.checked,"edit revokes confirmation");
  m.w.pagehide();check(!m.e.card.value&&!m.e.full.value&&m.mode()==="EMPTY","hide clears");
  const {e,w,q,cuts,mode}=mock(true);
  e.file.files=[{type:"image/svg+xml",size:200}];await e.file.onchange();
  check(e.run.disabled&&e.crop.hidden,"type gate");
  e.file.files=[{type:"image/png",size:50000000}];await e.file.onchange();check(e.run.disabled,"size gate");
  e.file.files=[{type:"image/png",size:500}];await e.file.onchange();check(!e.run.disabled&&!e.crop.hidden,"prepare");
  const row=()=>[{rawValue:"先充2元才给你我的私人微信"}];
  q.push(row,row);await e.run.onclick();
  check(JSON.stringify(cuts[0])==="[0,220,600,481]","floor ceil band");
  check(!e.confirm.checked&&mode()==="CHECK","review before decision");
  e.confirm.checked=true;e.confirm.onchange();check(mode()==="PAUSE","verified pair");
  e.start.value="78";e.start.oninput({target:e.start});check(e.end.value==="79"&&mode()==="EMPTY","crossed edge clears");
  q.push(row,()=>{throw Error("mock")});await e.run.onclick();check(mode()==="EMPTY"&&!e.run.disabled,"OCR error");
  q.push(row,()=>[]);await e.run.onclick();e.confirm.checked=true;e.confirm.onchange();check(mode()==="CHECK","empty region");
  let unblock,waiting;const ready=new Promise(r=>{waiting=r});
  q.push(()=>new Promise(r=>{unblock=r;waiting()}));
  const p=e.run.onclick();await ready;e.clear.onclick();unblock(row());await p;
  check(!e.full.value&&!e.card.value&&mode()==="EMPTY"&&e.run.disabled,"stale result after clear");
  e.full.value="音乐包20元\n付2.0元才可加我微信";e.card.value="音乐包20元\n\n付20元才可加我微信";
  e.card.oninput();e.confirm.checked=true;e.confirm.onchange();check(mode()==="CHECK"&&e.message.textContent.includes("小数点"),"no amount borrowed");
  check(!/(?:fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|sendBeacon|WebSocket|innerHTML|https?:\/\/)/i.test(script)&&html.includes("connect-src 'none'"),"offline static check");
  return checks;
}
if(typeof module!=="undefined")module.exports=pageTest;
if(typeof require!=="undefined"&&require.main===module)pageTest(require("node:fs").readFileSync(__dirname+"/phone.html","utf8")).then(console.log);
