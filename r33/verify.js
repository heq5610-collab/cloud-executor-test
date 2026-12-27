"use strict";
// Node, no packages. Offline recount and SHA-256 verification, no request.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const buf=p=>fs.readFileSync(path.join(__dirname,p));
const read=p=>JSON.parse(buf(p));
const sha=p=>crypto.createHash("sha256").update(p).digest("hex");
const seal=read("seal.json");
for(const f of seal.files){
 const raw=buf(f.path.slice(4));assert.equal(raw.length,f.bytes);assert.equal(sha(raw),f.sha256);
}
assert.equal(sha(buf("../r32/seal.json")),seal.base.sha256);
const reg=read("official-receipt.json"),snap=read("snapshot.json");
assert.equal(reg.receipt.sha256,reg.previous.source_sha256);
assert.equal(reg.receipt.rows,reg.previous.records);
assert.equal(reg.receipt.unique,new Set(reg.keys.map(k=>k[0])).size);
for(const [key] of reg.keys)assert(snap.entries.some(e=>e.source==="TW165"&&e.digest===key));
assert.equal(new Set(snap.entries.map(e=>e.digest)).size,seal.snapshot.hosts);
assert(read("scope-results.json").every(t=>t.pass));
const pred=read("predictions.json").predictions,score=read("blind-results.json");
assert.equal(pred.length,score.n);assert.equal(new Set(pred.map(r=>r.id)).size,pred.length);
assert(pred.every(p=>!p.payment_clearance&&!p.visit_clearance&&p.review_required&&p.activity==="UNKNOWN"));
const held=process.argv[2];
if(held){
 const data=fs.readFileSync(held);assert.equal(sha(data),read("predictions.json").holdout_sha256);
 const byId=new Map(JSON.parse(data).cases.map(r=>[r.id,r])),pairs=new Map();let correct=0;
 for(const p of pred){const c=byId.get(p.id);let g=pairs.get(c.pair)||[];g.push(c.gold===p.decision);pairs.set(c.pair,g);if(c.gold===p.decision)correct++}
 assert.equal(correct,score.correct);assert.equal([...pairs.values()].filter(g=>g.length===2&&g.every(Boolean)).length,score.both);
}
console.log("SHA256 and structural audit OK; independent label recount",held?"OK":"not requested");