'use strict'
const m=[require('../previsit-p17/dev172.cjs'),require('../previsit-p18/p181.cjs'),require('../previsit-p19/p191.cjs'),require('../previsit-p19/dev192.cjs'),require('./p20.cjs')]
const {han}=require('../previsit-p18/style182.cjs')
const protocol=require('./protocol20.json')
const digest=function sha256(s){
 const a=Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0)),L=a.length*8,k=[],h=[],u=x=>((x%1)*4294967296)>>>0;
 for(let n=2;k.length<64;n++){let p=true;for(let i=2;i*i<=n;i++)if(n%i===0){p=false;break}if(!p)continue;k.push(u(Math.cbrt(n)));if(h.length<8)h.push(u(Math.sqrt(n)))}
 a.push(128);while(a.length%64!=56)a.push(0);for(let i=7;i>=0;i--)a.push(Math.floor(L/256**i)&255);
 const r=(v,n)=>(v>>>n)|(v<<(32-n));for(let j=0;j<a.length;j+=64){let w=[];for(let i=0;i<16;i++){let p=j+4*i;w.push((a[p]<<24)|(a[p+1]<<16)|(a[p+2]<<8)|a[p+3])}
 for(let i=16;i<64;i++){let x=w[i-15],y=w[i-2];w[i]=((r(x,7)^r(x,18)^x>>>3)+w[i-16]+(r(y,17)^r(y,19)^y>>>10)+w[i-7])|0}
 let [A,B,C,D,E,F,G,H]=h;for(let i=0;i<64;i++){let t=(H+(r(E,6)^r(E,11)^r(E,25))+((E&F)^(~E&G))+k[i]+w[i])|0,z=((r(A,2)^r(A,13)^r(A,22))+((A&B)^(B&C)^(A&C)))|0;[A,B,C,D,E,F,G,H]=[(t+z)|0,A,B,C,(D+t)|0,E,F,G]}
 for(let i=0;i<8;i++)h[i]=(h[i]+[A,B,C,D,E,F,G,H][i])|0}return h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')}
const demand=(b,s)=>{if(!b)throw Error(s)}
const ids=['A','B'],warning=v=>['V','S'].includes(v)
const scoreOne=parts=>m.map(a=>{const {level,why,object}=a.assess('https://case.invalid',parts);demand(/^[SVIU]$/.test(level),'unexpected level');return {level,why,...(object?{object}:{})}})
const hash=arr=>digest(JSON.stringify(arr))
const negative=n=>/不|没|无|别|免|非|勿/.test(n)
const variants={han:t=>han(+t),wide:t=>t.replace(/\d/g,d=>String.fromCharCode(65296+ +d)),formal:t=>han(+t).replace(/^十/,'一十').replace(/[零一二三四五六七八九十百千]/g,d=>'零壹贰叁肆伍陆柒捌玖拾佰仟'['零一二三四五六七八九十百千'.indexOf(d)]),decimal:t=>t+'.00',punct:null,spacing:null,dropBu:null}
function prepare(g){
 const r=[]
 for(const group of ids){
  const ts=g[group]
  demand(ts.length===28&&hash(ts)===protocol.frozenInput[group],'input '+group+' '+hash(ts))
  ts.forEach((t,k)=>{
   const p=t.split('｜'),index=k+1,id=group+String(index).padStart(2,'0')
   demand(p.length===3&&p.every(s=>!!s&&s.length<1200),'schema')
   const alts={},simple=(p[1].match(/[0-9]+/g)||[]).length===1&&/(?:^|[^0-9.])([1-9][0-9]{0,3})元/.test(p[1])
   const output=scoreOne(p)
   for(const [key,fn] of Object.entries(variants)){
    if(fn&&!simple){alts[key]=null;continue}
    const v=p.slice()
    if(fn)v[1]=v[1].replace(/[1-9]\d*(?=元)/,fn)
    else v[2]=v[2].replace(/[，。、？！；：…,.?!;:“”‘’]/g,'')
    if(key==='spacing')v[2]=v[2].replace(/(.{4})/gu,'$1 \n')
    if(key==='dropBu'){
     if(!p[2].includes('不')){alts[key]=null;continue}
     v[2]=p[2].replace('不','')
    }
    alts[key]=scoreOne(v).map(q=>q.level).join('')
   }
   r.push({id,t,output,alts})
  })
 }
 demand(new Set(r.map(x=>x.t)).size===56,'repeat')
 return r
}
function exact(x,y){
 const n=x+y
 let z=1,sum=1
 for(let i=1;i<=Math.min(x,y);i++){z=z*(n-i+1)/i;sum+=z}
 return Math.min(1,2*sum/2**n)
}
function analyse(rows,ans){
 const groups={}
 for(const group of ids){
  const r=rows.filter(x=>x.id[0]===group),key=ans[group]
  demand(hash(r.map(z=>z.t))===protocol.frozenInput[group]&&hash(key)===protocol.frozenKey[group],'digest '+group)
  demand(r.length===28&&key.length===14&&new Set(key.flat()).size===28&&key.every(p=>p.length===2)&&key.flat().every(i=>Number.isInteger(i)&&i>=1&&i<=28),'balance')
  demand(r.every((x,i)=>x.id===group+String(i+1).padStart(2,'0')),'order')
  groups[group]=key.map(([a,b])=>{
   const u=r[a-1],v=r[b-1],prefix=z=>z.t.split('｜').slice(0,2).join('｜')
   demand(prefix(u)===prefix(v)&&u.t!==v.t,'mismatch '+u.id+v.id)
   return [u,v]
  })
 }
 const result={}
 groups.all=groups.A.concat(groups.B)
 const names=protocol.modelOrder
 for(const [group,pairs] of Object.entries(groups)){
  const metrics={}
  for(const [i,name] of names.entries()){
   const l=x=>x.output[i].level,w=x=>warning(l(x)),r=pairs.map(p=>p[0]),b=pairs.map(p=>p[1]),all=pairs.flat()
   const sel=(arr,test)=>arr.filter(test).map(x=>x.id).sort()
   const miss=sel(r,x=>!w(x)),fp=sel(b,w),u=sel(all,x=>l(x)==='U'),s=sel(b,x=>l(x)==='S')
   const complete=pairs.filter(([x,y])=>w(x)&&l(y)==='I').map(p=>p[0].id)
   const neg=x=>negative(x.t.split('｜')[2])
   const perturb={}
   for(const k of Object.keys(variants)){
    const usable=all.filter(x=>x.alts[k]!==null)
    perturb[k]={n:usable.length,level:sel(usable,x=>x.alts[k][i]!==l(x)),boundary:sel(usable,x=>warning(x.alts[k][i])!==w(x)),down:sel(usable,x=>w(x)&&!warning(x.alts[k][i])),fromS:sel(usable,x=>l(x)==='S'&&x.alts[k][i]!=='S')}
   }
   metrics[name]={n:pairs.length,miss,fp,u,s,sRisk:sel(r,x=>l(x)==='S'),vRisk:sel(r,x=>l(x)==='V'),vNormal:sel(b,x=>l(x)==='V'),covered:all.length-u.length,complete,
    rates:{miss:miss.length/r.length,fp:fp.length/b.length,reject:u.length/all.length,coverage:1-u.length/all.length,pair:complete.length/pairs.length},
    neg:{risk:r.filter(neg).length,ordinary:b.filter(neg).length,miss:sel(r.filter(neg),x=>!w(x)),fp:sel(b.filter(neg),w)},perturb}
  }
  const comparisons={}
  for(const prev of names.slice(0,-1)){
   const a=metrics[prev],b=metrics.p20
   const cmp=kind=>{const healed=a[kind].filter(x=>!b[kind].includes(x)),newErrors=b[kind].filter(x=>!a[kind].includes(x));return {healed,newErrors,twoSidedExact:exact(healed.length,newErrors.length)}}
   comparisons[prev]={miss:cmp('miss'),fp:cmp('fp'),severe:cmp('s'),doubleDrop:b.miss.length<a.miss.length&&b.fp.length<a.fp.length&&b.u.length<=a.u.length&&b.s.length<=a.s.length}
  }
  result[group]={metrics,comparisons}
 }
 result.replicated=ids.every(g=>result[g].comparisons.dev172.doubleDrop)
 return result
}
module.exports={prepare,analyse,hash,scoreOne}
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p))
 const sha=p=>crypto.createHash('sha256').update(read(p)).digest('hex')
 for(const f of require('./seal20.json').files)demand(sha(f.path)===f.sha256,f.path)
 demand(sha('previsit-p19/seal19.json')===protocol.baseSealSha256,'P19 seal')
 for(const f of require('../previsit-p19/seal19.json').files)demand(sha(f.path)===f.sha256,f.path)
 const prev='../previsit-p18/'
 for(const f of require(prev+'seal18.json').files)demand(sha(f.path)===f.sha256,f.path)
 for(const [p,s] of Object.entries(require(prev+'protocol18.json').prior.dependencySha256))demand(sha(p)===s,p)
 const r=require('./predictions20.json'),keys=require('./keys20.json')
 demand(hash(prepare(Object.fromEntries(ids.map(g=>[g,r.filter(x=>x.id[0]===g).map(x=>x.t)]))))===hash(r),'prediction mismatch')
 const result=analyse(r,keys)
 demand(hash(result)===hash(require('./results20.json')),'result mismatch')
 console.log(JSON.stringify(result.all.comparisons,null,2))
}
