"use strict";
// Recompute integrity and scores only. No OCR, network, media access or prompt replay.
function verify(seal,files,hash,score){
 function check(x,label){if(!x)throw Error(label)}
 function json(n){return JSON.parse(files[n+".json"])}
 const names=Object.keys(seal.sha256).sort();
 check(JSON.stringify(names)===JSON.stringify(Object.keys(files).sort()),"inventory");
 for(const n of names)check(seal.sha256[n]===hash(files[n]),n);
 const cfg=json("protocol"),metrics=json("metrics"),truth=json("reveal"),pred=json("predictions"),dev=json("w4-dev");
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 check(hash(JSON.stringify(truth))===cfg.commitment,"precommitted labels");
 check(seal.base===cfg.base,"parent");
 check(hash(JSON.stringify(pred))==="8662f5d6fa9828b16e1064f9c56d00ef79dbd8e815930b523a9dbf5c7b785f2a","prediction");
 check(hash(JSON.stringify(dev))==="29eb92757e033d8e3e7d20eec166c1605d1ea55b18f583fcde31842e2add7340","W4");
 check(eq(score(pred,truth),metrics.frozen),"score");
 check(eq(score(dev,truth.filter(x=>x[0]==="W4")),metrics.posthocW4),"development");
 check(files["phone.html"].includes(files["review.cjs"]),"embedded reader");
 check(json("counterexamples").afterSHA===hash(files["review.cjs"]),"patch");
 check(hash(JSON.stringify(json("terms-results").frames))==="f81a242c38238b876ff62ee4c64c43a316e0fe2ae1ba8b0082ea136cc6876466","layout replay");
 check(json("evidence").reviews.every(r=>r.verifiedSpend===null&&r.linkedAd===null),"no inferred spend");
 return {files:names.length,digests:true,scores:true};
}
if(typeof module!=="undefined")module.exports=verify;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),digest=x=>require("node:crypto").createHash("sha256").update(x).digest("hex");
 const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
 const raw=read("seal.json");
 if(digest(raw)!==process.argv[2])throw Error("seal mismatch");
 const files=Object.fromEntries(fs.readdirSync(__dirname).filter(n=>n!=="seal.json").map(n=>[n,read(n)]));
 const seal=JSON.parse(raw);
 for(const n of Object.keys(files))if(seal.sha256[n]!==digest(files[n]))throw Error(n);
 console.log(verify(seal,files,digest,require("./score.cjs")));
}
