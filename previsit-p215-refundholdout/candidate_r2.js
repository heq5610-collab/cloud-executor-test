// P21.5 isolated prototype; no network, no image bytes, no production integration.
function extractIndex(text) {
 const norm=text.normalize("NFKC");
 const heading=norm.split("\n").find(x=>/^[\s]*<.*\d/.test(x))||"";
 const id=heading.match(/\b1\s*7\d{9}\b/);
 const times=[...norm.matchAll(/\b(20\d{2})-(\d{2})-(\d{2}) (\d{2}:\d{2}:\d{2})\b/g)].map(m=>m[0]);
 return {id:id?id[0].replace(/\s/g,""):null,timestamps:[...new Set(times)],officialClosure:null,refund:null,merchant:null,source:"LIBRARY_EXTRACTED_TEXT_NOT_PIXELS"};
}
// Post-reveal correction, research only. No order linkage is inferred from equal amounts.
function classify(events) {
 const out={closure:"UNKNOWN",refund:"UNKNOWN",amount:null,merchant:"UNKNOWN"};
 let receipt=null, claim="UNKNOWN";
 for(const e of events){
 const s=e.text.normalize("NFKC");
 if(e.role==="platform_status"){
 if(/终止继续投诉|不再继续投诉|投诉人(?:主动)?撤回投诉/.test(s))out.closure="WITHDRAWN";
 else if(/投诉已得到解决|投诉已解决/.test(s))out.closure="RESOLVED_REPORTED";
 else if(/处理中|待处理|等待处理|审核通过/.test(s))out.closure="OPEN";
 }
 if(e.role==="consumer"){
  if(/没有得到解决|未解决/.test(s))out.consumerUnresolved=true;
  if(e.orderMatched===false||/另一次.*(?:第二笔|不是这个投诉)|不是这个投诉中的那一笔/.test(s))continue;
  const clauses=s.split(/[，。；;！？\n,]/);
  for(let c of clauses){
   if(/(?:承诺|要求|希望|预计|等待|如果|答应|之后|才).*(?:到账|退款)/.test(c))continue;
   if(/不是(?:没|没有|未)收到退款/.test(c)){claim="CLAIMED_RECEIVED";continue;}
   if(/不是退款到账/.test(c))continue;
   const neg=/(?:没|没有|未|并未|尚未|还没|还没有)收到退款|退款.*(?:未到账|没有到账|没到账|未收到|没有收到)|(?:这笔|本笔|本次退款).*(?:未到账|没有到账)|退款也没有到账/.test(c);
   if(neg){claim="CLAIMED_NOT_RECEIVED";continue;}
   if(/退款.*(?:已到账|已经到账|到账了|到账)|收到退款|已退到/.test(c) && !/(?:未|没|尚未|等待|预计|假如|要求|如果).*(?:到账|退款)/.test(c))claim="CLAIMED_RECEIVED";
   else if(/退款/.test(s)&&/^(?:钱)?(?:还)?(?:未到账|没有到账|没到账|还没到账)$/.test(c.trim()))claim="CLAIMED_NOT_RECEIVED";
  }
 }
 if(e.role==="payment_receipt"&&e.orderMatched===true&&e.verified===true){
  const actual=/(?:实际到账|已到账|已经到账)/.test(s);
  const blocked=/未到账|没有到账|退款失败|退款处理中|等待(?:银行)?实际入账|等待到账|待到账|预计到账|预计.*到账/.test(s);
  const m=s.match(/退款金额[:：]?\s*(?:人民币|CNY|[¥￥])?\s*(\d+(?:\.\d{1,2})?)|退款\s*(?:人民币|CNY|[¥￥])?\s*(\d+(?:\.\d{1,2})?)\s*元/);
  if(actual&&!blocked&&m&&( /退款成功|退款已到账|退款金额/.test(s) ))receipt=Number(m[1]??m[2]);
 }
 }
 if(receipt!==null){out.refund="VERIFIED_RECEIVED";out.amount=receipt;if(claim==="CLAIMED_NOT_RECEIVED")out.conflict="REVIEW_CLAIM_VS_RECEIPT";}
 else out.refund=claim;
 return out;
}
