"use strict";
module.exports=({ocr,frozen,parse,check,resolve})=>{
 const t="Contract party: Ashbeam Designs\nPayee: Kestrel Arcade\nOrder ID: GM93\nFee: colour proofs\nPre-payment review date: 2026-08-21\nPayment channel: Card\nWritten mandate 1\nDocument ID: N52\nGrantor: Ashbeam Designs\nGrantor signature: Signed\nAgent: Kestrel Arcade\nOrder ID: GM93\nFee: colour proofs\nStart: 2026-07-01\nEnd: 2026-09-01\nSeen: 2026-07-02\nShown before payment: Yes\nStatus: Not revoked";
 return [
  ["positive",t,true],
  ["unsigned",t.replace("Signed","Not signed"),false],
  ["missing-party",t.replace("Grantor: Ashbeam Designs",""),false],
  ["no-local-time",t.replace("Shown before payment: Yes",""),false],
  ["late",t.replace("2026-07-02","2026-08-28"),false],
  ["negative",t.replace("Yes","No"),false],
  ["signature-is-not-a-grantor",t.replace("Grantor: Ashbeam Designs","").replace("Signed","Ashbeam Designs"),false]
 ].map(([name,src,yes])=>{const z=ocr(src,frozen(src),parse,check,resolve);return {name,pass:(z.proof==="LINKED")===yes&&z.review_required&&!z.payment_clearance,proof:z.proof}});
};