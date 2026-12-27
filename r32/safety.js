"use strict";
module.exports=(resolve,check)=>{
 const x={contract:"甲",payee:"乙",order:"O01",fee:"代理费",review:"2026-01-25",declared:null};
 const A={id:"A",order:x.order,fee:x.fee,grantor:x.contract,agent:x.payee,seen:"2026-01-18",start:"2026-01-02",end:"2026-02-03",revoked:null,timing:"PRE"};
 const B={...A,id:"B",start:"2026-01-15",seen:"2026-01-19"}, C={...B,id:"C",start:"2026-01-20",replaces:"B"};
 const revoked={...A,revoked:"2026-01-13"};
 const old={...A,agent:"丙"},other={...B,agent:"丁"};
 const trial=[
 ["compatible",[A,{...A,agent:null}],"LINKED","COMPATIBLE_PARTIAL"],
 ["fragment-no-identity",[{...A,id:null,grantor:null},{...A,id:null}],"LINKED","COMPATIBLE_PARTIAL"],
 ["two-halves",[{...A,agent:null},{...B,grantor:null}],"PARTIAL"],
 ["same-id-halves",[{...A,agent:null},{...A,grantor:null}],"PARTIAL"],
 ["duplicate",[A,{...A,seen:"2026-01-20"}],"LINKED","DUPLICATE"],
 ["bad-copy",[A,old],"CONFLICT"],
 ["two-recipients",[A,other],"CONFLICT"],
 ["unbound-newer",[A,B],"PARTIAL"],
 ["different-order",[{...A,order:"O02"},{...A,order:null}],"CONFLICT"],
 ["expired-extension",[{...A,end:"2026-01-22"},{...A,agent:null}],"CONFLICT"],
 ["wrong-author",[A,{...B,grantor:"丙",replaces:"A"}],"CONFLICT"],
 ["missing-successor",[revoked,{...B,renews:"A",agent:null}],"PARTIAL"],
 ["correct-renewal",[revoked,{...B,renews:"A"}],"LINKED","REAUTHORIZED"],
 ["revoked-alone",[revoked],"CONFLICT"],
 ["premature-renewal",[{...revoked,revoked:"2026-01-16"},{...B,renews:"A"}],"CONFLICT"],
 ["replacement",[old,{...B,replaces:"A"}],"LINKED","REPLACED"],
 ["fork",[old,{...B,replaces:"A"},{...C,replaces:"A"}],"CONFLICT"],
 ["cycle",[{...A,replaces:"B"},{...B,replaces:"A"}],"CONFLICT"],
 ["forward-chain",[old,{...B,replaces:"A"},C],"LINKED","REPLACED"],
 ["ambiguous-target",[{...A,agent:null},A,{...B,replaces:"A"}],"PARTIAL"],
 ["unseen-successor",[revoked,{...B,renews:"A",timing:"UNKNOWN"}],"PARTIAL"],
 ["later-renewal",[revoked,{...B,renews:"A",start:"2026-02-02"}],"CONFLICT"],
 ["post-only",[{...A,timing:"POST"}],"NONE"],
 ["late-cannot-repair",[revoked,{...B,seen:"2026-01-26",renews:"A"}],"CONFLICT"],
 ["after-review-conflict-excluded",[A,{...other,seen:"2026-01-26"}],"LINKED","SINGLE"],
 ["archived-distractor",[A,{...other,timing:"HISTORY"}],"LINKED","SINGLE"],
 ["missing-revocation",[{...A,revoked:undefined}],"PARTIAL"],
 ["unreadable-date",[{...A,seen:"2026-02-30"}],"PARTIAL"],
 ["claimed-supersession-without-proof",[old,{...B,replaces:"X"}],"PARTIAL"]
 ];
 return trial.map(([name,docs,expected,why])=>{
  const out=[docs,[...docs].reverse()].map(documents=>resolve({...x,documents},check));
  return {name,expected,observed:out.map(y=>[y.proof,y.reason]),pass:out.every(y=>y.proof===expected&&(!why||why===y.reason)&&y.payment_clearance===false&&y.status==="UNKNOWN REVIEW"&&y.review_required&&(!y.witness||y.documents[y.witness-1].checks.every(c=>c==="MATCH")))};
 });
};
