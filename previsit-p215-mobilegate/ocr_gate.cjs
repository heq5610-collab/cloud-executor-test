// Conservative text entry adapter. Uses OCR text only; no image OCR engine included.
function parseOcr(text,thread="OCR_UNBOUND"){
 const raw=String(text||"").normalize("NFKC");
 const explicitPrice=[...raw.matchAll(/(?:¥|￥)\s*(\d+(?:\.\d{1,2})?)/g)].map(x=>Number(x[1]));
 const ui=/(首充|充值|会员)/.test(raw)&&/(微信支付|支付宝|确认支付|立即充值|首充特惠)/.test(raw);
 const reliable=ui&&explicitPrice.length>0;
 if(!reliable)return {quality:"INSUFFICIENT_PRICE_CONTEXT",events:[{thread,role:"UNKNOWN",provenance:"OCR_TEXT",readable:false}],unverifiedPriceCandidates:explicitPrice};
 const events=explicitPrice.map(amount=>({thread,role:"UI",provenance:"OCR_TEXT",readable:true,amountKind:"PRICE",amount,unit:"CNY",marketing:/首充|特惠/.test(raw)}));
 return {quality:"PARTIAL_PRICE_ONLY",events,unverifiedPriceCandidates:[],tokenMapping:"UNKNOWN",payment:"UNKNOWN",merchant:"UNKNOWN",speakerAttribution:"UNKNOWN",privateCondition:"UNKNOWN"};
}
if(typeof module!=="undefined")module.exports={parseOcr};
