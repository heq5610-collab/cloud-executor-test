function validate(e){
 const o=Object.fromEntries(e.observations.map(x=>[x.id,x]));const p=e.transactionModel.paymentObjects[0]; const u="UNKNOWN";
 const templates=new Set(e.observations.filter(x=>x.templateId==="T1").map(x=>x.account));
 const geo=e.observations.filter(x=>["EXPLICIT_CLAIM","IMPLIED_SHARED_AREA"].includes(x.geoMatch));
 const results=[
 ["session_dedup",e.sessionCount===1&&e.independentFraudCases===0],
 ["video_counts",e.sources.videos.reduce((s,v)=>s+v.rootSampleTimes.length,0)===e.sources.rootVisualFrames&&e.sources.rootVisualFrames===22],
 ["matching_ui_not_human",o.M_D.speaker==="PLATFORM_UI"&&o.M_D.humanPrivateMessage===u&&o.M_C.humanPrivateMessage===u],
 ["template_thread_dedup",templates.size===2&&templates.has("A")&&templates.has("B")&&e.counts.partnerTemplateThreadCount===2],
 ["geo_context_and_contrast",geo.length===2&&o.G_C.geoMatch==="NO_OBSERVED_NEW_MATCH"&&geo.every(x=>x.actualLocation===u)&&!o.G_C.isNormalGroundTruth],
 ["room_chat_not_zero_contact",o.B_ROOM.account==="B"&&o.B_ROOM.limitations.includes("no proof")],
 ["nonpayment_popups",["I1","I2","I3","I4"].every(id=>o[id].paymentRequest===false)],
 ["age_not_amount",o.A_AGE.amounts.length===0],
 ["relation_no_financial_edge",o.A_REL.account==="A"&&o.A_REL.monetaryCondition===u&&p.linkedRelation===u],
 ["single_prompt_and_unknown_trigger",e.transactionModel.paymentObjects.length===1&&o.P1.observedDialogCount===1&&o.P1.triggerAction===u&&o.P1.triggerObject===u&&o.P1.account==="B?"],
 ["funds_unknown",["amount","currency","payer","payee","merchant","settlement"].every(k=>p[k]===u)&&e.transactionModel.actualPaymentCompletion===u&&e.transactionModel.actualMerchant===u&&e.transactionModel.verifiedPaymentTransactions===undefined&&e.counts.verifiedPaymentTransactions===0],
 ["no_verdict_or_normal_gold",e.transactionModel.legalFraudDetermination===u&&e.counts.verifiedNormalBusinessSamples===0&&e.warning.noFraudVerdict===true&&e.warning.level==="CHECK_BEFORE_PAYMENT"],
 ["no_audio_or_raw_hash_claim",!e.sources.audioReviewed&&e.sources.rawMediaSha256===u],
 ["third_party_refund_duplicate_unknown",["thirdPartyFlow","refund","duplicatePayment","financialLoss"].every(k=>e.transactionModel[k]===u)]
 ];return results.map(([id,pass])=>({id,pass:!!pass}));}
if(typeof module !== 'undefined') module.exports=validate;
