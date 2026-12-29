// P21.5 isolated prototype; no network, no image bytes, no production integration.
function extractIndex(text) {
 const norm=text.normalize("NFKC");
 const heading=norm.split("\n").find(x=>/^[\s]*<.*\d/.test(x))||"";
 const id=heading.match(/\b1\s*7\d{9}\b/);
 const times=[...norm.matchAll(/\b(20\d{2})-(\d{2})-(\d{2}) (\d{2}:\d{2}:\d{2})\b/g)].map(m=>m[0]);
 return {id:id?id[0].replace(/\s/g,""):null,timestamps:[...new Set(times)],officialClosure:null,refund:null,merchant:null,source:"LIBRARY_EXTRACTED_TEXT_NOT_PIXELS"};
}
function classify(events) {
 const out={closure:"UNKNOWN",refund:"UNKNOWN",amount:null,merchant:"UNKNOWN"};
 for(const e of events){
 const s=e.text.normalize("NFKC");
 if(e.role==="platform_status"){
 if(/终止继续投诉|不再继续投诉|投诉人撤回投诉/.test(s))out.closure="WITHDRAWN";
 else if(/投诉已得到解决|投诉已解决/.test(s))out.closure="RESOLVED_REPORTED";
 else if(/商家处理中|仍在处理中|待处理|审核通过/.test(s))out.closure="OPEN";
 }
 if(e.role==="consumer" && /没有得到解决|未解决/.test(s))out.consumerUnresolved=true;
 if(e.role==="consumer" && /退款.*到账|收到.*退款|已退到/.test(s) && !/未到账|没有到账|未收到|没收到|没有收到|尚未|还没|等待|待到账|如果|之后|承诺|要求|希望|才|预计/.test(s))out.refund="CLAIMED_RECEIVED";
 if(e.role==="consumer" && /未到账|没有到账|未收到|没收到|没有收到|尚未到账|还没到账/.test(s))out.refund="CLAIMED_NOT_RECEIVED";
 if(e.role==="payment_receipt" && /退款成功|退款已到账/.test(s) && !/未到账|退款失败|退款处理中|等待到账|待到账|预计到账/.test(s) && /实际到账|已到账/.test(s) && e.orderMatched===true && e.verified===true){
 const m=s.match(/(?:退款金额[:：]?\s*[¥￥]?|退款\s*[¥￥]?|[¥￥])\s*(\d+(?:\.\d{1,2})?)/);
 if(m){out.refund="VERIFIED_RECEIVED";out.amount=Number(m[1]);}
 }
 }
 return out;
}
