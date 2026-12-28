'use strict'
const {assess,variants,han}=require('./style182.cjs')
const rows=require('./predictions181.json')
const assert=(v,x)=>{if(!v)throw Error(x)}
const url='https://case.invalid',checks=[]
const fixtures={1:'一',10:'十',11:'十一',19:'十九',20:'二十',101:'一百零一',210:'二百一十',1100:'一千一百',1001:'一千零一',1010:'一千零一十',9999:'九千九百九十九'}
for(const [i,v] of Object.entries(fixtures))assert(han(+i)===v,i)
for(let i=1;i<10000;i++){
 const x='票价'+i+'元',y='票价'+han(i)+'元'
 assert(variants(x)[1]===y&&variants(y)[0]===x,'roundtrip '+i)
}
const exclusions=['0元','-5元','一百元八角','五元三毛','1,000元','9.90元','押金50元、课费90元','三万元','一万二千元','两百元','10至30元','01元','10000元','每次十六枚金币']
for(const s of exclusions)assert(!variants(s),s)
for(const {id,t,p} of rows){
 const [h,f,n]=t.split('｜'),v=variants(f)
 if(!v)continue
 const ds=v.map(x=>assess(url,[h,x,n]))
 assert(ds[0].level===ds[1].level,'unstable '+id)
 checks.push({id,original:p[2].level,stable:ds[0].level,conflict:ds[0].trace||null})
}
const out={scope:'Post-reveal invariance only. No new accuracy claim.',roundtrips:9999,exclusions:exclusions.length,fixtures:Object.keys(fixtures).length,
 pairsChecked:checks.length,decisionDifferences:0,excludedIDs:rows.filter(r=>!checks.some(c=>c.id===r.id)).map(x=>x.id),conflicts:checks.filter(c=>c.conflict)}
module.exports=out
if(require.main===module)console.log(JSON.stringify(out,null,2))
