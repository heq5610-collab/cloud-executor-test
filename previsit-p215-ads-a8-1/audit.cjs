function audit(pub,refund,e){
 const check=x=>{if(!x)throw Error("audit failed")};
 check(new Set([...pub,...refund].map(x=>x.id)).size===22);
 const z=pub.filter(x=>x.couid==="7891254225"),t=pub.filter(x=>x.couid==="1005231");
 check(pub.every(x=>x.assigned===x.object&&x.status==="处理中"&&x.url.includes(x.id)));
 check(z.length+t.length===18&&z.every(x=>x.object==="宿迁泽迈科技有限公司")&&t.every(x=>x.object==="甜丸APP"));
 check(refund.length===4&&refund.every(x=>x.reason==="terminated"&&x.credited===null&&x.membership===null));
 const ts=s=>Date.parse(s.replace(" ","T")+"+08:00"),day=86400000;
 const member=(kind,time,when)=>{
  const end=ts(when),start=ts(when.slice(0,10)+" 00:00:00"),p=ts(time);
  if(kind==="elapsed")return p>end-30*day&&p<=end;
  if(kind==="previous")return p>=start-30*day&&p<start;
  return p>=start-29*day&&p<=end;
 };
 const scenarios={};
 for(const k of ["today","previous","elapsed"]){
 scenarios[k]=e.windows.map(([time])=>({time,boundaryClosed:member(k,e.boundary.closed,time),boundaryFiled:member(k,e.boundary.filed,time),numberedCandidates:refund.filter(x=>member(k,x.closed,time)).length}));
 }
 const delta=(a,b)=>b.slice(2).map((n,i)=>n-a[i+2]);
 return {Z:z.length,T:t.length,decemberZ:z.filter(x=>x.published.startsWith("2026-12")).length,decemberT:t.filter(x=>x.published.startsWith("2026-12")).length,scenarios,diffAll:delta(e.windows[0],e.windows[2]),diffSameDay:delta(e.windows[1],e.windows[2]),verifiedCredits:refund.filter(x=>x.credited===true).length,refundCount:null};
}
module.exports=audit;
if(typeof require!=="undefined"&&require.main===module)console.log(audit(require("./public.json"),require("./refund.json"),require("./evidence.json")));
