function score(g,p){
 let matrix={};for(let a of ["ALERT","CLEAR","CHECK"])matrix[a]={ALERT:0,CLEAR:0,CHECK:0};
 if(g.length!==24||p.length!==24)throw Error("count");
 g.forEach((a,i)=>matrix[a][p[i]]++);
 const count=a=>g.filter(x=>x===a).length,A=count("ALERT"),N=count("CLEAR");
 return {matrix,miss:[A-matrix.ALERT.ALERT,A],falseAlert:[matrix.CLEAR.ALERT,N],abstain:[p.filter(x=>x==="CHECK").length,p.length],serviceAbstain:[matrix.CLEAR.CHECK,N],early:[matrix.ALERT.ALERT,A],errors:g.flatMap((x,i)=>x===p[i]?[]:[i+1])};
}
if(typeof module!=="undefined")module.exports=score;
