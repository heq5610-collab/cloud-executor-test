// Read-only, no network. Does not execute any phone model or inspect user screenshots.
function recount(files,sha){
  function check(x,why){if(!x)throw Error(why)}
  const read=key=>JSON.parse(files[key+".json"]);
  const groups={};
  for(const tag of ["T","U"]){
    const suffix=tag==="T"?"":"U";
    const spec=read("lock"+suffix),p=read("predictions"+suffix),r=read("outcomes"+suffix);
    check(spec.commitment===sha(JSON.stringify(r.answer)),tag+" commitment");
    check(r.predictionSha256===sha(files["predictions"+suffix+".json"]),tag+" frozen predictions");
    check(p.predictions.length===r.answer.answers.length&&p.items.length===p.predictions.length,tag+" count");
    if(tag==="U")check(sha(files["TianyanPhoneR7.js"])===spec.codeSHA256,"R7 code");
    let correct=0,hit=0,need=0,review=0;
    p.predictions.forEach((row,i)=>{
      check(row.key===tag+(i+1)&&row.key===p.items[i][0],"key mismatch");
      const answer=r.answer.answers[i];
      if(row.route===answer)correct++;
      if(row.route==="REVIEW")review++;
      if(answer==="PAUSE"){need++;if(row.route===answer)hit++}
    });
    check(correct===r.score&&r.total===p.items.length,tag+" count discrepancy");
    groups[tag]={correct,total:r.total,hit,need,review};
  }
  const pair=read("pairing"),m=pair.matrix;
  const keys=new Set(m.map(r=>r[0]));
  check(keys.size===6&&m.every(r=>keys.has(r[1])&&r[2]===(r[0]===r[1])),"image key");
  check(new Set(m.map(r=>r[0]+"-"+r[1])).size===36&&m.length===36,"pair uniqueness");
  let same=m.filter(r=>r[2]&&r[3]).length,different=m.filter(r=>!r[2]&&r[3]&&r[5]==="CASE_MISMATCH").length;
  check(same===6&&different===30&&m.every(r=>r[4]),"pair/financial invariant");
  check(pair.mock.length===12&&pair.mock.every(r=>r.expectedAlert&&r.noId&&r.unknown),"phone mocks");
  const tests=read("audit").r71DeveloperTests;
  check(tests.length===14&&tests.every(r=>r.match),"development test results");
  const licenses=read("evidence").licenses;
  check(new Set(licenses.map(r=>r.entity+"|"+r.license)).size===3,"license dedup");
  let count=0;
  if(files["seal.json"]){
    const seal=read("seal");
    for(const [name,digest] of Object.entries(seal.sha256)){
      check(typeof files[name]==="string"&&digest===sha(files[name]),name);
      count++;
    }
  }
  return {groups,manualMatching:same,mismatchesRejected:different,manifestChecks:count};
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
  const files={};
  for(const name of fs.readdirSync(__dirname))if(/\.(?:js|json|md|cjs)$/i.test(name))files[name]=fs.readFileSync(path.join(__dirname,name),"utf8");
  console.log(recount(files,s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")));
}
