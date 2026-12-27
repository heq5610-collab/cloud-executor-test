"use strict";
function score(pred,keys,stage="pre"){
 const ref=new Map(keys.map(([id,label,pair])=>[id,{label,pair}]));
 if(ref.size!==keys.length||pred.length!==ref.size||new Set(pred.map(x=>x.id)).size!==ref.size)throw Error("count");
 const rows=pred.map(p=>({id:p.id,...ref.get(p.id),...{actual:p[stage]}}));
 const counts={},categories=["R","N","U"];
 for(const t of categories)counts[t]={R:0,N:0,U:0};
 for(const r of rows){if(!r.pair||!categories.includes(r.label)||!categories.includes(r.actual.label))throw Error("identity");counts[r.label][r.actual.label]++}
 const n=rows.length,by=t=>rows.filter(x=>x.label===t),R=by("R"),N=by("N"),U=by("U");
 const rate=(x,d)=>({x,d,pct:d?Math.round(10000*x/d)/100:null});
 const {R:r,N:c,U:u}=counts;
 const pairs=[...new Set(rows.map(x=>x.pair))],group=k=>rows.filter(x=>x.pair===k);
 if(pairs.some(k=>group(k).length!==2||group(k)[0].label===group(k)[1].label))throw Error("pair");
 return {n,counts,exact:rate(r.R+c.N+u.U,n),whole:rate(pairs.filter(k=>group(k).every(x=>x.actual.label===x.label)).length,pairs.length),
 missed:rate(r.U+r.N,R.length),falsePositive:rate(c.R,N.length),abstention:rate(r.U+c.U+u.U,n),
 effectiveCoverage:rate(r.R+r.N+c.R+c.N,R.length+N.length),unknownCorrect:rate(u.U,U.length),
 underUnknown:rate(u.R+u.N,U.length),resolvedMiss:rate(r.N,r.R+r.N),resolvedFalsePositive:rate(c.R,c.R+c.N),
 levels:Object.fromEntries(categories.map(t=>[t,Object.fromEntries(["STOP","VERIFY","INFO","UNKNOWN"].map(l=>[l,by(t).filter(x=>x.actual.level===l).length]))])),
 prior:{missed:rate(R.filter(x=>!x.actual.baselineAlert).length,R.length),falsePositive:rate(N.filter(x=>x.actual.baselineAlert).length,N.length)},
 changes:rows.filter(x=>x.label!=="U"&&x.actual.baselineAlert!==(x.actual.label==="R")).map(x=>x.id),
 errors:rows.filter(x=>x.label!==x.actual.label).map(x=>[x.id,x.label,x.actual.level,x.actual.reason])};
}
module.exports={score};
