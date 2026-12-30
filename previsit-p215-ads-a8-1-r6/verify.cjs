function audit(caseId,rows){
 const groups=new Map(), conflict=[],accepted=[]
 for(const x of rows){
  if(x.caseId!==caseId||x.checked!==true||!['WX','ALI'].includes(x.channel)||typeof x.tx!=='string'||!x.tx.trim())continue
  const key=JSON.stringify([caseId,x.channel,x.tx])
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(x)
 }
 for(const [key,list] of groups){
  const payments=list.filter(x=>x.kind==='payment')
  if(!payments.some(x=>x.state==='PAID'))continue
  const names=new Set(payments.filter(x=>x.payeeVerified===true&&typeof x.payee==='string'&&x.payee.trim()).map(x=>x.payee.trim()))
  const fen=payments[0].fen
  if(!Number.isSafeInteger(fen)||fen<=0||names.size>1||payments.some(x=>x.fen!==fen||x.state!=='PAID')){conflict.push(key);continue}
  let bad=false
  const credited=new Map()
  for(const x of list.filter(x=>x.kind==='refund'&&x.creditChecked===true)){
   if(typeof x.refundId!=='string'||!x.refundId.trim()||!Number.isSafeInteger(x.fen)||x.fen<=0||credited.has(x.refundId)&&credited.get(x.refundId)!==x.fen)bad=true
   credited.set(x.refundId,x.fen)
  }
  const total=[...credited.values()].reduce((a,b)=>a+b,0)
  if(bad||total>fen){conflict.push(key);continue}
  accepted.push({key,fen,merchant:[...names][0]||'UNKNOWN',creditedFen:total||'UNKNOWN'})
 }
 return {accepted,conflict}
}
const p={caseId:'A',channel:'WX',checked:true,tx:'T',fen:100,kind:'payment',state:'PAID',payee:'Example',payeeVerified:true}
const r={...p,kind:'refund',creditChecked:true,refundId:'R',fen:30}
const tests=[
 [[p,{...p,tx:'T2'}],[2,0,'Example','UNKNOWN']],
 [[p,p],[1,0,'Example','UNKNOWN']],
 [[p,{...p,fen:101}],[0,1]],
 [[{...p,payeeVerified:false,service:'Other',shortName:'Shop'}],[1,0,'UNKNOWN','UNKNOWN']],
 [[{...p,caseId:'B'}],[0,0]],
 [[p,{...p,channel:'ALI'}],[2,0,'Example','UNKNOWN']],
 [[p,{...r,state:'SUCCESS',creditChecked:false}],[1,0,'Example','UNKNOWN']],
 [[p,r,r],[1,0,'Example',30]],
 [[p,{...r,fen:101}],[0,1]],
 [[{...p,checked:false}],[0,0]],
 [[{...p,tx:null,merchantOrder:'T'}],[0,0]],
 [[{...p,state:'UNPAID'}],[0,0]]
]
const results=tests.map(([rows,expected],i)=>{
 const {accepted:a,conflict:c}=audit('A',rows)
 const actual=[a.length,c.length,...(a.length?[a[0].merchant,a[0].creditedFen]:[])]
 return {test:i+1,expected,actual,pass:JSON.stringify(actual)===JSON.stringify(expected)}
})
if(typeof module!=='undefined')module.exports={audit,results}
if(typeof require!=='undefined'&&require.main===module)console.log(JSON.stringify(results))
