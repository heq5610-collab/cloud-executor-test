// Research-only structured input gate; not OCR, not legal determination.
const KNOWN_ROLES=new Set(["UI","PEER","USER","UNKNOWN"]);
const TRUSTED_PROVENANCE=new Set(["OCR_TEXT","HISTORICAL_PHOTO_EXTRACT","VERIFIED_CHAT_EXTRACT"]);
const VALID_KINDS=new Set(["PRICE","BALANCE","TOKEN_TARIFF","MENTION","USER_REPORTED_PRICE"]);
function assess(events){
  if(!Array.isArray(events)||events.length===0)return {decision:"INSUFFICIENT",clearance:false,threads:[]};
  const groups=new Map();
  for(const e of events){
    if(!e||typeof e!=="object"||Array.isArray(e))continue;
    const key=typeof e.thread==="string"&&e.thread?e.thread:Symbol("UNBOUND");
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(e);
  }
  if(groups.size===0)return {decision:"INSUFFICIENT",clearance:false,threads:[]};
  const threads=[...groups].map(([key,es],index)=>{
    const thread=typeof key==="symbol"?"UNBOUND:"+index:key;
    const reliable=e=>e.readable===true&&TRUSTED_PROVENANCE.has(e.provenance);
    const roles=es.map(e=>KNOWN_ROLES.has(e.role)?e.role:"UNKNOWN");
    const quotes=es.filter(e=>VALID_KINDS.has(e.amountKind)&&Number.isFinite(e.amount)&&e.amount>=0).map(e=>({kind:e.amountKind,value:e.amount,unit:e.unit||"UNKNOWN",source:e.provenance,readable:e.readable===true}));
    const uiGate=es.some(e=>reliable(e)&&e.role==="UI"&&e.gate==="PRODUCT");
    const privateGate=es.some(e=>reliable(e)&&e.role==="PEER"&&e.provenance==="VERIFIED_CHAT_EXTRACT"&&e.gate==="PRIVATE"&&e.explicitCondition===true&&e.sameTarget===true);
    const marketing=es.some(e=>reliable(e)&&e.role==="UI"&&e.marketing===true);
    const freeOptions=es.filter(e=>reliable(e)&&e.role==="UI"&&e.freeOption).map(e=>({description:e.freeOption,verifiedUsable:false}));
    const tariffs=es.filter(e=>reliable(e)&&e.role==="UI"&&e.amountKind==="TOKEN_TARIFF"&&e.unit&&Number.isFinite(e.amount)&&e.amount>0&&e.per);
    const conversions=es.filter(e=>reliable(e)&&e.role==="UI"&&e.amountKind==="PRICE"&&e.unit==="CNY"&&typeof e.order==="string"&&e.order&&Number.isFinite(e.amount)&&e.amount>0&&Number.isFinite(e.tokenQty)&&e.tokenQty>0&&e.tokenUnit);
    const derived=tariffs.flatMap(t=>{const options=conversions.filter(c=>t.order&&t.order===c.order&&c.tokenUnit===t.unit);return options.length===1?[{order:t.order,cnyPerUnit:t.amount*options[0].amount/options[0].tokenQty,per:t.per,nominalOnly:true}]:[]});
    const decision=privateGate?"PAUSE_PRIVATE_CONDITION":uiGate?"REVIEW_PRODUCT_COST":marketing?"REVIEW_MARKETING": "INSUFFICIENT";
    return {thread,roles,decision,uiGate,privateGate,marketing,quotes,freeOptions,derived,merchant:"UNKNOWN",actualPayment:"UNKNOWN",refund:"UNKNOWN",beneficiary:"UNKNOWN",clearance:false};
  });
  return {decision:threads.length===1?threads[0].decision:"KEEP_THREADS_SEPARATE",clearance:false,threads};
}
if(typeof module!=="undefined")module.exports={assess};
