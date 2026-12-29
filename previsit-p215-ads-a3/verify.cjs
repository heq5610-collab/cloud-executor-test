"use strict";
// Offline check. No network, no image acquisition, no model/test replay.
function verify(all,hash){
  const ok=(b,msg)=>{if(!b)throw Error(msg)};
  const get=k=>JSON.parse(all[k+".json"]),seal=get("seal"),ledger=seal.sha256;
  ok(JSON.stringify(Object.keys(all).sort())===JSON.stringify(Object.keys(ledger).concat("seal.json").sort()),"inventory");
  for(const [k,s] of Object.entries(ledger))ok(hash(all[k])===s,k);
  const a=get("audit"),p=get("protocol"),gold=get("answers"),pred=get("predictions"),f=get("first-score");
  ok(hash(all["answers.json"])===p.commitment&&hash(all["predictions.json"])===a.sha256["predictions.json"],"blind hash");
  ok(all["frozen.cjs"].startsWith('"use strict";')&&gold.length===10&&pred.length===10&&new Set(gold.map(x=>x.id)).size===10,"protocol");
  const matrix=f.labels.map(()=>f.labels.map(()=>0)),wrong=[];
  gold.forEach((g,i)=>{
    const z=pred[i];ok(z.id===g.id&&z.full===g.full&&JSON.stringify(z.regions)===JSON.stringify(g.regions),"paired");
    matrix[f.labels.indexOf(g.expected)][f.labels.indexOf(z.predicted)]++;
    if(g.expected!==z.predicted)wrong.push(g.id);
  });
  ok(JSON.stringify(matrix)===JSON.stringify(f.matrix)&&wrong.join()==="S06,S07"&&f.correct===8,"score");
  for(const [k,v] of Object.entries(a.sha256))ok(ledger[k]===v,"reported digest");
  ok(get("targeted").length===16&&get("targeted").every(x=>x.expected===x.actual.level),"initial fix");
  const boundary=get("independent").filter(x=>x.expected!==x.predicted);
  const n=get("number-checks");ok(boundary.length===1&&boundary[0].full===n[0].full&&n.length===6&&n.every(t=>t.expected===t.actual.level&&t.actual.amount===null),"numeric scope");
  ok(all["phone.html"].includes(all["screen.cjs"])&&a.page.checks.length===17,"packaging");
  const src=get("distribution"),r=src.listing;
  ok(r.length===3&&new Set(r.map(x=>x.package)).size===3&&new Set(r.map(x=>x.developer)).size===3,"store identities");
  ok(r.every(x=>x.permissionsSHA===r[0].permissionsSHA&&x.nLabels===42&&x.privacyHost===r[0].privacyHost)&&r[1].description8SHA===r[2].description8SHA&&r[0].releaseNotesSHA===r[1].releaseNotesSHA,"public comparisons");
  ok(src.apple.prices.length===6&&src.apple.prices.every(x=>Math.round(+x.printedUnits*10)===x.CNY*7),"menu only");
  ok(new Set(src.excerpts.rows.map(x=>x.full)).size===2,"shared excerpt");
  const g=get("public-lock"),z=get("public-results");
  ok(g.items.length===4&&z.items.length===4&&g.modules["Decimal13.js"]===g.codeSHA256,"fixture count");
  for(const view of ["whole","pooled"]){
    let exact=0,near=0,refs=0,raw=0,count=0;
    for(const [i,img] of z.items.entries()){
      const ref=g.items[i];ok(ref.id===img.id&&Object.keys(img.bands).length===5,"views");
      const rows=view==="whole"?img.full:Object.values(img.bands).flat();
      const hits=[...new Map(rows.map(o=>[[o.candidate,o.x,o.y].join("/"),o])).values()];
      raw+=rows.length;count+=hits.length;
      for(const [x,y,t] of ref.reference){
        refs++;const j=hits.findIndex(o=>Math.abs(o.x-x)<=20&&Math.abs(o.y-y)<=12);
        if(j<0)continue;near++;if(hits.splice(j,1)[0].candidate===t)exact++;
      }
    }
    const b=z[view];
    ok(near===4&&refs===4&&exact===0&&b.matched===exact&&raw===b.raw&&count-exact===b.unmatched&&refs-exact===b.miss,"geometry and value");
  }
  return {files:Object.keys(all).length,blind:f.correct,wrong,checks:a.page.checks.length,status:seal.status};
}
if(typeof module!=="undefined")module.exports=verify;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
 const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
 const all=Object.fromEntries(fs.readdirSync(__dirname).map(n=>[n,fs.readFileSync(path.join(__dirname,n),"utf8")]));
 if(process.argv[2]&&process.argv[2]!==hash(all["seal.json"]))throw Error("seal digest");
 console.log(verify(all,hash));
}
