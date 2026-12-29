// Research-only structured input gate; not OCR, not legal determination.
const KNOWN_ROLES=new Set(["UI","PEER","USER","UNKNOWN"]);
const VALID_KINDS=new Set(["PRICE","BALANCE","TOKEN_TARIFF","MENTION","USER_REPORTED_PRICE"]);
function assess(events){
  if(!Array.isArray(events)||events.length===0)return {decision:"INSUFFICIENT",clearance:false,threads:[]};
  const groups=new Map();
  for(const e of events){
    const key=typeof e.thread==="string"&&e.thread?e.thread:"UNBOUND:"+groups.size;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(e);
  }
  const threads=[...groups].map(([thread,es])=>{
    const reliable=e=>e.readable===true&&e.provenance!=="USER_REPORT"&&e.provenance!=="ASR_UNATTRIBUTED";
    const roles=es.map(e=>KNOWN_ROLES.has(e.role)?e.role:"UNKNOWN");
    const quotes=es.filter(e=>VALID_KINDS.has(e.amountKind)&&Number.isFinite(e.amount)&&e.amount>=0).map(e=>({kind:e.amountKind,value:e.amount,unit:e.unit||"UNKNOWN",source:e.provenance,readable:e.readable===true}));
    const uiGate=es.some(e=>reliable(e)&&e.role==="UI"&&e.gate==="PRODUCT");
    const privateGate=es.some(e=>reliable(e)&&e.role==="PEER"&&e.gate==="PRIVATE"&&e.explicitCondition===true&&e.sameTarget===true);
    const marketing=es.some(e=>reliable(e)&&e.role==="UI"&&e.marketing===true);
    const freeOptions=es.filter(e=>reliable(e)&&e.role==="UI"&&e.freeOption).map(e=>({description:e.freeOption,verifiedUsable:false}));
    const tariffs=es.filter(e=>reliable(e)&&e.role==="UI"&&e.amountKind==="TOKEN_TARIFF"&&e.unit&&Number.isFinite(e.amount)&&e.amount>0&&e.per);
    const conversions=es.filter(e=>reliable(e)&&e.role==="UI"&&e.amountKind==="PRICE"&&typeof e.order==="string"&&e.order&&Number.isFinite(e.amount)&&e.amount>0&&Number.isFinite(e.tokenQty)&&e.tokenQty>0&&e.tokenUnit);
    const derived=tariffs.flatMap(t=>{const options=conversions.filter(c=>t.order&&t.order===c.order&&c.tokenUnit===t.unit);return options.length===1?[{order:t.order,cnyPerUnit:t.amount*options[0].amount/options[0].tokenQty,per:t.per,nominalOnly:true}]:[]});
    const decision=privateGate?"PAUSE_PRIVATE_CONDITION":uiGate?"REVIEW_PRODUCT_COST":marketing?"REVIEW_MARKETING": "INSUFFICIENT";
    return {thread,roles,decision,uiGate,privateGate,marketing,quotes,freeOptions,derived,merchant:"UNKNOWN",actualPayment:"UNKNOWN",refund:"UNKNOWN",beneficiary:"UNKNOWN",clearance:false};
  });
  return {decision:threads.length===1?threads[0].decision:"KEEP_THREADS_SEPARATE",clearance:false,threads};
}
if(typeof module!=="undefined")module.exports={assess};
