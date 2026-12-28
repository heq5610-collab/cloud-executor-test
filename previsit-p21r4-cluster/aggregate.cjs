function summarize(e){
 const ids=e.primary.map(x=>x.id); if(new Set(ids).size!==ids.length)throw Error("duplicate");
 const days={}; for(const x of e.primary){days[x.date]=(days[x.date]||0)+1;}
 const features={}; for(const x of e.primary)for(const f of new Set(x.features))features[f]=(features[f]||0)+1;
 return {detail_ids:ids.length,by_date:days,previously_sealed:e.primary.filter(x=>x.inherited).length,new_detail_ids:e.primary.filter(x=>!x.inherited).length,listed_only:e.hints.filter(x=>x.source==="BLACKCAT_LIST_SNAPSHOT").length,user_relay:e.hints.filter(x=>x.source==="USER_RELAY_BLACKCAT").length,unmatched_reported_count:11-ids.length,all_processing:e.primary.every(x=>x.stage==="处理中"),amount_field_arithmetic_only:e.primary.reduce((s,x)=>s+x.amount,0),feature_counts_detail_only:features,verified_merchants:e.primary.filter(x=>x.merchant!=="UNKNOWN").length,verified_refunds:e.primary.filter(x=>x.refund!=="UNKNOWN").length,unique_people:"UNKNOWN",unique_transaction_loss:"UNKNOWN"};
}
module.exports=summarize;
if(require.main===module)console.log(JSON.stringify(summarize(require("./evidence.json")),null,2));
