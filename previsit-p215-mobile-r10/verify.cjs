// Offline verification only. No photo, private OCR, source execution or new requests.
function verify10(files,sha){
  const ok=(x,name)=>{if(!x)throw Error(name)};
  const json=n=>JSON.parse(files[n+".json"]);
  const p=json("predictions"),l=json("lock"),o=json("outcomes"),a=json("audit"),e=json("evidence");
  const seal=files["seal.json"]?json("seal"):null;
  if(seal){
    ok(Object.keys(files).length===Object.keys(seal.sha256).length+1,"scope");
    for(const [k,h] of Object.entries(seal.sha256))ok(typeof files[k]==="string"&&sha(files[k])===h,k);
  }
  ok(l.sha===sha(files["Phone10.js"])&&l.items===sha(JSON.stringify(p.items))&&l.key===sha(JSON.stringify(o.answer)),"commitments");
  ok(o.digest===sha(files["predictions.json"])&&p.lock===a.holdout.questionsCommit&&o.ref===a.holdout.predictionCommit,"prediction receipt");
  ok(files["VisionCompare10.swift"].includes(sha(files["Phone10_1.js"])),"pinned mobile code");
  const keys=p.items.map(x=>x[0]),ans=o.answer.answers;
  ok(l.n===8&&keys.length===8&&new Set(keys).size===8&&ans.length===8&&ans.every(([k],i)=>keys[i]===k)&&p.dual.length===2,"sample");
  const scores=p.dual.map(({version,pred},i)=>{
    ok(pred.length===l.n&&pred.every(([k,act,r,u],j)=>k===keys[j]&&u===true),"all rows");
    const mismatches=ans.flatMap(([k,y],j)=>pred[j][1]===y?[]:[k]);
    ok(JSON.stringify(mismatches)===JSON.stringify(o.score[i].errors)&&l.n-mismatches.length===o.score[i].correct,"frozen score");
    return [version,l.n-mismatches.length];
  });
  ok(JSON.stringify(o.score)===JSON.stringify(a.holdout.scores),"audit consistency");
  const f=a.fourScreens.rows;
  ok(f.length===4&&f.every(x=>x.unknown&&x.price===null&&x.shortcutMessageMatches),"alerts");
  ok(f.filter(x=>x.needsTight&&x.manualTest?.rate===6).length===2&&a.fourScreens.iosPairs===0,"no device inference");
  ok(f.find(x=>x.screen==="P1").flags.includes("FREE_PATH")&&f.find(x=>x.screen==="P5").flags.includes("LOW_BALANCE"),"new fields");
  ok(!e.record.receiptVerified&&["merchant","commission","settledFen","refundCreditedFen"].every(k=>e.record[k]===null),"evidence");
  return {shaChecks:seal?Object.keys(seal.sha256).length:0,scores,pairedDeviceOCR:0};
}
if(typeof module!=="undefined"&&require.main===module){
  const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
  const files={};
  for(const k of fs.readdirSync(__dirname))if(/\.(cjs|js|swift|json|md)$/.test(k))files[k]=fs.readFileSync(path.join(__dirname,k),"utf8");
  console.log(verify10(files,s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")));
}
