"use strict";
// 离线一次比较一张工单与两次展示。只使用同案脱敏别名，不采集、联网或发送。
// checked 由审阅人核对原件、来源和时间精度后填入，不能按标题自动设置。
function compareAd(before, receipt, after) {
  const out = (code, status="INSUFFICIENT") => ({
    status, code, continuousBuying:"UNKNOWN", violation:"UNKNOWN", spend:null
  });
  // 只接受同案事先分配的 ASCII 别名，原始账号或个人资料不作为入参。
  // 缺件用 null。禁止为占位文本分配别名。
  const valid = x => typeof x==="string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(x) &&
    !/^(?:unknown|unverified|unconfirmed|missing|pending|notprovided|none|undefined|null|nan|na|tbd|tbc|notsure|nil|0+)$/i.test(x.replace(/[_-]/g,""));
  const time = s => {
    if (typeof s!=="string" || !/^(?:20\d{2})-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(s)) return NaN;
    const t=Date.parse(s);
    return Number.isFinite(t) && new Date(t+28800000).toISOString().slice(0,19)===s.slice(0,19) ? t : NaN;
  };
  const all=[before,receipt,after], pair=[before,after];
  if (!all.every(x=>x && typeof x==="object")) return out("INCOMPLETE");
  if (receipt.kind!=="AD_PLATFORM_RECEIPT" || receipt.checked!==true || !valid(receipt.ticket)) return out("NO_AD_RECEIPT");
  if (!pair.every(x=>x.kind==="AD_IMPRESSION" && x.checked===true && x.liveDisplay===true &&
      valid(x.evidence) && valid(x.event))) return out("NO_IMPRESSION_PAIR");
  if (before.event===after.event || before.evidence===after.evidence) return out("DUPLICATE");
  if (!all.every(x=>x.idType==="AD_ID")) return out("WRONG_ID_TYPE");
  for (const key of ["platform","account","adId","advertiser","creative","destination"]) {
    const rows=["platform","account","adId"].includes(key) ? all : pair;
    if (!rows.every(x=>valid(x[key]))) return out("MISSING_"+key);
    if (rows.some(x=>x[key]!==before[key])) return out("DIFFERENT_"+key,"MISMATCH");
    if (rows===pair && receipt[key]!=null) {
      if (!valid(receipt[key])) return out("MISSING_"+key);
      if (receipt[key]!==before[key]) return out("RECEIPT_CONFLICT_"+key,"MISMATCH");
    }
  }
  const a=time(before.shownAt), b=time(receipt.receiptAt), c=time(after.shownAt);
  if (![a,b,c].every(Number.isFinite) || !(a<b && b<c)) return out("TIMELINE_UNPROVEN");
  if (receipt.action==="STOP_THIS_AD" && receipt.actionChecked===true && receipt.scopeChecked===true &&
      receipt.revoked===false && receipt.resumedAt===null && receipt.stopStillApplicable===true) {
    const t=time(receipt.effectiveAt);
    if (Number.isFinite(t) && b<=t && t<c) return out("OBSERVED_AFTER_STATED_STOP_REVIEW","REVIEW");
  }
  return out("OBSERVED_AFTER_RECEIPT_REVIEW","REVIEW");
}
if (typeof module!=="undefined") module.exports=compareAd;
