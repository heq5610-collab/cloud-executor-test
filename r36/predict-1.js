"use strict";
function predict2(rows,old,v1,v2,driver){
 const first=driver.predict(rows,old,v1),second=driver.predict(rows,old,v2);
 return first.map((row,i)=>{
  const out={id:row.id};
  for(const s of ["entry","pre"])out[s]={...row[s],D:second[i][s].B,E:second[i][s].C};
  return out;
 });
}
module.exports={predict2};