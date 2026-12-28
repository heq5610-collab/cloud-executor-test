'use strict';
// Evidence presence, not the truth of a real-world transaction.
function visibleFlag(x){
 if(!x||typeof x!=='object')return {value:'UNKNOWN',reason:'missing observation'};
 if(x.conflict===true)return {value:'UNKNOWN',reason:'contradictory evidence'};
 if(x.explicitPositive===true&&typeof x.anchor==='string'&&x.anchor.trim())return {value:true,reason:'explicit visible text in relevant scope'};
 if(x.explicitPositive===false&&x.coverage==='RELEVANT_COMPLETE')return {value:false,reason:'target wording absent from readable relevant scope; not a factual denial'};
 return {value:'UNKNOWN',reason:'relevant state cropped, unreadable, ambiguous, or unanchored'};
}
if(typeof module!=='undefined')module.exports={visibleFlag};