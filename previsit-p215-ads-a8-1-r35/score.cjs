module.exports=(key,pred)=>{
const fields=['target','payer','state','withdraw','team','payee','cents']
let rows=key.map(k=>{
let {at,base,levels,events}=pred.find(x=>x.id===k.id)
let classify=n=>k.t?(!n?'miss':n<k.t?'early':n>k.t?'late':'hit'):n?'fp':'ok'
let fail=k.t?fields.filter((f,i)=>events[k.t-1][i]!==k[f]):[]
return {id:k.id,pair:k.pair,stage:k.stage,at,t:k.t,result:classify(at),old:classify(base),check:levels.includes('2'),fail,full:k.t===at&&!fail.length}
})
let count=(a,f)=>a.filter(f).length
let stats=a=>Object.fromEntries(['result','old'].map(f=>[f,Object.fromEntries(['hit','miss','early','late','ok','fp'].map(r=>[r,count(a,x=>x[f]===r)]))]))
let pos=rows.filter(x=>x.t)
return {all:stats(rows),first:stats(rows.filter(x=>x.stage==='first')),next:stats(rows.filter(x=>x.stage==='next')),check:count(rows,x=>x.check),controlCheck:count(rows,x=>!x.t&&x.check),correct:fields.map(f=>[f,count(pos,x=>!x.fail.includes(f))]),full:count(pos,x=>x.full),pairs:count(pos,x=>x.full&&rows.some(y=>!y.t&&y.pair===x.pair&&y.full)),rows}
}