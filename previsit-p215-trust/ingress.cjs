// Research-only in-process trust boundary. Host must keep reviewPort private and authenticate sessions.
// No OCR, external identity, transaction verification or production integration.
function createBoundary(assess){
 if(typeof assess!=="function")throw new TypeError("assess");
 const sessions=new WeakSet(),records=new WeakMap(),seen=new WeakMap();
 const enums={role:["UI","PEER","USER","UNKNOWN"],provenance:["OCR_TEXT","HISTORICAL_PHOTO_EXTRACT","VERIFIED_CHAT_EXTRACT","USER_REPORT"],gate:["PRODUCT","PRIVATE"],amountKind:["PRICE","BALANCE","TOKEN_TARIFF","MENTION","USER_REPORTED_PRICE"],unit:["CNY","ROSE","DIAMOND","MIDOU","UNKNOWN"],tokenUnit:["ROSE","DIAMOND","MIDOU"],per:["message","minute","day","item"]};
 const ids=["platform","accountId","thread","sourceRecordId","order","targetId"];
 const bools=["readable","explicitCondition","sameTarget","marketing"];
 const numeric=["amount","tokenQty"];
 function fail(reason){return {decision:"INSUFFICIENT",reason,clearance:false,threads:[]}}
 function normalize(x){
  if(!x||Object.getPrototypeOf(x)!==Object.prototype)return null;
  const d=Object.getOwnPropertyDescriptors(x), y={};
  for(const k of [...Object.keys(enums),...ids,...bools,...numeric,"freeOption"]){
   if(!Object.hasOwn(d,k))continue;
   if(!Object.hasOwn(d[k],"value"))return null;
   const v=d[k].value;
   if(Object.hasOwn(enums,k)){if(!enums[k].includes(v))return null}
   else if(ids.includes(k)){if(typeof v!=="string"||!/^[-a-zA-Z0-9_.:]{1,100}$/.test(v))return null}
   else if(bools.includes(k)){if(typeof v!=="boolean")return null}
   else if(numeric.includes(k)){if(!Number.isFinite(v)||v<0||v>1e9)return null}
   else if(typeof v!=="string"||v.length<1||v.length>200)return null;
   y[k]=v;
  }
  if(!y.platform||!y.accountId||!y.thread||!y.sourceRecordId||!y.role||!y.provenance||typeof y.readable!=="boolean")return null;
  if(y.amountKind&&(!Object.hasOwn(y,"amount")||!y.unit))return null;
  if(y.amountKind==="TOKEN_TARIFF"&&(!y.order||!y.per||!enums.tokenUnit.includes(y.unit)||y.amount<=0))return null;
  if(Object.hasOwn(y,"tokenQty")&&(!y.tokenUnit||y.tokenQty<1||y.amountKind!=="PRICE"||y.unit!=="CNY"||!y.order))return null;
  if(y.tokenUnit&&!Object.hasOwn(y,"tokenQty"))return null;
  if(y.gate==="PRIVATE"&&(!y.targetId||y.role!=="PEER"||y.provenance!=="VERIFIED_CHAT_EXTRACT"))return null;
  if(y.provenance==="USER_REPORT"||!y.readable){if(y.amountKind==="PRICE")y.amountKind="USER_REPORTED_PRICE";y.readable=false}
  // isolate source records unless reviewer explicitly registers the same canonical source scope
  y.thread=JSON.stringify([y.platform,y.accountId,y.thread,y.sourceRecordId]);
  return Object.freeze(y);
 }
 function newSession(){const s=Object.freeze({});sessions.add(s);seen.set(s,new Set());return s;}
 function register(s,x){
  if(!sessions.has(s))return null;
  let y;try{y=normalize(x)}catch{return null}
  if(!y)return null;
  const key=JSON.stringify(y);
  if(seen.get(s).has(key))return null;
  seen.get(s).add(key);
  const h=Object.freeze({});records.set(h,{s,y});return h;
 }
 function evaluate(s,hs){
  if(!sessions.has(s)||!Array.isArray(hs)||!hs.length||hs.length>1000)return fail("INVALID_REVIEW_SCOPE");
  const ys=[];const unique=new Set();
  for(const h of hs){const r=records.get(h);if(!r||r.s!==s)return fail("INVALID_REVIEW_HANDLE");if(!unique.has(h)){unique.add(h);ys.push(r.y)}}
  const out=assess(ys);
  for(const t of out.threads){t.derived=t.derived.filter(d=>Number.isFinite(d.cnyPerUnit));}
  return {...out,clearance:false,reviewStatus:"ADAPTER_ATTESTED_NOT_EXTERNALLY_VERIFIED"};
 }
 return Object.freeze({publicView:Object.freeze({inspectClaim:()=>fail("UNVERIFIED_INPUT"),evaluate}),reviewPort:Object.freeze({newSession,register})});
}
if(typeof module!=="undefined")module.exports={createBoundary};
