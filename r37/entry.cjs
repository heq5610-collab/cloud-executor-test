"use strict";
// Add the missing entry column only. The frozen wrapper tests parts.length===3
// AFTER removing id, so cannot materialize entry for [id,entry,before].
module.exports=(rules,prior,rows)=>rules.predict(rows.map(([id,a,b])=>{
 if(typeof b!=="string")throw Error("stages");return [id,a];
}),prior).map(r=>({id:r.id,entry:r.pre}));
