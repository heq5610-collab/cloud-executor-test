"use strict";
const first=require("./predict.cjs"),{revise}=require("./refine.cjs");
function predict(rows){
 const raw=first.predict(rows);
 return raw.map((p,i)=>({...p,r401:revise(rows[i][1],p.r40)}));
}
module.exports={predict};
