"use strict";
function verify(files,hash){
 const data=k=>JSON.parse(files[k+".json"]);
 const requireTrue=(v,key)=>{if(!v)throw Error(key)};
 const seal=data("seal"),names=Object.keys(seal.sha256);
 requireTrue(JSON.stringify(Object.keys(files).sort())===JSON.stringify([...names,"seal.json"].sort()),"inventory");
 for(const n of names)requireTrue(hash(files[n])===seal.sha256[n],n);
 const a=data("audit"),e=data("evidence"),c=data("guard-results");
 for(const [j,s] of ["","2"].entries()){
   const lock=data(j?"supplement":"protocol"),p=data("predictions"+s),labels=data("answers"+s);
   requireTrue(hash(files["answers"+s+".json"])===lock.commitment&&a.answerHashes[j]===lock.commitment,"commitment");
   requireTrue(hash(files["predictions"+s+".json"])===a.predictionHashes[j],"prediction");
   const rows=data("score"+s);
   requireTrue(p.length===3&&rows.length===4&&labels.length===3,"scope");
   for(const [i,q] of rows.entries()){
     const out={raw:0,unique:0,exact:0,missed:0,unmatched:0,targets:0};
     for(const [r,im] of p.entries()){
       const gt=labels[r].reference,obs=im[q.detector];
       requireTrue(im.id===labels[r].id&&im.id===lock.items[r].id&&Object.keys(obs.bands).length===5,"id");
       const hits=q.method==="full"?obs.full:Object.values(obs.bands).flat();
       const dedup=[...new Map(hits.map(h=>[[h.x,h.y,h.candidate].join("/"),h])).values()];
       const found=new Set();
       for(const [x,y,v] of gt){
         const index=dedup.findIndex((h,k)=>!found.has(k)&&Math.abs(h.x-x)<=20&&Math.abs(h.y-y)<=12&&h.candidate===v);
         if(index>=0)found.add(index);
       }
       out.raw+=hits.length;out.unique+=dedup.length;out.targets+=gt.length;out.exact+=found.size;
       out.missed+=gt.length-found.size;out.unmatched+=dedup.length-found.size;
       requireTrue(q.items[r].exact===found.size,"item count");
     }
     for(const k of Object.keys(out))requireTrue(out[k]===q.totals[k]&&out[k]===a[j?"second":"first"].counts[i][2][k],"totals");
   }
   for(const v of Object.values(c[j]).flat())requireTrue(v.amount===null&&v.payee===null&&v.payment==="UNKNOWN"&&v.refund==="UNKNOWN","safety");
 }
 requireTrue(data("fit-labels").flat().length===9&&data("glyphs").length===52,"fit size");
 const status=c[0].revised.flatMap(v=>v.fullStatuses.map(y=>y[0]));
 requireTrue(status.filter(x=>x==="SAME_READING_NOT_VERIFIED").length===9&&c[0].revised[0].anyConflict,"agreement");
 const [cl,ad]=e.newClues;
 requireTrue(!cl.complaintId&&!cl.addToLoss&&!cl.addToTianwanCases&&cl.amountsCNY.reduce((n,v)=>n+v,0)===cl.claimedTotalCNY&&ad.paid===null,"leads");
 requireTrue(e.distributions.length===4&&new Set(e.distributions.map(v=>v.excerptSHA256)).size===1,"snippets");
 requireTrue(e.licenses.filter(v=>v.number).length===4&&e.licenses.length===5,"licenses");
 return {status:seal.status,files:names.length+1,first:data("score").map(x=>x.totals.exact),second:data("score2").map(x=>x.totals.exact)};
}
if(typeof module!=="undefined")module.exports=verify;
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
 const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
 const files=Object.fromEntries(fs.readdirSync(__dirname).map(n=>[n,fs.readFileSync(path.join(__dirname,n),"utf8")]));
 if(process.argv[2]&&process.argv[2]!==hash(files["seal.json"]))throw Error("wrong seal");
 console.log(verify(files,hash));
}
