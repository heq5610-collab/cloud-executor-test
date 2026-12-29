// Offline artifact checks. Only reads texts, not the device application, images or private OCR.
function recount(files,sha){
  const check=(a,b)=>{if(!a)throw Error(b)};
  const data=name=>JSON.parse(files[name+".json"]);
  const seal=files["seal.json"]?data("seal"):null;
  let checks=0;
  if(seal){
    for(const [name,h] of Object.entries(seal.sha256)){
      check(typeof files[name]==="string"&&sha(files[name])===h,"hash "+name);checks++;
    }
    check(Object.keys(files).length===checks+1,"unexpected file count");
  }
  const scores={};
  for(const suffix of ["","J"]){
    const lock=data("lock"+suffix),out=data("outcomes"+suffix),p=data("predictions"+suffix);
    const name=suffix?"J":"B";
    check(sha(JSON.stringify(p.items))===lock.itemsSHA256,"questions");
    check(sha(JSON.stringify(out.answer))===lock.commitment,"commitment");
    check(sha(files["predictions"+suffix+".json"])===out.predictionSHA256,"predictions");
    check(sha(files[suffix?"TianyanPhone9_1.js":"Candidate9.js"])===lock.codeSHA256,"code");
    if(suffix)check(sha(files["Candidate9.js"])===lock.baselineSHA256,"comparator");
    check(p.dual.length===2&&p.items.length===lock.n&&out.answer.answers.length===lock.n,"size");
    check(new Set(p.items.map(x=>x[2])).size===lock.n,"sources");
    const pairs=p.dual.map(({version,pred})=>{
      let hits=0,positives=0,terms=0,falsePauses=0,correct=0,review=0;
      check(pred.length===lock.n,"length");
      for(let i=0;i<lock.n;i++){
        const [key,v]=pred[i],[id,y]=out.answer.answers[i];
        check(key===id&&key===p.items[i][0]&&id===name+(i+1),"row identity");
        if(y===v)correct++;
        if(y==="PAUSE"){positives++;if(v==="PAUSE")hits++}
        if(y==="TERMS"){terms++;if(v==="PAUSE")falsePauses++}
        if(v==="REVIEW")review++;
      }
      return {version,n:pred.length,correct,positives,hits,terms,falsePauses,review};
    });
    check(JSON.stringify(pairs)===JSON.stringify(out.score),"scores");
    scores[name]=pairs;
  }
  const aud=data("audit"), ev=data("evidence"), rows=aud.mobile.newBridge.rows;
  check(aud.mobile.automaticPixelPairs===0&&aud.mobile.deviceLatencyMS===null,"scope");
  check(rows.length===11&&new Set(rows.map(r=>r.screen)).size===11,"screens");
  check(rows.every(r=>r.bridgeMatches&&r.secretFieldsUnknown&&!r.mergeDiff),"bridge");
  check(rows.filter(r=>r.auto==="BEFORE_CONFIRM").length===4,"before");
  check(rows.filter(r=>r.rateBefore===null&&r.rateAfter===6).length===2,"manual only");
  check(rows.filter(r=>r.auto!==r.cued).length===1,"cued change");
  check(files["VisionCompare9.swift"].includes(sha(files[aud.mobile.entry])),"iOS JS digest");
  const cc=aud.secondary.rows.filter(r=>r.key!=="C0");
  check(cc.length===7&&cc.filter(r=>r.sameTime).length===6&&cc.filter(r=>r.hasIndexReason).length===1&&!cc.some(r=>r.hasRawChineseReason),"times and causes");
  check(aud.secondary.negativeCrossRejected===42,"cross");
  check(ev.rows.length===4&&new Set(ev.rows.map(r=>r.id)).size===4,"case dedup");
  check(ev.rows.every(r=>r.url.includes("/"+r.id)&&!r.inSnapshot&&[r.verifiedPaidFen,r.merchantOfRecord,r.verifiedRefundFen,r.commissionPct,r.regulatoryOutcome].every(n=>n===null)),"unconfirmed");
  check(ev.store.sku.length===6&&ev.store.sku.every(([u,p])=>Math.round(u*10)===7*p),"retail only");
  const cm=ev.privateSummary;
  check(cm.stopped+cm.reportedResolved===cm.n&&cm.n===7&&!cm.refundProofFound&&cm.refundActuallyReceived===null,"outcomes");
  const stress=data("stress").rows;
  const sum=(d,k)=>d.reduce((n,r)=>n+r[k],0);
  const money=stress.filter(r=>r.original==="BEFORE_CONFIRM");
  check(stress.length===rows.length&&stress.every((r,i)=>r.screen===rows[i].screen&&r.original===rows[i].auto&&r.n===Object.values(r.droppedOne).reduce((a,b)=>a+b,0)&&r.n===Object.values(r.single).reduce((a,b)=>a+b,0)&&r.preserved===(r.droppedOne[r.original]||0)),"stress rows");
  check(sum(stress,"n")===91&&sum(stress,"preserved")===85&&sum(money,"n")===39&&sum(money,"preserved")===38,"stress counts");
  if(seal)check(Object.keys(files).every(n=>n==="seal.json"||Object.hasOwn(seal.sha256,n)),"unlisted");
  return {checks,scores,screens:rows.length,devicePairs:aud.mobile.automaticPixelPairs,completionCandidates:cc.filter(r=>r.sameTime).length,unlinkedCases:ev.rows.length,refundEvidence:cm.refundProofFound,changedOnOmission:sum(stress,"n")-sum(stress,"preserved")};
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
  const files={};
  for(const name of fs.readdirSync(__dirname))if(/\.(?:js|json|md|cjs|swift)$/i.test(name))files[name]=fs.readFileSync(path.join(__dirname,name),"utf8");
  console.log(recount(files,s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")));
}
