"use strict";
// Local verification only, no model rerun, no network. Usage from repo root:
// node r31/verify.js /absolute/path/to/a.json /absolute/path/to/b.json /absolute/path/to/c.json
const fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p).toString("utf8"));
function blob(path){
 let b=read(path);
 return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
}
const s=json("r31/seal.json");
for(let [p,k] of Object.entries(s.inputs))assert.equal(blob(p),k,p);
for(let f of s.files)assert.equal(blob(f.path),f.blob,f.path);
for(let [i,round] of s.rounds.entries()){
 let source=process.argv[2+i];
 if(!source){console.log(round.name,"Holdout not supplied. Local blob checks only.");continue}
 assert.equal(blob(source),round.source.blob);
 const rows=round.rows.flatMap(json),cases=json(source).cases,summary=json(round.summary);
 const counts=require("./audit")(cases,rows,summary,round.model);
 assert.deepEqual(counts,round.audit);
 console.log(round.name,"OK",counts);
}
