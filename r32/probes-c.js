"use strict";
module.exports=({ocr,frozen,parse,check,resolve})=>{
 const x="合同方：霁泉测绘工作室\n收款方：童宇商行\n订单号：N-3078\n费用：排版费\n复核日：2026-12-08\n支付渠道：转账\n";
 const a="书面授权书 1\n授权书编号：D-1\n授权方：霁泉测绘工作室\n代收方：童宇商行\n订单号：N-3078\n费用：排版费\n生效日：2026-09-08\n到期日：2026-12-30\n出示日：2026-11-22\n付款前已展示：是\n撤销状态：未撤销\n";
 const b=a.replace("授权书 1","授权书 2").replace("D-1","D-2").replace("童宇商行","乐晖商行");
 const other=b.replace("N-3078","N-3778"),foreign=b.replace("排版费","材料费");
 const tests=[
 ["separate-fee",a+foreign,true],["same-id-other-fee",a+foreign.replace("D-2","D-1"),false],
 ["overlapping-fee",a+b.replace("排版费","排版费及修订费"),false],
 ["all-fees",a+b.replace("排版费","全部费用"),false],
 ["expired-different-id",a+b.replace("12-30","11-28"),true],
 ["same-id-expired",a+b.replace("D-2","D-1").replace("12-30","11-28"),false],
 ["expiry-at-cutoff",a+b.replace("12-30","12-08"),false],
 ["false-pre",a.replace("展示：是","展示：否"),false],
 ["conflict-different-id",a+b,false],
 ["unknown-order",a+b.replace("N-3078","未知"),false],
 ["other-order",other+a,true],
 ["other-order-referenced",other+a+"替换授权书编号：D-2",false],
 ["same-id-other-order",other.replace("D-2","D-1")+a,false],
 ["unknown-id",a+other.replace("授权书编号：D-2",""),false],
 ["incomplete-anchor",a.replace("代收方：童宇商行","")+other.replace("乐晖商行","童宇商行"),false],
 ["pre-missing",a.replace("付款前已展示：是","")+foreign,false],
 ["review-before-visibility",a.replace("11-22","12-12")+foreign,false]
 ];
 return tests.map(([name,t,want])=>{let r=ocr(x+t,frozen(x+t),parse,check,resolve);
 return {name,want,got:r.proof,pass:want===(r.proof==="LINKED")&&r.review_required&&!r.payment_clearance};});
};