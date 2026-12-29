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
  for(const suffix of ["","V"]){
    const lock=data("lock"+suffix),out=data("outcomes"+suffix),p=data("predictions"+suffix);
    const name=suffix?"V":"A";
    check(sha(JSON.stringify(p.items))===lock.itemsSHA256,"questions");
    check(sha(JSON.stringify(out.answer))===lock.commitment,"commitment");
    check(sha(files["predictions"+suffix+".json"])===out.predictionSha256,"predictions");
    check(sha(files[suffix?"TianyanPhoneR8_1.js":"TianyanPhoneR8.js"])===lock.codeSHA256,"code");
    if(suffix)check(sha(files["TianyanPhoneR8.js"])===lock.baselineSHA256,"comparator");
    check(p.dual.length===2&&p.items.length===lock.size&&out.answer.answers.length===lock.size,"size");
    check(new Set(p.items.map(x=>x[2])).size===lock.size,"sources");
    const pairs=p.dual.map(({version,pred})=>{
      let hits=0,positives=0,terms=0,falsePauses=0,correct=0,review=0;
      check(pred.length===lock.size,"length");
      for(let i=0;i<lock.size;i++){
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
  const aud=data("audit"),e=data("evidence"),rows=aud.actions.rows;
  const controls=aud.panels.partialSimulation.rows;
  check(rows.length===11&&new Set(rows.map(x=>x.screen)).size===11&&rows.every(x=>x.financeUnknown),"phone");
  check(controls.length===6&&controls.every(x=>x.showsReason&&x.financeUnknown&&x.masked)&&controls.filter(x=>x.reason==="STOPPED").length===5,"panel");
  const d=e.december,caseNumbers=d.map(x=>x.ref);
  check(d.length===4&&new Set(caseNumbers).size===4,"public cases");
  check([...d,...e.crossRole].every(x=>x.url.includes("/"+x.ref+"?")&&x.verifiedRefundFen==null&&x.verifiedPaidFen==null&&x.verifiedMerchant==null&&x.windowMember==null),"uncertain");
  const disputed=d.filter(x=>x.listedCNY);
  check(disputed.length===1,"one disputed set");
  const z=disputed[0],sum=z.listedCNY.reduce((a,b)=>a+b,0);
  check(sum===z.claimCNY&&sum!==z.demandTextCNY&&z.followupDescribedAsSingleCNY===sum&&z.listedCNY.length>1&&z.quarantine,"contradictory breakdown");
  return {checks,scores,actions:rows.length,review:rows.filter(x=>x.route==="REVIEW").length,buttonPrompts:rows.filter(x=>x.buttonAdvice).length,publicRows:d.length,disputedSumCNY:sum,verifiedRefundCount:0};
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
  const files={};
  for(const name of fs.readdirSync(__dirname))if(/\.(?:js|json|md|cjs)$/i.test(name))files[name]=fs.readFileSync(path.join(__dirname,name),"utf8");
  console.log(recount(files,s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")));
}
