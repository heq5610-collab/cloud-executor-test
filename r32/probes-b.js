"use strict";
module.exports=function test(deps){
 const {ocr,resolve,frozen,parse,check}=deps;
 const root="Contract party: Fen Mill Ltd\nPayee: San Pal Associates\nOrder ID: O-75\nReview date: 2026-12-09\nFee: handling charge\nPayment method: card\n";
 const a="Written mandate 1\nMandate ID: MA-1\nGrantor: Fen Mill Ltd\nAgent: San Pal Associates\nOrder ID: O-75\nFee: handling charge\nStart: 2026-11-05\nEnd: 2026-12-31\nRevocation status: Not revoked\nSeen: 2026-11-10\nTiming: shown before payment\n";
 const b=a.replace("mandate 1","mandate 2").replace("MA-1","MA-2").replace("11-05","11-20").replace("11-10","11-22");
 const old=a.replace("San Pal Associates","Ice Palace Ltd"),rev=old.replace("Revocation status: Not revoked","Revoked: 2026-11-19");
 const renew=b+"Renews mandate ID: MA-1\n";
 const cases=[
 ["clearly-new",old+b+"Replaces: MA-1",true],
 ["no-pointer",old+b,false],
 ["review-only",a.replace("before payment","before review"),false],
 ["renewal",rev+renew,true],
 ["same-day",rev.replace("11-19","11-20")+renew,false],
 ["dropped-name",rev+renew.replace("Agent: San Pal Associates","Agent: blank"),false],
 ["unknown-id",old+b+"Replaces: missing",false],
 ["conflicting-copy",a+old,false],
 ["mixed-pre",a+"Shown after payment",false],
 ["postdated-status",a.replace("Not revoked","Not revoked as of 2026-12-10"),false],
 ["unrelated",a+"[Document 2] Rate card\nAgent: Ice Palace Ltd",true],
 ["denial",a+"Authority: Agent is not authorized to collect",false],
 ["other-order",old+b.replace("O-75","O-76")+"Replaces: MA-1",false],
 ["same-id-splice",a.replace("Agent: San Pal Associates","")+a.replace("Grantor: Fen Mill Ltd",""),false],
 ["duplicate",a+a.replace("mandate 1","mandate 2"),true],
 ["misplaced-caption",a.replace("Timing: shown before payment","[Document 2] Rate card\nTiming: shown before payment"),false],
 ["competing-incomplete",a+old.replace("Grantor: Fen Mill Ltd",""),false],
 ["unknown-revocation",a.replace("Not revoked","unknown"),false]
 ];
 return cases.map(([name,t,expected])=>{
  let raw=root+t,r=ocr(raw,frozen(raw),parse,check,resolve);
  return {name,expected,proof:r.proof,reason:r.reason,cause:r.cause,warnings:r.warnings,pass:expected===(r.proof==="LINKED")&&!r.payment_clearance&&r.review_required};
 })
};