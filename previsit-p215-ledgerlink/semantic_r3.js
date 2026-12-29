// P21.5 isolated prototype; no network, no image bytes, no production integration.
function extractIndex(text) {
 const norm=text.normalize("NFKC");
 const heading=norm.split("\n").find(x=>/^[\s]*<.*\d/.test(x))||"";
 const id=heading.match(/\b1\s*7\d{9}\b/);
 const times=[...norm.matchAll(/\b(20\d{2})-(\d{2})-(\d{2}) (\d{2}:\d{2}:\d{2})\b/g)].map(m=>m[0]);
 return {id:id?id[0].replace(/\s/g,""):null,timestamps:[...new Set(times)],officialClosure:null,refund:null,merchant:null,source:"LIBRARY_EXTRACTED_TEXT_NOT_PIXELS"};
}
// Post-reveal correction, research only. No order linkage is inferred from equal amounts.
// R3 post-reveal semantic prototype. It does not authenticate receipts.
// The strict structured ledger must be authoritative for amounts in real use.
function semanticR3(events) {
 const out={closure:"UNKNOWN",refund:"UNKNOWN",amount:null,merchant:"UNKNOWN"};
 const stamp=e=>{if(Number.isFinite(e.timeMs))return e.timeMs;if(e.observedAt){const t=Date.parse(e.observedAt);return Number.isFinite(t)?t:null;}const m=e.text.match(/(\d{1,2})月(\d{1,2})日/);return m?Number(m[1])*32+Number(m[2]):null;};
 const orderRole=role=>{const es=events.filter(e=>e.role===role);const times=es.map(stamp);return times.every(x=>x!==null)&&(!es.some(x=>x.observedAt||Number.isFinite(x.timeMs))||es.every(x=>x.observedAt||Number.isFinite(x.timeMs)))?es.slice().sort((a,b)=>stamp(a)-stamp(b)):es;};
 for(const e of orderRole("platform_status")){
 const s=e.text.normalize("NFKC");
 if(/终止继续投诉|不再继续投诉|投诉人(?:主动)?撤回投诉/.test(s))out.closure="WITHDRAWN";
 else if(/投诉已得到解决|投诉已解决/.test(s))out.closure="RESOLVED_REPORTED";
 else if(/处理中|待处理|等待处理|审核通过/.test(s))out.closure="OPEN";
 }
 let claim="UNKNOWN";
 for(const e of orderRole("consumer")){
 const s=e.text.normalize("NFKC");
 if(e.orderMatched===false||/另一次.*(?:第二笔|不是这个投诉)|不是这个投诉中的那一笔/.test(s))continue;
 for(const c of s.split(/[，。；;！？\n,]/)){
 if(/(?:承诺|要求|希望|预计|等待|如果|答应|之后|才|三天后|会到账|未确认到账|没有确认到账|没确认到账).*(?:到账|退款)|退款会到账/.test(c))continue;
 if(/不是(?:没|没有|未)收到退款/.test(c)){claim="CLAIMED_RECEIVED";continue;}
 if(/不是退款到账/.test(c))continue;
 if(/(?:没|没有|未|并未|尚未|还没|还没有)收到(?:本单)?退款|退款.*(?:未到账|没有到账|没到账|未收到|没有收到)|(?:这笔|本笔|本次退款).*(?:未到账|没有到账)|退款也没有到账/.test(c)){claim="CLAIMED_NOT_RECEIVED";continue;}
 if(/退款.*(?:已到账|已经到账|到账了|到账)|收到(?:本单)?退款|已退到/.test(c)&&!/(?:未|没|尚未|等待|预计|假如|要求|如果).*(?:到账|退款)/.test(c))claim="CLAIMED_RECEIVED";
 }
 }
 const receipts=events.filter(e=>e.role==="payment_receipt"&&e.orderMatched===true&&e.verified===true);
 let positive=[],negative=0;
 for(const e of receipts){
 const s=e.text.normalize("NFKC");
 if(/非投诉人账户|退给代付|第三人账户|美元|USD|冲正|资金已撤回/.test(s)||(e.currency&&e.currency!=="CNY")||(e.payerId&&e.beneficiaryId&&e.payerId!==e.beneficiaryId)){if(/冲正|资金已撤回/.test(s))negative++;continue;}
 if(/未到账|没有到账|退款失败|退款处理中|等待(?:银行)?实际入账|等待到账|待到账|预计.*到账/.test(s)){negative++;continue;}
 if(/实际到账|已到账|已经到账/.test(s)&&/退款/.test(s)){
 const m=s.match(/退款金额[:：]?\s*(?:人民币|CNY|[¥￥])?\s*(\d+(?:\.\d{1,2})?)|退款\s*(?:人民币|CNY|[¥￥])?\s*(\d+(?:\.\d{1,2})?)\s*元/);
 positive.push({amount:m?Number(m[1]??m[2]):null,id:e.refundId??null});
 }
 }
 if(positive.length&&negative){out.conflict="REVIEW_RECEIPT_CONFLICT";return out;}
 if(positive.length){
 out.refund="VERIFIED_RECEIVED";
 // Without complete identities, no total is asserted. Real amounts must use structured ledger.
 if(positive.length===1)out.amount=positive[0].amount;
 return out;
 }
 out.refund=claim;return out;
}
