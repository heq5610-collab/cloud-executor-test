'use strict'
const sha256=function sha256(s){
 const a=Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0)),L=a.length*8,k=[],h=[],u=x=>((x%1)*4294967296)>>>0;
 for(let n=2;k.length<64;n++){let p=true;for(let i=2;i*i<=n;i++)if(n%i===0){p=false;break}if(!p)continue;k.push(u(Math.cbrt(n)));if(h.length<8)h.push(u(Math.sqrt(n)))}
 a.push(128);while(a.length%64!=56)a.push(0);for(let i=7;i>=0;i--)a.push(Math.floor(L/256**i)&255);
 const r=(v,n)=>(v>>>n)|(v<<(32-n));for(let j=0;j<a.length;j+=64){let w=[];for(let i=0;i<16;i++){let p=j+4*i;w.push((a[p]<<24)|(a[p+1]<<16)|(a[p+2]<<8)|a[p+3])}
 for(let i=16;i<64;i++){let x=w[i-15],y=w[i-2];w[i]=((r(x,7)^r(x,18)^x>>>3)+w[i-16]+(r(y,17)^r(y,19)^y>>>10)+w[i-7])|0}
 let [A,B,C,D,E,F,G,H]=h;for(let i=0;i<64;i++){let t=(H+(r(E,6)^r(E,11)^r(E,25))+((E&F)^(~E&G))+k[i]+w[i])|0,z=((r(A,2)^r(A,13)^r(A,22))+((A&B)^(B&C)^(A&C)))|0;[A,B,C,D,E,F,G,H]=[(t+z)|0,A,B,C,(D+t)|0,E,F,G]}
 for(let i=0;i<8;i++)h[i]=(h[i]+[A,B,C,D,E,F,G,H][i])|0}return h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')}
const baseline=require('../previsit-p17/dev172.cjs')
const next=require('./p18.cjs')
const protocol=require('./protocol18.json')
const assert=(v,m)=>{if(!v)throw Error(m)}
const P=['dev172','p18']
const alert=x=>x==='V'||x==='S'
function predict(t){
 const parts=t.split('｜')
 assert(parts.length===3&&parts.every(x=>x.length>0&&x.length<=1200),'schema')
 return [baseline,next].map(m=>{
  const v=m.assess('https://case.invalid',parts)
  assert(['S','V','I','U'].includes(v.level),'level')
  return {level:v.level,why:v.why}
 })
}
function freeze(groups){
 const rows=[]
 for(const g of ['A','B']){
  assert(groups[g].length===24,'size')
  groups[g].forEach((t,i)=>rows.push({id:g+String(i+1).padStart(2,'0'),t,p:predict(t)}))
 }
 assert(new Set(rows.map(x=>x.t.normalize('NFKC').replace(/\s/g,''))).size===48,'duplicates')
 return rows
}
function evaluate(rows,key){
 const by={}
 for(const g of ['A','B']){
  const list=rows.filter(x=>x.id.startsWith(g)),k=key[g]
  assert(sha256(JSON.stringify(k))===protocol.blind.commitments[g],'commitment '+g)
  assert(list.length===24&&k.length===12&&new Set(k.flat()).size===24&&k.flat().every(i=>Number.isInteger(i)&&i>=1&&i<=24),'key')
  assert(list.every((x,i)=>x.id===g+String(i+1).padStart(2,'0')),'order')
  by[g]=k.map(([i,j])=>{
   const a=list[i-1],b=list[j-1]
   const prefix=r=>r.t.split('｜').slice(0,2).join('｜')
   assert(prefix(a)===prefix(b)&&a.t!==b.t,'pair '+a.id+' '+b.id)
   return [a,b]
  })
 }
 by.all=by.A.concat(by.B)
 const out={}
 for(const [name,pairs] of Object.entries(by)){
  const result={}
  for(const [j,model] of P.entries()){
   const level=r=>r.p[j].level, missed=[],falseAlerts=[],refused=[],complete=[]
   for(const [a,b] of pairs){
    if(!alert(level(a)))missed.push(a.id)
    if(alert(level(b)))falseAlerts.push(b.id)
    if(alert(level(a))&&level(b)==='I')complete.push(a.id)
    for(const r of [a,b])if(level(r)==='U')refused.push(r.id)
   }
   const n=pairs.length, N=2*n
   result[model]={n,missed,falseAlerts,refused,complete,covered:N-refused.length,
      rates:{miss:missed.length/n,fp:falseAlerts.length/n,refusal:refused.length/N,coverage:1-refused.length/N,complete:complete.length/n}}
  }
  const a=result.dev172.rates,b=result.p18.rates
  result.doubleDrop=b.miss<a.miss&&b.fp<a.fp&&b.refusal<=a.refusal
  out[name]=result
 }
 out.replicated=out.A.doubleDrop&&out.B.doubleDrop
 return out
}
module.exports={predict,freeze,evaluate,sha256}
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path')
 const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
 const get=f=>JSON.parse(read(f))
 const digest=s=>require('node:crypto').createHash('sha256').update(s,'utf8').digest('hex')
 for(const [p,d] of Object.entries(protocol.prior.dependencySha256))assert(digest(read('../'+p))===d,p)
 for(const f of get('seal18.json').files)assert(digest(read('../'+f.path))===f.sha256,f.path)
 const pred=get('predictions18.json')
 assert(pred.every(r=>JSON.stringify(r.p)===JSON.stringify(predict(r.t))),'prediction replay')
 const result=evaluate(pred,get('keys18.json'))
 assert(JSON.stringify(result)===JSON.stringify(get('results18.json')),'metrics replay')
 console.log(JSON.stringify(result,null,2))
}
