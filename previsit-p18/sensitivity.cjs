'use strict'
// Post-reveal sensitivity analysis only. No change to blind labels, outputs or rules.
const rows=require('./predictions181.json'),key=require('./keys181.json')
const models=[require('../previsit-p17/dev172.cjs'),require('./p18.cjs'),require('./p181.cjs')]
const costs={三十五:35,六十九:69,四十:40,十六:16,八十:80,一百二十:120,二十八:28,三十九:39,三十:30,一百六十:160,七十六:76,五十八:58,二十五:25,二百七十:270,五十二:52,四十五:45}
function digits(f){
 const match=f.match(/([一二三四五六七八九十百]+)(元|枚金币)$/)
 if(!match||!costs[match[1]])throw Error(f)
 return f.slice(0,match.index)+costs[match[1]]+match[2]
}
const variants={
 digitFee:([h,f,n])=>[h,digits(f),n],
 noFee:([h,f,n])=>[h,'',n],
 noContext:([h,f,n])=>['',f,n],
 noPunctuation:([h,f,n])=>[h,f,n.replace(/[，。？！、]/g,'')]
}
const out={}
for(const [task,transform] of Object.entries(variants)){
 out[task]={}
 for(const [col,model] of models.entries()){
  const level=rows.map(r=>model.assess('https://case.invalid',transform(r.t.split('｜'))).level)
  const warn=l=>['S','V'].includes(l),changed=[],flip=[]
  rows.forEach(({id,p},i)=>{
   const before=p[col].level,after=level[i]
   if(before!==after)changed.push(id+':'+before+'>'+after)
   if(warn(before)!==warn(after))flip.push(id)
  })
  out[task][['dev172','p18','p181'][col]]={miss:key.filter(([r])=>!warn(level[r-1])).length,fp:key.filter(([,n])=>warn(level[n-1])).length,
   refused:level.filter(l=>l==='U').length,complete:key.filter(([a,b])=>warn(level[a-1])&&level[b-1]==='I').length,changed,flip}
 }
}
module.exports=out
if(require.main===module)console.log(JSON.stringify(out,null,2))
