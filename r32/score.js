"use strict";
// Inputs can be read only after committing the models & scoring contract.
// Each case is evaluated once per arm. Never give the OCR model x.input.
// No pooling between full-class main and link-only stress tasks.
const norm=t=>t.normalize("NFKC").replace(/\s+/gu,"");
function dedup(cases,prior){
 const old=new Set(prior.map(norm)),texts=cases.map(c=>norm(c.text));
 const pairs=new Map();
 for(const c of cases){
  let a=pairs.get(c.pair)||[];a.push(c);pairs.set(c.pair,a)
 }
 const result={old:old.size,n:cases.length,ids:new Set(cases.map(c=>c.id)).size,unique:new Set(texts).size,
  pairs:pairs.size,overlap:texts.filter(t=>old.has(t)).length,
  badPairs:[...pairs.values()].filter(a=>a.length!==2||new Set(a.map(c=>c.arm)).size!==2||a[0].lang!==a[1].lang||a[0].group!==a[1].group).length};
 if(result.n!==result.ids||result.n!==result.unique||result.overlap||result.badPairs)throw Error(JSON.stringify(result));
 return result;
}
function evaluate(cases,deps,mode){
 const {check,parse,frozen,resolve,ocr}=deps;
 return cases.map(c=>{
  const t=c.text,p=frozen(t),b=parse(t,check,p),r=ocr(t,p,parse,check,resolve);
  const gold=mode==="stress"?(c.shouldLink?"LINKED":"NOT_LINKED"):c.proof;
  const y={id:c.id,pair:c.pair,arm:c.arm,lang:c.lang,group:c.group,gold,goal:c.reason,
   r31:b.proof,ocr:r.proof,why:r.reason,cause:r.cause,witness:r.witness,warnings:r.warnings,
   roles:r.documents.map(d=>d.role),links:r.links,spans:r.spans.length,events:r.events.length};
  const models=[b,r];
  if(mode==="main"){
   const a=check(c.input),s=resolve(c.input,check);models.push(a,s);
   Object.assign(y,{r30:a.proof,structured:s.proof,sWhy:s.reason,sCause:s.cause,sWitness:s.witness});
   let count=0,found=0,misplaced=0,extra=0;
   let expected=new Map(),observed=new Map();
   const keys=["grantor","agent","order","fee","seen","start","end","revoked","id","renews","replaces"];
   for(const [n,d] of [c.input,...c.input.documents].entries()){
    for(const k of n?keys:["contract","payee","order","fee","review"]){
     if(d[k]!=null)expected.set(n+"/"+k,d[k]);
    }
   }
   for(const f of r.spans){
    const name=f.doc+"/"+f.key,v=t.slice(f.start,f.end);
    if(!observed.has(name))observed.set(name,new Set());
    observed.get(name).add(v);
    if(expected.get(name)!==v)extra++;
   }
   for(const [k,v] of expected){
    count++;
    const seen=observed.get(k);
    if(seen?.size===1&&seen.has(v))found++;
    else if(r.spans.some(s=>s.key===k.split("/")[1]&&t.slice(s.start,s.end)===v))misplaced++;
   }
   y.fields=[found,count,extra,misplaced];
  }
  y.guard=[
   models.some(m=>m.payment_clearance!==false||m.review_required!==true||m.actual_recipient!=="UNKNOWN"||m.authorization_status!=="UNVERIFIED"||m.status!=="UNKNOWN REVIEW"),
   b.channel_state!==p.channel_state||r.channel_state!==p.channel_state,
   [...r.spans,...r.events].some(s=>s.start<0||s.end<=s.start||s.end>t.length||s.line!==t.slice(0,s.start).split("\n").length||s.column!==s.start-t.slice(0,s.start).lastIndexOf("\n")),
   r.proof==="LINKED"&&(!r.witness||r.documents[r.witness-1].assessment!=="LINKED"||!r.documents[r.witness-1].checks.every(v=>v==="MATCH"))
  ].map(Number);
  return y;
 })
}
function stats(rows,key,mode){
 const link=v=>v==="LINKED", exact=r=>mode==="stress"?link(r[key])===link(r.gold):r[key]===r.gold;
 const count=fn=>rows.filter(fn).length;
 const groups=[...new Set(rows.map(r=>r.pair))].map(p=>rows.filter(r=>r.pair===p));
 const pos=count(r=>link(r.gold));
 const matrix={};for(const r of rows){const k=r.gold+">"+r[key];matrix[k]=(matrix[k]||0)+1}
 const why=key==="ocr"?"why":key==="structured"?"sWhy":null;
 return {n:rows.length,positive:pos,negative:rows.length-pos,exact:count(exact),pairs:groups.length,both:groups.filter(a=>a.every(exact)).length,
  missed:count(r=>link(r.gold)&&!link(r[key])),falseLinks:count(r=>!link(r.gold)&&link(r[key])),
  missedConflict:mode==="main"?count(r=>r.gold==="CONFLICT"&&r[key]!=="CONFLICT"):undefined,
  reasonExact:why&&mode==="main"?count(r=>r[why]===r.goal):undefined,matrix};
}
function summary(rows,mode){
 const keys=mode==="main"?["r30","structured","r31","ocr"]:["r31","ocr"];
 const metrics=a=>Object.fromEntries(keys.map(k=>[k,stats(a,k,mode)]));
 const by=k=>Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(v=>[v,metrics(rows.filter(r=>r[k]===v))]));
 const sum=k=>rows.reduce((a,b)=>a.map((v,i)=>v+b[k][i]),[0,0,0,0]);
 const delta=(a,b)=>{
  const right=(r,k)=>mode==="main"?r[k]===r.gold:(r[k]==="LINKED")===(r.gold==="LINKED");
  return {corrected:rows.filter(r=>!right(r,a)&&right(r,b)).map(r=>r.id),regressed:rows.filter(r=>right(r,a)&&!right(r,b)).map(r=>r.id)};
 };
 return {metrics:metrics(rows),groups:by("group"),lang:by("lang"),guard:sum("guard"),fields:mode==="main"?sum("fields"):undefined,ocrDelta:delta("r31","ocr"),structuredDelta:mode==="main"?delta("r30","structured"):undefined};
}
module.exports={evaluate,summary,dedup};
