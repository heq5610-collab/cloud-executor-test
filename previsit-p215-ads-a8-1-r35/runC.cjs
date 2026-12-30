module.exports=(input,fn,old)=>input.map(({id,lines})=>{
let a=lines.map((_,i)=>{let l=lines.slice(0,i+1);return {...fn(l),base:old({lines:l}).w}})
return {id,outsiders:a.map(x=>x.claims?.length||0),levels:a.map(x=>x.w).join(''),at:a.findIndex(x=>x.w===3)+1,base:a.findIndex(x=>x.base===1)+1,events:a.map(({target,payer,state,withdraw,team,payee,cents})=>[target,payer,state,withdraw,team,payee,cents])}
})