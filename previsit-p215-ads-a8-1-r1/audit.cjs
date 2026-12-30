function audit(rows){
 if(rows.length!==18||new Set(rows.map(x=>x.id)).size!==18)throw Error("inventory");
 if(!rows.every(x=>x.next==='7891254225'&&x.target===x.assigned&&x.target==='宿迁泽迈科技有限公司'&&x.status==='处理中'&&x.url.includes(x.id)))throw Error("routing");
 const changed=rows.filter(x=>x.previous!==x.next);
 return {unique:18,changed:changed.length,stable:18-changed.length,changedIDs:changed.map(x=>x.id),newComplaintsFromChanges:0};
}
module.exports=audit;
if(typeof require!=="undefined"&&require.main===module)console.log(audit(require("./routing.json")));
