// Standalone count audit. Reads only archived results. No OCR, model run or network.
function recount(files,sha256){
  function read(file){return JSON.parse(files[file])}
  function check(x,why){if(!x)throw Error(why)}
  const h=read("holdout.json"),k=read("commitmentK.json"),v=read("commitmentV.json");
  const hk=read("predictions.json"),p=read("predictionsV.json");
  const hkAnswers=read("reveal.json"),vAnswers=read("revealV.json");
  const result={};
  const groups=[
    ["H",h,h.items,hk.predictions,hkAnswers.reveal.H,hkAnswers.H],
    ["K",k,hk.K,hk.predictions,hkAnswers.reveal.K,hkAnswers.K],
    ["V",v,p.items,p.predictions,vAnswers.reveal,vAnswers]
  ];
  for(const [g,pre,items,preds,ans,marks] of groups){
    check(pre.sha256===sha256(JSON.stringify(ans)),g+" label commitment");
    const rows=preds.filter(x=>x.key[0]===g);
    check(rows.length===items.length&&rows.length===ans.answers.length,g+" denominator");
    const passed=rows.map((r,i)=>{
      check(r.key===g+(i+1)&&items[i][0]===r.key,g+" key");
      check(pre.labels.includes(ans.answers[i])&&pre.labels.includes(r.route),g+" label");
      return r.route===ans.answers[i];
    });
    check(marks.correct===passed.filter(Boolean).length&&marks.total===passed.length,g+" result");
    result[g]=[marks.correct,marks.total];
    if(g==="V")result.V_without_overlap=[passed.slice(1).filter(Boolean).length,passed.length-1];
  }
  const people=read("screens.json"),x=people.rows;
  check(x.length===19&&new Set(x.map(v=>v.key)).size===19,"images");
  check(x.every(v=>v.financialFieldsUnknown===true),"financial assertion");
  result.prepayReview=x.filter(v=>v.key[0]==="P"&&v.route==="REVIEW").length;
  result.nonPrepay=x.filter(v=>v.key[0]==="C"&&v.route==="OUT_OF_SCOPE").length;
  result.screensWithCues=x.filter(v=>v.trigger!=="UNKNOWN").length;
  result.knownReason=x.filter(v=>v.reason!=="UNKNOWN").length;
  check(result.prepayReview===people.prepay&&result.nonPrepay===people.records&&result.screensWithCues===people.triggerPresent,"routing");
  check(result.knownReason===people.manualReference.completionReasonReadByOCR,"reason");
  const dev=read("public.json");
  for(const g of ["B","N","A"]){
    const group=dev.filter(v=>v.key[0]===g);
    result[g]=["TERMS","REVIEW","PAUSE"].map(x=>group.filter(v=>v.route===x).length);
  }
  const audit=read("audit.json");
  for(const x of audit.rounds)if(x.passed!==undefined)check(x.cases.length===x.total&&x.cases.filter(row=>row[1]===row[2]).length===x.passed,"audit");
  if(files["seal.json"]){
    const manifest=read("seal.json").sha256;
    for(const [name,digest] of Object.entries(manifest))check(sha256(files[name])===digest,"file "+name);
    result.verified=Object.keys(manifest).length;
  }
  return result;
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
  const files={};
  for(const name of fs.readdirSync(__dirname))if(/\.(?:js|json|md|cjs)$/i.test(name))files[name]=fs.readFileSync(path.join(__dirname,name),"utf8");
  console.log(recount(files,s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")));
}
