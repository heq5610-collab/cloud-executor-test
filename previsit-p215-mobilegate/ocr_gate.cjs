// OCR text adapter, not an OCR engine. Input must be a screenshot text extract, not arbitrary chat.
function parseOcr(text,thread="OCR_UNBOUND"){
 const raw=String(text||"").normalize("NFKC");
 const parts=raw.split(/[;；\n]+/).map(s=>s.trim()).filter(Boolean);
 const ui=/(首充大礼包|首充特惠|玫瑰充值|充值钻石|免费聊天次数已用完|钻石不足|可免费体验\s*\d)/.test(raw);
 if(!ui)return {quality:"INSUFFICIENT_CONTEXT",events:[{thread,role:"UNKNOWN",provenance:"OCR_TEXT",readable:false}],offers:[],discounts:[],balance:null};
 const events=[],offers=[],discounts=[];
 const make=e=>({thread,role:"UI",provenance:"OCR_TEXT",readable:true,...e});
 for(const line of parts){
   if(/立减|优惠券/.test(line)){const d=line.match(/(?:立减|优惠券)\s*(\d+(?:\.\d{1,2})?)\s*元/);if(d)discounts.push(Number(d[1]));continue}
   if(/余额/.test(line))continue;
   const token=line.match(/^(\d+)(?:\s*\+\s*(\d+))?\s*(玫瑰|钻石)\s*(?:[¥￥]\s*)?(\d+(?:\.\d{1,2})?)\s*(元)?$/);
   if(token&&(token[5]||/[¥￥]/.test(line))){const offer={quantity:Number(token[1]),bonus:token[2]?Number(token[2]):null,tokenUnit:token[3],priceCny:Number(token[4]),bonusInclusion:"UNKNOWN"};offers.push(offer);events.push(make({amountKind:"PRICE",amount:offer.priceCny,unit:"CNY"}));continue}
   if(/^\s*[¥￥]\s*\d+(?:\.\d{1,2})?\s*$/.test(line)){const amount=Number(line.replace(/[¥￥\s]/g,""));events.push(make({amountKind:"PRICE",amount,unit:"CNY"}));}
 }
 const balanceMatch=raw.match(/余额\s*[:：]?\s*(\d+)\s*(玫瑰|钻石)/)||raw.match(/(?:^|;)\s*(\d+)\s*;\s*(钻石|玫瑰)余额/);
 const balance=balanceMatch?{value:Number(balanceMatch[1]),unit:balanceMatch[2],origin:"UNKNOWN"}:null;
 if(balance)events.push(make({amountKind:"BALANCE",amount:balance.value,unit:balance.unit}));
 const freeVideo=raw.match(/可免费体验\s*(\d+(?:\.\d+)?)\s*分钟/);
 if(freeVideo)events.push(make({freeOption:"免费体验"+freeVideo[1]+"分钟"}));
 if(/免费领钻石/.test(raw))events.push(make({freeOption:"免费领钻石，条件未验证"}));
 if(/免费聊天次数已用完|钻石不足/.test(raw))events.push(make({gate:"PRODUCT",marketing:/别错过缘分/.test(raw)}));
 if(/首充|充值/.test(raw))events.push(make({marketing:/首充|别错过缘分/.test(raw)}));
 if(events.length===0)events.push(make({}));
 return {quality:"PARTIAL_UI",events,offers,discounts,balance,payment:"UNKNOWN",merchant:"UNKNOWN",speakerAttribution:"UNKNOWN",privateCondition:"UNKNOWN"};
}
if(typeof module!=="undefined")module.exports={parseOcr};
