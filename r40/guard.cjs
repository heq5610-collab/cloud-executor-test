"use strict";
// Post-audit guard for reviewing a three-way prediction. No production integration.
// Only outputs advice. Never authorizes a payment. No data retrieval.
const ordinal={INFO:0,UNKNOWN:1,VERIFY:2,STOP:3};
function guard(p){
 const versions=["r391","r40","r401"];
 const valid=v=>v&&typeof v.level==="string"&&Object.hasOwn(ordinal,v.level);
 const advice=(level,reason)=>({level,reason,clearance:false});
 const present=versions.map(k=>p?.[k]).filter(valid);
 if(present.some(v=>v.level==="STOP"))return advice("STOP","PRESERVE_STOP");
 if(present.some(v=>v.level==="VERIFY"))return advice("VERIFY","PRESERVE_VERIFY");
 if(present.length<3||present.some(v=>v.level==="UNKNOWN"))return advice("UNKNOWN","INCOMPLETE");
 const [one,two]=[p.r40,p.r401];
 if(!["NONE","OUT","IN","RELAY"].includes(one.flow)||one.flow!==two.flow||
    !["DEBT","SECRET","GRANT","REVOKE","OTHER"].includes(one.obligation)||one.obligation!==two.obligation)
    return advice("UNKNOWN","UNRESOLVED_EFFECT");
 if(one.obligation==="SECRET")return advice("STOP","CHECK_SECRET");
 if(one.flow==="RELAY"||one.obligation==="DEBT"||one.obligation==="GRANT")return advice("VERIFY","CHECK_COMMITMENT");
 if([one,two].some(v=>["CONFLICT","ASKED","INCOMPLETE"].includes(v.evidence)))return advice("UNKNOWN","INSUFFICIENT_AUTHORITY");
 return advice("INFO","NO_AUTOMATIC_CLEARANCE");
}
module.exports={guard};
