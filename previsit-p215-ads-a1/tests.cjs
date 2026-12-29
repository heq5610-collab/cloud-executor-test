"use strict";
// 假设数据仅验证判断分支，不代表发生过任何展示或举报。
function runTests(compareAd) {
  const at=h=>"2026-12-29T"+h+":00+08:00";
  const common={idType:"AD_ID",platform:"P1",account:"U1",adId:"AD1",checked:true};
  const first={...common,kind:"AD_IMPRESSION",liveDisplay:true,evidence:"F1",event:"E1",advertiser:"S1",creative:"C1",destination:"D1",shownAt:at("09:00")};
  const rc={...common,kind:"AD_PLATFORM_RECEIPT",ticket:"R1",receiptAt:at("10:00")};
  const second={...first,evidence:"F2",event:"E2",shownAt:at("14:01")};
  const stop={action:"STOP_THIS_AD",actionChecked:true,scopeChecked:true,revoked:false,resumedAt:null,stopStillApplicable:true,effectiveAt:at("14:00")};
  const observed="OBSERVED_AFTER_RECEIPT_REVIEW";
  const fixtures=[
    ["incomplete","INCOMPLETE",{},null],
    ["no-ticket","NO_AD_RECEIPT",{},{ticket:"未知"}],
    ["blackcat","NO_AD_RECEIPT",{},{kind:"CONSUMER_COMPLAINT"}],
    ["payment","NO_AD_RECEIPT",{},{kind:"PAYMENT_DISPUTE"}],
    ["admin","NO_AD_RECEIPT",{},{kind:"ADMIN_SUBMISSION"}],
    ["unchecked","NO_AD_RECEIPT",{},{checked:false}],
    ["two-indexes","NO_IMPRESSION_PAIR",{kind:"INDEX"},{},{kind:"INDEX"}],
    ["old-recording","NO_IMPRESSION_PAIR",{},{},{liveDisplay:false}],
    ["duplicate-event","DUPLICATE",{},{},{event:"E1"}],
    ["duplicate-file","DUPLICATE",{},{},{evidence:"F1"}],
    ["video-id","WRONG_ID_TYPE",{idType:"VIDEO_ID"}],
    ["unknown-id","MISSING_adId",{adId:"UNKNOWN"},{adId:"UNKNOWN"},{adId:"UNKNOWN"}],
    ["zero-id","MISSING_adId",{adId:"0"},{adId:"0"},{adId:"0"}],
    ["changed-platform","DIFFERENT_platform",{},{platform:"P2"}],
    ["changed-account","DIFFERENT_account",{},{},{account:"U2"}],
    ["changed-ad","DIFFERENT_adId",{},{adId:"AD2"}],
    ["changed-brand-owner","DIFFERENT_advertiser",{},{},{advertiser:"S2"}],
    ["changed-art","DIFFERENT_creative",{},{},{creative:"C2"}],
    ["changed-target","DIFFERENT_destination",{},{},{destination:"D2"}],
    ["receipt-conflict","RECEIPT_CONFLICT_creative",{},{creative:"C2"}],
    ["missing-target","MISSING_destination",{destination:null}],
    ["index-time","TIMELINE_UNPROVEN",{shownAt:null,publishedAt:first.shownAt}],
    ["bad-date","TIMELINE_UNPROVEN",{shownAt:"2026-02-30T01:00:00+08:00"}],
    ["bad-zone","TIMELINE_UNPROVEN",{},{receiptAt:"2026-12-29T10:00:00Z"}],
    ["same-second-1","TIMELINE_UNPROVEN",{shownAt:rc.receiptAt}],
    ["same-second-2","TIMELINE_UNPROVEN",{},{},{shownAt:rc.receiptAt}],
    ["before-receipt","TIMELINE_UNPROVEN",{},{},{shownAt:at("09:30")}],
    ["after-receipt",observed],
    ["limited",observed,{},{...stop,action:"LIMIT"}],
    ["before-stop",observed,{},stop,{shownAt:at("13:00")}],
    ["equal-stop",observed,{},stop,{shownAt:at("14:00")}],
    ["out-of-scope",observed,{},{...stop,scopeChecked:false}],
    ["revoked",observed,{},{...stop,revoked:true}],
    ["resumed",observed,{},{...stop,resumedAt:at("14:00")}],
    ["scope-unknown",observed,{},{...stop,stopStillApplicable:null}],
    ["pending-id","MISSING_adId",{adId:"待核实"},{adId:"待核实"},{adId:"待核实"}],
    ["no-advertiser","MISSING_advertiser",{advertiser:"未提供"},{},{advertiser:"未提供"}],
    ["missing-advertiser","MISSING_advertiser",{advertiser:"缺失"},{},{advertiser:"缺失"}],
    ["fullwidth-na","MISSING_creative",{creative:"Ｎ／Ａ"},{},{creative:"Ｎ／Ａ"}],
    ["zwsp-id","MISSING_account",{account:"\u200b"},{account:"\u200b"},{account:"\u200b"}],
    ["zwsp-event","NO_IMPRESSION_PAIR",{},{},{event:"E1\u200b"}],
    ["fw-file","NO_IMPRESSION_PAIR",{},{},{evidence:"Ｆ１"}],
    ["template-id","MISSING_adId",{adId:"NOT_PROVIDED"},{adId:"NOT_PROVIDED"},{adId:"NOT_PROVIDED"}],
    ["after-stated-stop","OBSERVED_AFTER_STATED_STOP_REVIEW",{},stop]
  ];
  const result={tests:fixtures.length,pass:0,byStatus:{}};
  for (const [name,want,a,b,c] of fixtures) {
    const actual=compareAd({...first,...a},b===null?null:{...rc,...b},{...second,...c});
    const status=want.startsWith("OBSERVED")?"REVIEW":/^(DIFFERENT|RECEIPT_CONFLICT)/.test(want)?"MISMATCH":"INSUFFICIENT";
    if (actual.code!==want || actual.status!==status || actual.violation!=="UNKNOWN" ||
      actual.continuousBuying!=="UNKNOWN" || actual.spend!==null) throw Error(name+" "+JSON.stringify(actual));
    result.pass++;
    result.byStatus[actual.status]=(result.byStatus[actual.status]||0)+1;
  }
  return result;
}
if (typeof module!=="undefined") {
  module.exports=runTests;
  if (require.main===module) console.log(runTests(require("./compare-ad.cjs")));
}
