"use strict";
// Offline only. Supply four public fixtures as bytes in public-lock order.
function comparePixels(lock, fixtures, pixels12, white13, decimal13) {
  const rgb=pixels12(), rgba=white13(pixels12), ocr=decimal13();
  const unique=rows=>[...new Map(rows.map(({x,y,candidate})=>[JSON.stringify([x,y,candidate]),{x,y,candidate}])).values()];
  const items=lock.items.map(({id,reference},i)=>{
    const bytes=fixtures[i];
    const frame=(bytes[25]===6?rgba:rgb).decode(bytes);
    const {w,h}=frame;
    const full=ocr.recognize(frame);
    const bands=Object.fromEntries(Object.entries(lock.zones).map(([label,[lo,hi]])=>{
      const rows=ocr.recognize(rgb.band(frame,lo,hi));
      return [label,rows.map(r=>({...r,y:r.y+Math.floor(h*lo/100)}))];
    }));
    const score=hits=>{
      const unassigned=unique(hits),match=[];
      for(const [x,y,s] of reference){
        const j=unassigned.findIndex(r=>Math.abs(x-r.x)<=20&&Math.abs(y-r.y)<=12&&r.candidate===s);
        match.push(j<0?null:unassigned.splice(j,1)[0]);
      }
      return {raw:hits.length,matched:match.filter(Boolean).length,miss:match.filter(x=>!x).length,
        unmatched:unassigned.length,match,unassigned};
    };
    return {id,w,h,full,bands,whole:score(full),pooled:score(Object.values(bands).flat())};
  });
  const sum=view=>Object.fromEntries(['raw','matched','miss','unmatched'].map(k=>[k,items.reduce((n,r)=>n+r[view][k],0)]));
  return {whole:sum('whole'),pooled:sum('pooled'),items};
}
if(typeof module!=='undefined') module.exports=comparePixels;
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),crypto=require('node:crypto'),lock=require('./public-lock.json');
  const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
  const modules=['Pixels12.js','White13.js','Decimal13.js'].map(name=>{
    const p='../previsit-p215-'+(name==='Pixels12.js'?'frames-r12':'case-r13')+'/'+name;
    if(sha(fs.readFileSync(require.resolve(p)))!==lock.modules[name])throw Error(name);
    return require(p);
  });
  const data=lock.items.map((r,i)=>{
    const f=fs.readFileSync(process.argv[2+i]);
    if(sha(f.toString('base64'))!==r.base64TextSha256)throw Error('different fixture '+r.id);
    return f;
  });
  console.log(JSON.stringify(comparePixels(lock,data,...modules),null,2));
}
