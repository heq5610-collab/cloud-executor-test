"use strict";
const {predict:prior}=require("../r39/predict-1.cjs");
const {classify}=require("./rules.cjs");
function predict(rows){
 const before=prior(rows);
 return rows.map(([id,text],i)=>({id,r391:before[i].r391,r40:classify(text)}));
}
module.exports={predict};
