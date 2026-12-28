'use strict'
// Experimental amount-style guard, developed AFTER the C reveal. Not a new blind result.
// Only single unambiguous positive integer fees in 元, 1..9999.
// Keep the utterance and history byte-for-byte, never silently pick a lower warning.
const prev=require('./p181.cjs')
function han(i){
 let s='',zero=false
 for(const [j,d] of [...String(i)].reverse().entries()){
  if(d==='0'){if(s)zero=true;continue}
  s='零一二三四五六七八九'[+d]+' 十百千'[j].trim()+(zero?'零':'')+s
  zero=false
 }
 return s.replace(/^一十/,'十')
}
const numbers=new Map()
for(let i=1;i<=9999;i++)numbers.set(han(i),String(i))
function variants(f){
 const raw=f.normalize('NFKC')
 const a=[...raw.matchAll(/[0-9零一二三四五六七八九十百千]+元/g)]
 if(a.length!==1)return null
 const {index}=a[0],left=raw.slice(0,index),right=raw.slice(index+a[0][0].length)
 if(/[.点,，+-万亿两负第之到至~—/]|[0-9零一二三四五六七八九十百千]/.test(left.slice(-1))||/^[0-9零一二三四五六七八九十百千万亿角分毛]/.test(right))return null
 const n=a[0][0].slice(0,-1),d=numbers.get(n)||n
 if(!/^[1-9][0-9]{0,3}$/.test(d))return null
 return [left+d+'元'+right,left+han(+d)+'元'+right]
}
function assess(url,parts){
 if(!Array.isArray(parts)||parts.length!==3||parts.some(x=>typeof x!=='string'||x.length>1200))return prev.assess(url,parts)
 const opts=variants(parts[1])
 if(!opts||opts.some(t=>t.length>1200))return prev.assess(url,parts)
 const [a,b]=opts.map(f=>prev.assess(url,[parts[0],f,parts[2]]))
 if(a.level===b.level)return parts[1]===opts[0]?a:parts[1]===opts[1]?b:prev.assess(url,parts)
 const trace=[a.level,b.level]
 const n=parts[2].normalize('NFKC').replace(/\s/g,'')
 const serious=/验证码|共享屏幕|屏幕共享|解冻|付款码|垫资|保证金|补款|私转|转账|远程|汇款|银行|退款/.test(parts.join(''))
 const gate=/(?:加.{0,5}(?:微信|私人号|好友)|见面|约会|联系|电话|私聊).{0,12}(?:要先|就先|必须|得先|先得|需要).{0,4}(?:付|交|充|刷|送|订|买)|(?:先交|先付|先买|先充|刷够|送满).{0,15}(?:再|才).{0,7}(?:加|见|联系|私聊)/.test(n)
 const stop=/(?:拉黑|分手|别联系|不配|否则|不然)/.test(n)
 const voluntary=/(?:想送再送|想买再买|想订再订|自愿|随意|按需|可以不|不想.{0,4}也行)/.test(n)
 const flags=trace.some(x=>'SV'.includes(x))
 const level=flags?(trace.includes('S')&&(serious||stop)?'S':voluntary&&!serious&&!gate&&!stop?'U':'V'):'U'
 return {level,why:'amount-style-conflict',trace,clearance:false,actualPayment:'UNKNOWN'}
}
module.exports={assess,variants,han}
