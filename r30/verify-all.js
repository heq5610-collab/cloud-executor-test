"use strict";
// Offline archive checker. No network and no automatic re-evaluation.
// node r30/verify.js   (repo root at seal commit or later, Node builtins only)
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p).toString('utf8'));
function blob(p){
 const b=read(p);
 return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
}
const seal=json('r30/seal.json');
for(const [p,hash] of Object.entries(seal.inputs))assert.equal(blob(p),hash,p);
for(const entry of seal.files)assert.equal(blob(entry.path),entry.blob,entry.path);
for(const file of ['r30/results.json','r30/results-b.json','r30/results-c.json']){
 const archive=json(file), rows=archive.rows;
 assert.equal(rows.length,archive.n);
 assert.equal(new Set(rows.map(x=>x.id)).size,archive.n);
 const pairs=new Map();
 for(const x of rows){if(!pairs.has(x.pair))pairs.set(x.pair,[]);pairs.get(x.pair).push(x)}
 assert.equal(pairs.size,archive.pairs);
 for(const pair of pairs.values()){
  assert.equal(pair.length,2);
  assert.notEqual(pair[0].variant,pair[1].variant);
  assert.equal(pair[0].truth[0],pair[1].truth[0]);
 }
 for(const [k,m] of Object.entries(archive.metrics)){
  for(const [i,col] of ['channelErrors','relationErrors','claimErrors','proofErrors'].entries()){
   if(m[col]!==undefined)assert.equal(rows.filter(r=>r.truth[i]!==r[k][i]).length,m[col],k+' '+col)
  }
  assert.equal([...pairs.values()].filter(([x,y])=>x[k][0]!==y[k][0]).length,m.flips);
  if(k==='R28')continue;
  assert.equal(rows.filter(r=>r.truth[3]!=='LINKED'&&r[k][3]==='LINKED').length,m.falseLink);
  assert.equal([...pairs.values()].filter(p=>p.every(r=>r[k][3]===r.truth[3])).length,archive.pairScores[k].bothProofCorrect);
 }
 assert.equal(rows.filter(r=>r.expected.some((x,i)=>r.observed[i]!==x)).length,archive.checkErrors);
 console.log(file,'counts OK',archive.n,archive.pairs);
}
