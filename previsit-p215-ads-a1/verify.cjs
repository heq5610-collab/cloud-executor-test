"use strict";
// 离线核对固定提交目录下的文件和结构化汇总。不会重新访问来源。
// 先通过可信的固定提交/外部回执核对 seal.json 自身，再执行本脚本。
function stats(input,hash) {
  const cases=JSON.parse(input["cases.json"]), vids=JSON.parse(input["video-index.json"]).records,
        money=JSON.parse(input["money.json"]), sources=JSON.parse(input["sources.json"]).sources;
  const rows=cases.records, freq=Object.fromEntries(cases.searchProtocol.terms.map(k=>[k,rows.filter(x=>x.matched.includes(k)).length]));
  const unique=l=>new Set(l).size;
  const days=rows.map(r=>r.published).sort();
  const sourceIDs=new Set([...sources.map(x=>x.id),...rows.map(x=>x.id),"video-index.json","TW-D29-A"]);
  if (rows.some(r=>!r.url.includes("/view/"+r.id)||r.matched.some(k=>!(k in freq))) ||
    vids.some(v=>!v.url.endsWith("/"+v.videoId)||hash(v.indexTitle)!==v.titleSHA256) ||
    money.links.some(x=>x.refs.split("/").some(ref=>!sourceIDs.has(ref))) ||
    cases.readings.some(x=>!rows.some(y=>y.id===x.case))) throw Error("Invalid reference or title");
  const out={
    complaintPages:rows.length,uniqueComplaintIDs:unique(rows.map(x=>x.id)),
    firstPostDays:unique(days),months:unique(days.map(x=>x.slice(0,7))),from:days[0],to:days[days.length-1],
    postsOnDec27:days.filter(x=>x==="2026-12-27").length,postsOnDec28:days.filter(x=>x==="2026-12-28").length,
    terms:freq,zeroMatches:rows.filter(x=>!x.matched.length).length,
    samePageAdAndDouyin:rows.filter(x=>x.matched.includes("抖音")&&x.matched.includes("广告")).length,
    platformTicketUnknown:rows.filter(x=>x.platformAdTicket==="UNKNOWN").length,
    paidPlacementUnknown:rows.filter(x=>x.paidPlacement==="UNKNOWN").length,
    uniqueVideoIDs:unique(vids.map(x=>x.videoId)),dateAfterMar1:vids.filter(v=>v.indexPublished.slice(0,10)>"2026-03-01").length,
    indexTitlesHashVerified:vids.length,readableOriginals:vids.filter(v=>v.directTextReadable).length,
    availableAdIDs:vids.filter(v=>v.adId!=null).length,availableShowTimes:vids.filter(v=>v.impressionTime!=null).length,
    referenceTable:sources.length,publicText:sources.filter(x=>x.read==="PUBLIC_TEXT").length,indexOnly:sources.filter(x=>x.read==="INDEX_ONLY").length,
    uniqueURLs:unique([...rows,...vids,...sources].map(x=>x.url)),
    financialTests:money.links.length,nullFinancialFields:money.links.reduce((n,x)=>n+["verifiedTransfer","verifiedCounterparty","verifiedAmount","sharePercent"].filter(k=>x[k]===null).length,0)
  };
  if (out.complaintPages!==out.uniqueComplaintIDs || out.referenceTable!==unique(sources.map(x=>x.id)) || out.uniqueVideoIDs!==vids.length) throw Error("Duplicates");
  return out;
}
function verify(read, list, sha) {
  const manifest=JSON.parse(read("seal.json"));
  const names=Object.keys(manifest.sha256).sort(), input={};
  if (!names.length || JSON.stringify([...names,"seal.json"].sort())!==JSON.stringify(list.slice().sort())) throw Error("Unexpected or missing files");
  for (const name of names) {
    if (!/^[a-zA-Z0-9_-]+\.(md|cjs|json)$/.test(name)) throw Error("Unexpected name");
    input[name]=read(name);
    if (sha(input[name])!==manifest.sha256[name]) throw Error("SHA-256 mismatch: "+name);
  }
  const expected=JSON.parse(input["audit.json"]);
  const actual=stats(input,sha);
  if (JSON.stringify(actual)!==JSON.stringify(expected.stats)) throw Error("Aggregate mismatch");
  if (expected.contentBase!==manifest.base || expected.branch!==manifest.branch) throw Error("Wrong branch or base");
  return {checked:names.length,sealSHA256:sha(read("seal.json")),result:"MATCH",stats:actual};
}
if (typeof module!=="undefined") {
  module.exports=verify;
  if(require.main===module) {
    const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
    const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
    console.log(JSON.stringify(verify(read,fs.readdirSync(__dirname),s=>crypto.createHash("sha256").update(s,"utf8").digest("hex")),null,2));
  }
}
