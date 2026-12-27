"use strict";
// Offline demonstration. Only synthetic, manually structured data. Not OCR.
const check=require("./structured.js");
const order={
 contract:"合成甲方",payee:"合成乙方",order:"DEMO-0001",fee:"演示服务费",
 review:"2032-01-01",declared:true,
 documents:[{
 timing:"PRE",seen:"2032-01-01",grantor:"合成甲方",agent:"合成乙方",order:"DEMO-0001",fee:"演示服务费",
 start:"2031-12-01",end:"2032-01-01",revoked:null
 }]
};
console.log(check(order));
