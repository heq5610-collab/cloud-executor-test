"use strict";
// Run with Node from a checkout of this research branch. No network and no predictions.
const files = require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const read=f=>files.readFileSync(path.join(__dirname,f),"utf8");
const json=f=>JSON.parse(read(f)), score=require("./score.js").score;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function insist(v,msg){if(!v)throw Error(msg)}
function verify(){
 const manifest=json("seal.json");
 for(const file of manifest.files){
   const raw=read(path.basename(file.path));
   insist(Buffer.byteLength(raw)===file.bytes&&crypto.createHash("sha256").update(raw).digest("hex")===file.sha256,file.path);
 }
 const catalog=json("cases.json"), maps={};
 for(const p of ["predictions","predictions-a","predictions-trio","predictions-amount"]){
   Object.assign(maps,json(p+".json").data);
 }
 const groups={}; let count=0;
 for(const [k,rg] of Object.entries(catalog)){
   const ids=new Map(maps[k].map(o=>[o.id,o]));
   insist(ids.size===rg.length&&ids.size===maps[k].length&&new Set(rg.map(o=>o.id)).size===rg.length,k);
   groups[k]=rg.map(r=>{const pred=ids.get(r.id);insist(pred,r.id);count++;return {...r,pred}});
 }
 const x=json("audit-first.json"),y=json("audit-second.json"),z=json("audit-amount.json");
 const arms1=["A","B","C"],arms2=arms1.concat(["D","E"]);
 const d1=groups.east.concat(groups.west),d2=groups.a.concat(groups.b);
 insist(same(score(d1),x.raw),"first raw");
 const clean=d1.filter(r=>r.index!=="W10").map(r=>{
   const q=x.items.find(a=>a.id===r.id);
   insist(q.strictBeforeCount<=r.before.length&&q.strict,"invalid timing");
   if(q.strictBeforeCount===r.before.length)insist(same(q.strict,r.pred.pre),"unmodified");
   if(!q.strictBeforeCount)insist(same(q.strict,r.pred.entry),"entry only");
   return {...r,pred:{entry:r.pred.entry,pre:q.strict}};
 });
 insist(same(score(clean),x.strict),"first strict");
 insist(same(score(groups.pairs,arms1,"synthetic"),x.synthetic),"pairs");
 insist(same(score(d2,arms2),y.raw),"second raw");
 const people=d2.filter(r=>!["A7","B4"].includes(r.index));
 insist(same(score(people,arms2),y.individual),"individual");
 insist(same(score(people.filter(r=>r.index!=="A1"),arms2),y.stage),"stage");
 insist(same(score(groups.trio,arms2,"synthetic"),y.synthetic),"trios");
 // No entry text in this diagnostic. The published predictions intentionally store pre only.
 for(const x of groups.amount){insist(!x.entry.length,"unexpected entry");x.pred.entry=Object.fromEntries(arms2.map(k=>[k,{level:"review"}]))}
 for(const form of ["zh","num"])insist(same(score(groups.amount.filter(r=>r.form===form),arms2,"synthetic").pre,z[form]),form);
 const amountAudit=rows=>{
 const amounts={'三百零八':'308','八十八':'88','两百':'200','十五':'15','六十':'60','兩百五十':'250','九十九':'99','壹仟貳佰':'1200','二十六':'26','壹佰捌拾':'180','三十八':'38','四十五':'45'};
 const arms=['A','B','C','D','E'],groups=[...new Set(rows.map(x=>x.twin))],pairs=[];
 for(const k of groups){
  const g=rows.filter(r=>r.twin===k),z=g.find(x=>x.form==='zh'),n=g.find(x=>x.form==='num');
  if(g.length!==2||!z||!n||z.level!==n.level||z.pair!==n.pair||z.entry.length||n.entry.length)throw Error('Bad twin');
  const zh=JSON.stringify(z.before),num=JSON.stringify(n.before),a=Object.keys(amounts).find(t=>zh.includes(t)&&zh.replace(t,amounts[t])===num);
  if(!a)throw Error('non-equivalent twin '+k);
  pairs.push({twin:k,topic:z.group,pair:z.pair,zh:z.id,num:n.id,amount:a,target:z.level,out:Object.fromEntries(arms.map(a=>[a,[z.pred.pre[a].level,n.pred.pre[a].level]]))});
 }
 const stats={};
 for(let a of arms){
  const count=f=>pairs.filter(x=>f(...x.out[a],x.target)).length;
  stats[a]={same:count((x,y)=>x===y),bothRight:count((x,y,t)=>x===t&&y===t),sameWrong:count((x,y,t)=>x===y&&y!==t),zhOnlyFails:count((x,y,t)=>x!==t&&y===t),numOnlyFails:count((x,y,t)=>x===t&&y!==t),differentBothWrong:count((x,y,t)=>x!==y&&x!==t&&y!==t)};
 }
 return {amounts,stats,pairs}
};
 const t=amountAudit(groups.amount);
 insist(same(t.stats,z.stats)&&same(t.pairs,z.pairs),"twin comparison");
 insist(count===239,"count");
 return {rows:count,files:manifest.files.length,paired:groups.pairs.length/2,trios:groups.trio.length/3,amountTwins:z.pairs.length,ok:true};
}
console.log(JSON.stringify(verify()));
