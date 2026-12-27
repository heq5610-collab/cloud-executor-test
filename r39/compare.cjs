"use strict";
function compare(pred,key,evaluate,synthetic){
 const score=(base,test)=>evaluate(pred.map(x=>({id:x.id,r38:x[base],r39:x[test]})),key,true,synthetic?key.map(([id,t,p,f])=>[id,f]):[]);
 const {r38,r39,risk,normal,direction}=score("r38","r391");
 const other=score("r39","r391");
 const joint=v=>synthetic?pred.filter(x=>key.some(y=>y[0]===x.id&&y[1]===x[v].label&&y[3]===x[v].flow)).length:null;
 return {r38,r39:other.r38,r391:r39,deltaVs38:{risk,normal},deltaVs39:{risk:other.risk,normal:other.normal},...(synthetic?{direction39:score("r38","r39").direction,direction391:direction,joint39:joint("r39"),joint391:joint("r391")}:{})};
}
module.exports={compare};
