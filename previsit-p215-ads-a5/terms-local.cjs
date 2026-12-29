"use strict";
// Private offline reproduction only. Input PNGs stay outside the repository.
const fs=require("node:fs"),cfg=require("./protocol.json");
const hash=x=>require("node:crypto").createHash("sha256").update(x).digest("hex");
if(process.argv.length!==6)throw Error("Four matching RGB PNG frames required");
const modules=Object.entries(cfg.prior).map(([name,sha])=>{
 const p="../previsit-p215-"+name;
 if(hash(fs.readFileSync(require.resolve(p)))!==sha)throw Error(name);
 return require(p);
});
const [rgb,,decimal,features,,glyphs]=modules;
const frames=process.argv.slice(2).map(p=>rgb().decode(fs.readFileSync(p)));
if(!frames.every(f=>f.w===512&&f.h===1108))throw Error("Unexpected geometry");
const scan=require("./terms.cjs")(frames.shift(),rgb,decimal,require("./labels.cjs"),features,glyphs,cfg.zones);
const result=frames.map(scan),digest=hash(JSON.stringify(result));
console.log({matchesRecordedDigest:digest===require("./terms-results.json").hashCompact,
 full:result.map(r=>r.full.length),merged:result.map(r=>r.pooled.length)});
