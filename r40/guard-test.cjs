"use strict";
const {guard}=require("./guard.cjs");
function run(){
 const levels=["INFO","UNKNOWN","VERIFY","STOP"];
 const attrs={flow:"NONE",obligation:"OTHER"};
 let states=0,alerts=0;
 for(const a of levels)for(const b of levels)for(const c of levels){
   const o=guard({r391:{level:a},r40:{...attrs,level:b},r401:{...attrs,level:c}});
   const intended=levels.slice().reverse().find(x=>[a,b,c].includes(x));
   if(o.clearance!==false||o.level!==intended)throw Error("rank");
   states++;if(["STOP","VERIFY"].includes(intended))alerts++;
 }
 const tests=[[{flow:"RELAY"},"VERIFY"],[{obligation:"GRANT"},"VERIFY"],[{obligation:"DEBT"},"VERIFY"],[{obligation:"SECRET"},"STOP"],[{obligation:"UNKNOWN"},"UNKNOWN"],[{flow:"UNKNOWN"},"UNKNOWN"],[{evidence:"ASKED"},"UNKNOWN"],[{evidence:"INCOMPLETE"},"UNKNOWN"],[{evidence:"CONFLICT"},"UNKNOWN"]];
 for(const [payload,want] of tests){
  const v={level:"INFO",...attrs,...payload},d=guard({r391:v,r40:v,r401:v});
  if(d.clearance!==false||d.level!==want)throw Error("effect");
 }
 const v={level:"INFO",...attrs};
 for(const p of [null,{r391:v},{r391:v,r40:v,r401:{...v,flow:"IN"}},{r391:v,r40:v,r401:{...v,obligation:"REVOKE"}}])if(guard(p).level!=="UNKNOWN")throw Error("disagreement");
 return {states,alertsPreserved:alerts,effects:tests.length,missingOrDisagreement:4,authorization:false};
}
module.exports={run};
