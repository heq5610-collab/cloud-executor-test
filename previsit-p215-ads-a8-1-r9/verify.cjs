// Offline only. Tokens are local pseudonyms. Time is in integer UTC milliseconds.
// The reviewer must authenticate evidence and provide verified fields before use.
function review(id,orders,events,complete=false){
 const token=x=>typeof x==='string'&&!!x.trim()
 const key=x=>JSON.stringify([x.case,x.channel,x.tx])
 const valid=x=>x.case===id&&token(id)&&['WX','ALI'].includes(x.channel)&&token(x.tx)
 const groups=new Map(), out=[], blocked=[]
 for(const x of orders.filter(x=>valid(x)&&x.receipt===true)){
  const k=key(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)
 }
 const owners=new Map()
 for(const x of events.filter(x=>valid(x)&&token(x.msg)&&x.original===true)){
  if(!owners.has(x.msg))owners.set(x.msg,new Set())
  owners.get(x.msg).add(JSON.stringify([key(x),x.at,x.speaker,x.term,x.direct]))
 }
 for(const [k,list] of groups){
  const p=list[0]
  if(!Number.isSafeInteger(p.at)||!Number.isSafeInteger(p.fen)||p.fen<=0||
    list.some(x=>x.fen!==p.fen||x.at!==p.at||x.paid!==true)||!list.some(x=>x.credited===true)){
    blocked.push(k);continue
  }
  const names=new Set(list.filter(x=>x.merchantChecked===true&&x.role==='payee'&&token(x.name)).map(x=>x.name.trim()))
  const links=events.filter(x=>valid(x)&&key(x)===k&&token(x.msg)&&x.original===true&&owners.get(x.msg)?.size===1&&
    x.direct===true&&token(x.speaker)&&token(x.term)&&Number.isSafeInteger(x.at)&&x.at<p.at)
  out.push({k,at:p.at,fen:p.fen,merchant:names.size===1?[...names][0]:null,conflict:names.size>1,
    links:[...new Set(links.map(x=>x.msg))],stage:'UNKNOWN'})
 }
 out.sort((a,b)=>a.at-b.at)
 if(complete===true&&!blocked.length&&out.length&&out[0].at!==out[1]?.at){
  out[0].stage='FIRST'
  for(const x of out.slice(1))x.stage='LATER'
 }
 return {out,blocked}
}
const a={case:'A',channel:'WX',tx:'x',at:100,fen:200,paid:true,receipt:true,credited:true,role:'payee',merchantChecked:true,name:'Test'}
const b={...a,tx:'y',at:200}
const m={case:'A',channel:'WX',tx:'x',msg:'m',original:true,direct:true,speaker:'s',term:'condition',at:80}
const n={...m,msg:'n',tx:'y',at:180}
const tests=[
 [[],[],[0,0,0]],
 [[a,b],[m,n],[2,2,2]],
 [[a,a],[m,m],[1,1,1]],
 [[a,{...a,fen:300}],[m],[0,0,0]],
 [[a],[{...m,case:'B'}],[1,0,1]],
 [[a],[{...m,at:110}],[1,0,1]],
 [[a],[{...m,direct:false}],[1,0,1]],
 [[a],[{...m,speaker:''}],[1,0,1]],
 [[{...a,role:'provider'}],[m],[1,1,0]],
 [[a,{...a,channel:'ALI'}],[m],[2,1,2]],
 [[{...a,paid:false}],[m],[0,0,0]],
 [[b,a],[m,n],[2,2,2,'FIRST','LATER'],true],
 [[a,b],[m,{...n,msg:'m'}],[2,0,2]],
 [[a],[{...m,at:100}],[1,0,1]],
 [[a,{...a,name:'Other'}],[m],[1,1,0]],
 [[{...a,credited:false}],[m],[0,0,0]]
]
const results=tests.map(([p,c,expected,full],i)=>{
 const {out}=review('A',p,c,full)
 const actual=[out.length,out.filter(x=>x.links.length).length,out.filter(x=>x.merchant).length,...(full?out.map(x=>x.stage):[])]
 return {test:i+1,expected,actual,pass:JSON.stringify(expected)===JSON.stringify(actual)}
})
if(typeof module!=='undefined')module.exports={review,results}
if(typeof require!=='undefined'&&require.main===module)console.log(JSON.stringify(results))
