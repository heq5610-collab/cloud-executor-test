"use strict";
// Minimal event harness, not a rendering engine. No external dependencies.
function checkUI(page,source) {
  const assert=(ok,label)=>{if(!ok)throw Error(label)};
  const code=id=>page.split('<script id="'+id+'">\n')[1].split('</script>')[0];
  assert(code('detector')===source,"embedded source");
  assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|eval|innerHTML|document\.cookie|clipboard|location\.|navigator\.|src\s*=|href\s*=|https?:\/\/)/i.test(page),"unexpected external or persistent API");
  assert(page.includes("connect-src 'none'")&&page.includes("form-action 'none'"),"missing policy");
  function element(){
    const events=Object.create(null);
    return {value:"",textContent:"",dataset:{},hidden:false,focus(){},scrollIntoView(){},
      addEventListener(key,fn){events[key]=fn},fire(key){events[key]()}};
  }
  const ids=Array.from(page.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
  assert(ids.length===new Set(ids).size,"duplicate element");
  const nodes=Object.fromEntries(ids.map(k=>[k,element()]));
  const doc={getElementById:id=>nodes[id]},win=element();
  new Function("document","window","module",source+"\n"+code("ui"))(doc,win,undefined);
  const state=()=>nodes.answer.dataset.state;
  const checks=[];
  function test(ok,label){assert(ok,label);checks.push(label)}
  function type(s){nodes.copy.value=s;nodes.copy.fire("input")}
  test(state()==="EMPTY","empty");
  type("先付款，我就给你私人照片");
  test(state()==="PAUSE","input");
  nodes.go.fire("click");test(state()==="PAUSE","button");
  nodes.try1.fire("click");test(state()==="PAUSE"&&!!nodes.message.textContent,"preserve");
  nodes.clear.fire("click");test(!nodes.copy.value&&state()==="EMPTY","clear");
  for(const [i,level] of ["PAUSE","CHECK","BASIC"].entries()){
    nodes["try"+i].fire("click");test(state()===level,"sample"+i);nodes.clear.fire("click");
  }
  type("甜丸APP 同城交友");test(!nodes.note.hidden&&state()==="CHECK","disambiguation");
  type("甜丸子今天半价");test(nodes.note.hidden&&state()==="BASIC","food");
  type("聊天".repeat(401));test(state()==="CHECK"&&nodes.advice.textContent.includes("800"),"noSilentCut");
  type("<img onerror=alert(1)>");test(!Object.values(nodes).some(x=>x.textContent.includes("onerror")),"noEcho");
  win.fire("pagehide");test(nodes.copy.value===""&&nodes.note.hidden,"exit");
  type("充值才加好友");win.fire("pageshow");test(!nodes.copy.value&&state()==="EMPTY","return");
  return checks;
}
if(typeof module!=="undefined") module.exports=checkUI;
