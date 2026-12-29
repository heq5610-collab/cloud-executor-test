"use strict";
// Run only on trusted local copies. No external modules or network calls.
const score=(rows,predictions)=>{let labels=['PAUSE','CHECK','BASIC'];let matrix=labels.map(()=>[0,0,0]),errors=[]
if(rows.length!==predictions.length||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error("count")
rows.forEach(({id,text,expected},i)=>{let x=predictions[i];if(x.id!==id||x.text!==text||!labels.includes(x.predicted)||!labels.includes(expected))throw Error("pair");matrix[labels.indexOf(expected)][labels.indexOf(x.predicted)]++;if(x.predicted!==expected)errors.push(id)})
return {rows:rows.length,correct:rows.length-errors.length,order:labels,actualByPredicted:matrix,errors,missPause:matrix[0][1]+matrix[0][2],falsePause:matrix[1][0]+matrix[2][0]}};
function summarize(files,hash,base,candidate,uiTest){
  const read=n=>JSON.parse(files[n]);
  const protocol=read('protocol.json'),answers=read('answers.json'),pred=read('predictions.json'),published=read('public-samples.json');
  const assert=(v,msg)=>{if(!v)throw Error(msg)};
  assert(hash(files['answers.json'])===protocol.test.commitment && answers.length===protocol.test.count,'answer commitment');
  assert(hash(files['preview.cjs'])===pred.codeSHA256,'code commitment');
  assert(hash(JSON.stringify(pred.rows))===pred.canonicalPredictionSHA256,'prediction digest');
  const project=(arr,program)=>arr.map(({id,text})=>({id,text,predicted:program(text).level}));
  assert(JSON.stringify(project(answers,base))===JSON.stringify(pred.rows),'predictions at fixed code');
  const initial=score(answers,pred.rows),reported=read("blind-score.json");
  for (const [k,v] of Object.entries(initial)) assert(JSON.stringify(v)===JSON.stringify(reported[k]),k);
  const regression=score(answers,project(answers,candidate));
  const dev=read("development.json");
  const devErrors=dev.filter(t=>candidate(t.text).level!==t.expected).map(t=>t.id);
  assert(new Set(published.map(x=>x.id)).size===published.length,'duplicated public sample');
  assert(published.every(x=>x.level===base(x.text).level&&x.reason===base(x.text).reason),'frozen public observations');
  const summarizeGroup=prefix=>{
    const rows=published.filter(x=>x.id.startsWith(prefix));
    const counts={PAUSE:0,CHECK:0,BASIC:0,EMPTY:0};
    for (const x of rows)++counts[candidate(x.text).level];
    return counts;
  };
  return {initial,regression,dev:{total:dev.length,errors:devErrors},publicTitle:summarizeGroup("T"),officialControl:summarizeGroup("N"),
    changedPublic:published.filter(x=>x.level!==candidate(x.text).level).map(x=>x.id),
    checks:uiTest(files["preclick.html"],files["candidate.cjs"])};
}
function audit(files,hash){
  const manifest=JSON.parse(files["seal.json"]);
  const want=Object.keys(manifest.sha256);
  if (JSON.stringify(want.concat("seal.json").sort())!==JSON.stringify(Object.keys(files).sort()))throw Error("inventory");
  for(const n of want) if(hash(files[n])!==manifest.sha256[n])throw Error("file digest "+n);
  return {matched:want.length,sealSHA256:hash(files["seal.json"])};
}
if(typeof module!=="undefined"){
  module.exports={summarize,audit};
  if(require.main===module){
    const fs=require("node:fs"),path=require("node:path");
    const hash=s=>require("node:crypto").createHash("sha256").update(s,"utf8").digest("hex");
    const names=fs.readdirSync(__dirname);
    const files=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(__dirname,n),"utf8")]));
    const checks=audit(files,hash);
    const measured=summarize(files,hash,require("./preview.cjs"),require("./candidate.cjs"),require("./ui-test.cjs"));
    if(JSON.stringify(measured)!==JSON.stringify(JSON.parse(files["audit.json"]).metrics))throw Error("audit result");
    console.log(JSON.stringify({checks,measured},null,2));
  }
}
