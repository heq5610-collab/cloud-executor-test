function aggregate(e){
 const ids=e.details.map(x=>x.id);
 if(new Set(ids).size!==ids.length)throw Error("duplicate");
 const n=e.baseline.complaints;
 return {screenshot_count:n,screenshot_replied:e.baseline.replied,screenshot_completed:e.baseline.completed,rate_each_pct:e.baseline.replied/n*100,mean_per_day:n/30,detail_ids:ids.length,ids_inherited:e.details.filter(x=>x.inherited_from_cluster).length,ids_added_vs_cluster:e.details.filter(x=>!x.inherited_from_cluster).length,group_links:e.groups.length,group_not_counted:e.groups.every(g=>ids.includes(g.personal_id)),detail_window_membership:"UNKNOWN",nominal_coverage_pct:ids.length/n*100,nominal_gap:n-ids.length,completed_detail_ids:e.details.filter(x=>x.stage==="已完成").length,verified_refunds:e.details.filter(x=>x.refund!=="UNKNOWN").length,all_processing:e.details.every(x=>x.stage==="处理中"),new_list_hints:e.new_hints.length,amount_field_arithmetic_only:e.details.reduce((s,x)=>s+x.amount,0),actual_loss:"UNKNOWN",unique_people:"UNKNOWN",merchant:e.oversight.merchant,commission:e.oversight.commission_contract,regulatory_outcome:e.oversight.regulator_disposition};
}
module.exports=aggregate;
if(require.main===module)console.log(JSON.stringify(aggregate(require("./evidence.json")),null,2));
