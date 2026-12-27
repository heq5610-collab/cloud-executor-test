"use strict";
// Private, offline synthetic research. No payment, upload or deployment API.
const p20=require("../tianyan-v03-r20/structured.js");
const p21=require("../r21/scope.js").extract;
const f22=require("../r22/fusion.js");
const f23=require("../r23/route.js");
const f25=require("../r25/state.js");
const f26=require("../r26/state.js");
const f27=require("../r27/fields.js");
const f28=require("../r28/fields.js");
const check=require("../r30/structured.js");
const parse=require("../r31/layout-c1.js");
const ocr=require("./ocr-c1.js");
const resolve=require("./resolve-c.js");
const base=t=>f23(t,f22(t,p20.extract(t),p21(t),p21)).hybrid;
function reviewSyntheticText(text){
 if(typeof text!=="string"||text.length>100000)throw TypeError("short synthetic text required");
 const parent=f28(text,base,f25,f26,f27);
 return ocr(text,parent,parse,check,resolve);
}
module.exports={reviewSyntheticText};
