// Offline secondary-character audit. Input private, never commit the files or text.
// Primary and secondary must originate from one immutable asset, provided by caller.
// Matching only anchors a time candidate. Neither source authenticates a transaction.
function chronology9(full,second,sameAsset){
  const empty=why=>({why,time:null,keyMode:null,refundCredit:"UNKNOWN",payment:"UNKNOWN",reason:"UNKNOWN"});
  if(sameAsset!==true||typeof full!=="string"||typeof second!=="string"||!full||!second||full.length>32000||second.length>32000)return empty("SOURCE");
  const a=full.normalize("NFKC"),rows=second.normalize("NFKC").split(/[\r\n]+/).map(s=>s.trim()).filter(Boolean);
  const id=a.match(/^投诉编号[:#]\s*(\d{11})(?!\d)/);
  if(!id||(a.match(/投诉编号/g)||[]).length!==1||!/审核通过.*商家处理中.*确认完成.*(?:评分|评价)/s.test(a))return empty("NO_ANCHOR");
  const codes=rows.slice(0,4).map(l=>l.match(/[:#]\s*(\d{11}|\d[ \t]\d{10})(?!\d)/)).filter(Boolean);
  if(codes.length!==1||codes[0][1].replace(/[ \t]/g,"")!==id[1])return empty("KEY");
  if(rows.some(l=>Array.from(l.matchAll(/(?:^|[^\d])(\d{11}|\d[ \t]\d{10})(?!\d)/g),m=>m[1].replace(/[ \t]/g,"")).some(v=>v!==id[1])))return empty("SECOND_KEY");
  const stamps=rows.filter(l=>/^20\d{2}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(l));
  if(stamps.length<4)return empty("INCOMPLETE");
  if(stamps.some((t,i)=>{const iso=t.replace(" ","T")+"Z";return !Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,19)!==iso.slice(0,19)||i>0&&t<stamps[i-1]}))return empty("INVALID_ORDER");
  const t=stamps.at(-1);
  if(stamps.at(-2)!==t||stamps.at(-3)===t||!stamps.slice(0,-2).some((x,i)=>i>0&&x===stamps[i-1]))return empty("NO_FINAL_PAIR");
  const segment=a.split("确认完成").slice(1).join("").split(/评分|评价/)[0];
  if(Array.from(segment.matchAll(/20\d\d-\d\d-\d\d \d\d:\d\d:\d\d/g),m=>m[0]).some(v=>v!==t))return empty("CONFLICT");
  return {...empty("CANDIDATE_ONLY"),time:t,keyMode:/[ \t]/.test(codes[0][1])?"GROUPED_REVIEW":"EXACT",needsReview:true};
}
function numbers9(indexed,chars){
  // Alert only on unmapped digit runs, never infer missing denomination or reinterpret them as paid.
  const tokens=t=>t.match(/(?<!\d)\d{4,5}(?!\d)/g)||[];
  if(!/充值|钻石|玫瑰/.test(indexed)||/投诉编号/.test(indexed))return [];
  return Array.from(new Set(tokens(chars).filter(n=>!tokens(indexed).includes(n))));
}
if(typeof module!=="undefined")module.exports={chronology9,numbers9};
