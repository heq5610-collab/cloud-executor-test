// Offline adapter for the archived R9 review function. No network or credential access.
// Input is a manually verified, per-case payment ledger, not raw bill or OCR output.
// IndependentCount counts distinct settled payment IDs, not rows. Times in UTC ms.
function guarded(review,id,rows,events,complete=false,independentCount=null){
 const ok=x=>typeof x==='string'&&!!x.trim()
 if(!ok(id))throw Error('case token required')
 const excluded=[],clean=[]
 rows.forEach((x,i)=>{
  if(ok(x.case)&&x.case!==id)return
  const why=!ok(x.case)?'case':!['WX','ALI'].includes(x.channel)?'channel':!ok(x.tx)||x.tx.trim()!==x.tx?'id':
    x.kind!=='payment'?'non_payment':x.receipt!==true||x.paid!==true?'receipt':
    !Number.isSafeInteger(x.at)||x.at<=0?'time':
    !Number.isSafeInteger(x.cashFen)||x.cashFen<=0||x.cashVerified!==true?'cash':
    x.credited!==true?'credit':null
  if(why){excluded.push({i,why});return}
  clean.push({...x,fen:x.cashFen,merchantChecked:x.merchantChecked===true&&x.registryMatch===true&&x.role==='payee'})
 })
 const result=review(id,clean,events,false)
 const out=result.out
 const allow=complete===true&&!excluded.length&&!result.blocked.length&&!out.some(x=>x.conflict)&&
  Number.isSafeInteger(independentCount)&&independentCount===out.length&&out.length>0&&out[0].at!==out[1]?.at
 if(allow)out.forEach((x,i)=>x.stage=i?'LATER':'FIRST')
 return {...result,excluded,allow}
}
function checks(review){
 const a={case:'TEST',tx:'a',at:1,channel:'WX',kind:'payment',receipt:true,paid:true,credited:true,fen:120,cashFen:100,cashVerified:true,role:'payee',name:'EXAMPLE',merchantChecked:true,registryMatch:true}
 const b={...a,tx:'b',at:2}
 const cases=[
  [[{...a,receipt:false},b],false,1],[[{...a,tx:''},b],false,1],[[{...a,channel:'other'},b],false,1],
  [[{...a,case:'OTHER'},b],true,1],[[{...a,cashFen:null},b],false],
  [[{...a,couponFen:20},b],true],[[{...a,registryMatch:false},b],true],
  [[{...a,kind:'refund'},b],false],[[{...a,kind:'revoked'},b],false],
  [[a,{...a,name:'OTHER'},b],false],[[a,b],false,2,false],[[b,a],true],[[a,{...b,at:1}],false],
  [[{...a,credited:false},b],false],[[a,b],false,3]]
 return cases.map(([rows,expected,n=2,all=true],i)=>{
  const g=guarded(review,'TEST',rows,[],all,n)
  const stages=g.out.map(x=>x.stage)
  const actual=g.allow
  const pass=expected===actual&&(expected?stages[0]==='FIRST'&&stages.slice(1).every(s=>s==='LATER'):stages.every(s=>s==='UNKNOWN'))&&
   (i!==5||g.out[0].fen===100)&&(i!==6||g.out[0].merchant===null)
  return {test:i+1,expected,actual,stages,excluded:g.excluded,pass}
 })
}
if(typeof module!=='undefined')module.exports={guarded,checks}
if(typeof require!=='undefined'&&require.main===module){
 const {review}=require('../previsit-p215-ads-a8-1-r9/verify.cjs')
 const r=checks(review);console.log(JSON.stringify(r,null,2));if(r.some(x=>!x.pass))process.exitCode=1
}
