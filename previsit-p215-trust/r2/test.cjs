// New engineering boundary tests, not blind or real-case accuracy.
function run(createBoundary,assess){
 const b=createBoundary(assess),p=b.publicView,r=b.reviewPort,s=r.newSession(),other=r.newSession();
 const base={platform:"P",accountId:"A",thread:"7",sourceRecordId:"D",order:"o1",role:"UI",readable:true,provenance:"HISTORICAL_PHOTO_EXTRACT"};
 const tariff={...base,amountKind:"TOKEN_TARIFF",amount:6,unit:"ROSE",per:"message"};
 const quote={...base,amountKind:"PRICE",amount:1,unit:"CNY",tokenQty:10,tokenUnit:"ROSE"};
 const peer={...base,role:"PEER",provenance:"VERIFIED_CHAT_EXTRACT",gate:"PRIVATE",targetId:"T",explicitCondition:true,sameTarget:true};
 const h=r.register(s,peer),t=r.register(s,tariff),q=r.register(s,quote);const results=[];
 function test(id,fn){try{results.push({id,pass:!!fn()})}catch(e){results.push({id,pass:false,error:String(e)})}}
 function noDerived(o){return o.threads.every(t=>t.derived.length===0)}
 test("T01_self_declared",()=>p.inspectClaim(peer).reason==="UNVERIFIED_INPUT");
 test("T02_fake_handle",()=>p.evaluate(s,[peer]).reason==="INVALID_REVIEW_HANDLE");
 test("T03_copy_handle",()=>p.evaluate(s,[{...h}]).reason==="INVALID_REVIEW_HANDLE");
 test("T04_cross_session",()=>p.evaluate(other,[h]).reason==="INVALID_REVIEW_HANDLE");
 test("T05_cross_instance",()=>createBoundary(assess).publicView.evaluate(s,[h]).reason==="INVALID_REVIEW_SCOPE");
 test("T06_authorized_peer",()=>p.evaluate(s,[h]).decision==="PAUSE_PRIVATE_CONDITION");
 test("T07_account_isolation",()=>{let b=createBoundary(assess),r=b.reviewPort,s=r.newSession();return noDerived(b.publicView.evaluate(s,[r.register(s,tariff),r.register(s,{...quote,accountId:"B"})]))});
 test("T08_source_isolation",()=>{let b=createBoundary(assess),r=b.reviewPort,s=r.newSession();return noDerived(b.publicView.evaluate(s,[r.register(s,tariff),r.register(s,{...quote,sourceRecordId:"E"})]))});
 test("T09_same_scope",()=>p.evaluate(s,[t,q]).threads[0].derived[0].cnyPerUnit===0.6);
 test("T10_bad_unit",()=>r.register(s,{...quote,unit:{name:"CNY"}})===null);
 test("T11_proto",()=>r.register(s,Object.create(peer))===null);
 test("T12_overflow",()=>r.register(s,{...quote,amount:1e308})===null);
 test("T13_report",()=>{let x=p.evaluate(s,[r.register(s,{...base,role:"USER",provenance:"USER_REPORT",amountKind:"PRICE",amount:298,unit:"CNY"})]).threads[0].quotes.find(q=>q.kind==="USER_REPORTED_PRICE");return x.kind==="USER_REPORTED_PRICE"&&!x.readable});
 test("T14_fake_payment",()=>{let x=p.evaluate(s,[r.register(s,{...base,gate:"PRODUCT",merchant:"X",actualPayment:"YES",refund:"YES",clearance:true})]);let a=x.threads[0];return !x.clearance&&!a.clearance&&a.merchant==="UNKNOWN"&&a.actualPayment==="UNKNOWN"&&a.refund==="UNKNOWN"});
 test("T15_duplicate_handle",()=>p.evaluate(s,[t,q,q]).threads[0].derived.length===1);
 test("T16_duplicate_record",()=>r.register(s,{...quote})===null);
 test("T17_missing_target",()=>{let {targetId,...x}=peer;return r.register(s,x)===null});
 test("T18_mixed_spoof",()=>p.evaluate(s,[h,{}]).threads.length===0);
 test("T19_accessor",()=>r.register(s,{...base,get amount(){throw Error("unsafe")}})===null);
 test("T20_no_clear",()=>[p.evaluate(s,[h]),p.evaluate(s,[t,q]),p.inspectClaim({})].every(a=>a.clearance===false&&a.threads.every(t=>!t.clearance)));
 const fresh=()=>{let a=createBoundary(assess),u=a.reviewPort.newSession();return {a,u,add:x=>a.reviewPort.register(u,x),eval:hs=>a.publicView.evaluate(u,hs)}};
 test("T21_semantic_duplicate",()=>{let f=fresh(),a=f.add(tariff),b=f.add({...tariff,marketing:false}),q=f.add(quote);return f.eval([a,b,q]).threads[0].derived.length===1});
 test("T22_conflict_no_selection",()=>{let f=fresh(),a=f.add(tariff),q=f.add(quote),b=f.add({...quote,amount:100});return [f.eval([a,q]),f.eval([a,b]),f.eval([a,q,b])].every(x=>noDerived(x)&&x.threads[0].derivationIssues[0].reason==="CONFLICT_OR_AMBIGUITY")});
 test("T23_huge_derived",()=>{let f=fresh(),a=f.add({...tariff,amount:1e9}),q=f.add({...quote,amount:1e9,tokenQty:1});let x=f.eval([a,q]);return noDerived(x)&&x.threads[0].derivationIssues[0].reason==="OUTSIDE_TECHNICAL_RANGE"});
 test("T24_throwing_proxy",()=>{let a=new Proxy([h],{getOwnPropertyDescriptor(){throw Error("test")}});return p.evaluate(s,a).reason==="INVALID_REVIEW_INPUT"});
 test("T25_iterator_ignored",()=>{let a=[h];a[Symbol.iterator]=()=>{throw Error("test")};return p.evaluate(s,a).decision==="PAUSE_PRIVATE_CONDITION"});
 test("T26_conflicting_tariff",()=>{let f=fresh(),a=f.add(tariff),q=f.add(quote);f.add({...tariff,amount:7});return noDerived(f.eval([a,q]))});
 return {passed:results.filter(x=>x.pass).length,total:results.length,results};
}
if(typeof module!=="undefined")module.exports={run};
