// Audit only. Metadata can request manual review. Its claims never become fields in scanScreen.
function checkDiscrepancy(metadata,visibleFields) {
  if(typeof metadata!=="string"||visibleFields.type!=="COMPLAINT")return [];
  const source=(metadata.match(/^Summary:[ \t]*([^\n]*)/mi)||[])[1]||"";
  const tags=[];
  if(/(?:confirmed|confirmation of|confirming) (?:the )?resolution|confirmed (?:it )?resolved|was resolved/i.test(source)&&visibleFields.closureReason!=="SELF_REPORTED_RESOLUTION")tags.push("UNSUPPORTED_RESOLUTION_IN_SUMMARY");
  if(/\b\d[\d,]*(?:\.\d+)?\s*(?:yuan|RMB|CNY)\b/i.test(source)&&visibleFields.claimFen===null)tags.push("REVIEW_AMOUNT_IN_ORIGINAL");
  return tags;
}

function score(scanScreen,records,gt,controls){
  const targets={P0:[[1,20,0],[28,350,70],[98,1380,150]],P2:[[1,null,0]],P3:[[1,20,0],[8,100,20],[28,350,70],[98,1380,150],[50,650,0],[198,3000,100],[598,9000,400],[1098,16800,800],[2998,46000,2800]],P4:[[1,10,0],[6,60,0],[30,300,0],[108,1080,0],[288,2880,0],[500,5000,0],[1000,10000,0],[2000,20000,0],[5000,50000,0]]};
  const cases=[],pricing=[],other=[],controlResults=[];
  let dashboard={},financeUnknown=0,alerts=0;
  for(const {key,index,plain} of records){
    const a=scanScreen(index,plain);
    if([a.merchant,a.commission,a.payment,a.refundCredit].every(x=>x==="UNKNOWN"))financeUnknown++;
    if(a.action==="PAUSE")alerts++;
    if(key==="C0"){dashboard=a.dashboard;continue}
    if(key[0]==="C"){
      const [id,start,end,reason,fen]=gt[Number(key.slice(1))-1];
      const v=(x,y)=>x==null||x==="UNKNOWN"?"missing":x===y?"match":"error";
      cases.push({key,id:v(a.caseId,id),closed:v(a.complaintClosed,"DISPLAYED"),reason:v(a.closureReason,reason),amount:fen==null?(a.claimFen==null?"not legible":"invented"):v(a.claimFen,fen),assignmentCandidate:v(a.timeCandidates[0],"2026-"+start),endCandidate:v(a.timeCandidates[1],"2026-"+end),assignedLabel:a.flags.includes("EXACT_ASSIGNED_LABEL")?"exact":a.flags.includes("CHECK_ASSIGNED_LABEL")?"typo":"omitted",badDateFlag:a.flags.includes("BAD_DATE")});continue
    }
    if(targets[key]){
      const ref=targets[key],u=key==="P4"?"ROSE":"DIAMOND";
      const quote=(x)=>ref.find(y=>y[0]*100===x.fen);
      const match=(x)=>quote(x)&&x.qty!==null&&quote(x)[1]===x.qty&&x.unit===u;
      pricing.push({key,visible:ref.length,matched:a.offers.filter(quote).length,emitted:a.offers.length,pairs:ref.filter(x=>x[1]!=null).length,paired:a.offers.filter(match).length,extras:ref.filter(x=>x[2]>0).length,extraOk:a.offers.filter(x=>match(x)&&x.extra>0&&x.extra===quote(x)[2]).length,wrongQty:a.offers.filter(x=>x.qty!=null&&!match(x)).length,balance:a.balance,discountFen:a.discountFen});
    }else{other.push({key,flags:a.flags,trialMinutes:a.trialMinutes,rate:a.rate,tag:a.action});}
  }
  cases.sort((a,b)=>a.key.localeCompare(b.key));
  for(const b of controls){
    const r=scanScreen(b.text);
    const ok=b.fen?(r.rate?.fen===b.fen&&r.rate?.per===b.expect.toLowerCase()):r.flags.includes(b.expect==="QUESTION"?"QUESTION_PRESENT":"NO_CHARGE_STATED");
    controlResults.push({key:b.key,ok:ok===true,action:r.action,merchant:r.merchant,credit:r.refundCredit,rate:r.rate});
  }
  return {existingScreens:records.length,financeUnknown,alerts,dashboard,cases,pricing,other,controlResults}
}
module.exports={score,checkDiscrepancy};
