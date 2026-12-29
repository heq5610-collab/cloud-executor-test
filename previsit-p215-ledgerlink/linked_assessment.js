// Never promote raw receipt text to a settled amount. Pass authenticated structured observations separately.
function linkedAssessment(target,events,observations){
 const plain=semanticR3(events.filter(e=>e.role!=="payment_receipt"));
 const ledger=reconcileRefunds(target,observations);
 const out={closure:plain.closure,consumerClaim:plain.refund,merchant:"UNKNOWN",funds:ledger,rawReceiptCount:events.filter(e=>e.role==="payment_receipt").length};
 if(ledger.status==="CONFLICT")out.refund="UNKNOWN";
 else if(ledger.status==="CREDIT_OBSERVED")out.refund="VERIFIED_RECEIVED";
 else out.refund=plain.refund;
 out.amount=ledger.status==="CREDIT_OBSERVED"?ledger.creditedFen/100:null;
 return out;
}
