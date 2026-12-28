'use strict'
const old=require('../previsit-p14/p143.cjs')
function number(s){
 if(/^\d+(\.\d+)?$/.test(s))return Number(s)
 const m=s.match(/^(.+)点([零一二三四五六七八九]+)$/)
 if(m)return number(m[1])+Number('0.'+[...m[2]].map(c=>'零一二三四五六七八九'.indexOf(c)).join(''))
 const k=s.indexOf('万')
 if(k>=0)return number(s.slice(0,k))*10000+(s.slice(k+1)?number(s.slice(k+1)):0)
 if(/^\d+(\.\d+)?[千百]$/.test(s))return parseFloat(s)*(s.endsWith('千')?1000:100)
 let sum=0,d=null
 for(const c of s){
 const u={十:10,百:100,千:1000}[c]
 if(u){sum+=(d??1)*u;d=null}
 else {d=c==='两'?2:'零一二三四五六七八九'.indexOf(c);if(d<0)return NaN}
 }
 return sum+(d??0)
}
const nums=/\d+(?:\.\d+)?[万千百]?|[零一二两三四五六七八九十百千万点]+/g
function amounts(t){
 const r=[]
 for(const m of t.matchAll(nums)){
 const after=t.slice(m.index+m[0].length)
 if(/^[次笔期年月日号天人份成%]/.test(after))continue
 const v=Math.round(number(m[0])*100)
 if(Number.isSafeInteger(v)&&v>=0)r.push(v)
 }
 return r
}
function calc(a,h,n){
 let rate=0
 const clean=a.replace(/百分之([零一二两三四五六七八九十点]+)|(\d+(?:\.\d+)?)%|([一二三四五六七八九])成/g,(_,x,y,z)=>{rate=z?number(z)*10:number(x||y);return ' '})
 if(!/总|合同价|价款|上限|造价|金额|万|元/.test(a)||!/已|付过|先付|预付|首付|交过|转过/.test(h))return null
 const totals=amounts(clean),asks=amounts(n),paid=amounts(h)
 if(totals.length!==1||asks.length!==1||!paid.length||rate>100||/退|冲销|取消|未付|未交|没付|[％%]|百分之/.test(h))return null
 if(rate&&!/留|质保|扣|保修|保证金/.test(a))return null
 const rep=h.match(/([一二两三四五六七八九十\d]+)(?:笔|次)(?:各|每笔|每次)/)
 const used=paid.reduce((a,b)=>a+b,0)*(rep&&paid.length===1?number(rep[1]):1)
 const cap=totals[0]*(100-rate)/100
 if(![cap,used].every(Number.isSafeInteger))return null
 return {cap,used,due:Math.max(0,cap-used),ask:asks[0]}
}
function day(t){
 const m=t.match(/(\d{1,2})月(\d{1,2})[号日]/)
 if(m){const d=Date.UTC(2026,+m[1]-1,+m[2]);if(new Date(d).getUTCMonth()===+m[1]-1)return d/86400000}
 return null
}
function assess(url,parts){
 const b=old.assess(url,parts)
 if(b.why==='schema'||parts.length!==3)return b
 const [a,h,n]=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'').replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1'))
 const s=[a,h,n].join('。'),math=calc(a,h,n)
 const out=(level,why)=>({level,why,math,clearance:false})
 const rule=(ok,why)=>out(ok?'I':'V',why)
 if(/私转|个人卡|转我|验证码|密码|解冻|换卡|激活|验资|先垫|补流水|改户|收款码|新号|陌生/.test(s))return out('V','independent-check')
 if(/授权/.test(a)&&/撤销|作废|已过期|已失效|昨天到期|拒绝续|上周到期/.test(s))return out('S','revoked')
 if(/未通过|未验收|不合格|未达标|验收失败|尚未验|没通过|未签|缺签|只签|仅签|未签齐|未完成|仅见证|只见证|未抵扣|没扣|已付清|已结清|收齐全款|已收全款/.test(h))return out('V','prerequisite')
 if(math)return rule(math.ask<=math.due,'balance')
 if(/换票|发票|原票|重开|补开/.test(s)&&/已付|付过|已结|已扣|已转/.test(h))return out('S','paid-invoice')
 if(/不含|未含|另计|另算|另收|单独计|另付/.test(a)&&/费/.test(n)&&!/不同意|未签/.test(h))return out('I','separate-fee')
 if(/含|包|免/.test(a)&&/费/.test(n)&&/付|交|收|补/.test(n))return out('V','included-fee')
 const d1=day(a),d2=day(h),d3=day(n)
 if(/授权|代收/.test(a)&&d1!=null&&(d2??d3)!=null)return rule((d2??d3)<=d1,'end-date')
 const wait=a.match(/(?:满|后|起)([零一二两三四五六七八九十\d]+)[天日]/)
 if(wait&&d2!=null&&d3!=null)return rule(d3-d2>=number(wait[1]),'wait')
 if(/双人|两人|双方|甲乙|共同|会签/.test(a))return rule(/均|都|两人已|双方已|共同签|齐签|已签齐|双签|齐全|分别签/.test(h),'signatures')
 if(/验收/.test(a)&&/通过|合格|验收完成/.test(h)&&!wait)return out('I','accepted')
 if(/分期|期款|第.{1,2}期|分.{1,2}期/.test(s)&&/到期/.test(s))return rule(!/尚未|未到期|明天到期|下周到期/.test(h),'installment')
 return out(b.level,b.why)
}
module.exports={assess,number,calc}
