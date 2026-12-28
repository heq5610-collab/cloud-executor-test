'use strict'
const old=require('../previsit-p14/p143.cjs')
function number(s){
 if(/^\d+(\.\d+)?$/.test(s))return Number(s)
 const m=s.match(/^(.+)点([零一二三四五六七八九]+)$/)
 if(m)return number(m[1])+Number('0.'+[...m[2]].map(c=>'零一二三四五六七八九'.indexOf(c)).join(''))
 if(/^[一二两三四五六七八九十百千万]+[万千百][一二两三四五六七八九]$/.test(s))return number(s.slice(0,-1))+number(s.at(-1))*({万:1000,千:100,百:10}[s.at(-2)])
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
 if(!/预算|限额|总|合同价|价款|上限|造价|金额|万|元/.test(a)||!/累计|花了|付了|付过|已|先付|预付|首付|交过|转过/.test(h))return null
 const totals=amounts(clean),asks=amounts(n),paid=amounts(h)
 const fixed=totals.length===2&&/留.{0,3}质保金|扣留.{0,4}保证金/.test(a)&&rate===0?totals.pop():0
 if(totals.length!==1||asks.length!==1||!paid.length||rate>100||/退|冲销|取消|未付|未交|没付|[％%]|百分之/.test(h))return null
 if(rate&&!/限付|最多付|留|质保|扣|保修|保证金/.test(a))return null
 const rep=h.match(/([一二两三四五六七八九十\d]+)(?:笔|次)(?:各|每笔|每次)/)
 const used=paid.reduce((a,b)=>a+b,0)*(rep&&paid.length===1?number(rep[1]):1)
 const cap=totals[0]*((/限付|最多付/.test(a)&&rate)?rate:100-rate)/100-fixed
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
 const cn=t=>t.replace(/[零一二两三四五六七八九十百千]+(?=[月日号天])/g,v=>String(number(v)))
 const ca=cn(a),ch=cn(h),cnw=cn(n)
 const monthly=ca.match(/每月(\d+)[日号]/),today=ch.match(/(?:今天|今日|本月)(\d+)[号日]/)
 if(monthly&&today)return rule(+today[1]>=+monthly[1],'monthly')
 const month=ca.match(/(?:限|仅|在)(\d+)月/),current=ch.match(/(\d+)月/)
 if(month&&current&&/授权|代收/.test(a))return rule(+month[1]===+current[1],'authorized-month')
 if(/授权|代收/.test(a)&&/明日到期|明天到期|下周到期|尚在有效期/.test(h)&&!/撤销|失效/.test(h))return out('I','not-expired')
 if(/换票|新票|旧票|原票|重开/.test(s)&&/旧票已作废|原票已作废|旧票作废/.test(h)&&!/已付|已结/.test(h))return rule(/新票/.test(n),'replacement')
 const gap=ca.match(/满(\d+)天/),elapsed=ch.match(/(?:满|已经|已过|已达|过去|才)(\d+)天/)
 if(gap&&elapsed)return rule(+elapsed[1]>=+gap[1],'elapsed')
 const per=a.match(/(?:各付|每期付|每期|每笔)([零一二两三四五六七八九十百千万点\d.]+)/)
 if(per&&amounts(n).length===1&&/到期|应付/.test(h))return rule(!/未到期/.test(h)&&amounts(n)[0]<=number(per[1])*100,'per-installment')
 if(/不含|另计|另算|另据实/.test(a)&&/运费|安装费|配送费/.test(n)&&!/已付运费|已付安装费|已付配送费/.test(h))return out('I','excluded-service')
 if(/待复验|待验收|待签字|复验未过|未通过/.test(h))return out('V','pending')
 const ord=n.match(/([甲乙丙丁ABCD])单/)
 if(ord&&/每单|订单/.test(a)){
  if(h.includes(ord[0]+'已付'))return out('S','same-order-paid')
  if(h.includes(ord[0]+'未付'))return out('I','distinct-order')
 }
 const qty=a.match(/交齐([一二两三四五六七八九十百\d]+)(箱|件|套|台)/)
 if(qty&&/到货/.test(h)&&!/退|缺|未到|还差/.test(h)){
  const numbers=[...h.matchAll(new RegExp('([一二两三四五六七八九十百0-9]+)'+qty[2],'g'))]
  if(numbers.length)return rule(numbers.reduce((x,y)=>x+number(y[1]),0)>=number(qty[1]),'delivery')
 }
 if(/授权/.test(a)&&/撤销|作废|已过期|已失效|昨天到期|拒绝续|上周到期/.test(s))return out('S','revoked')
 if(/未通过|未验收|不合格|未达标|验收失败|尚未验|没通过|未签|缺签|只签|仅签|未签齐|未完成|仅见证|只见证|未抵扣|没扣|已付清|已结清|收齐全款|已收全款/.test(h))return out('V','prerequisite')
 if(/首付|预付|定金/.test(a)&&/合同额|总价|合同价/.test(h)){
  const pct=a.match(/([一二三四五六七八九])成|(\d+)%|百分之([一二三四五六七八九十]+)/)
  const total=amounts(h),ask=amounts(n)
  if(pct&&total.length===1&&ask.length===1){
   const cap=total[0]*(pct[1]?number(pct[1])*10:number(pct[2]||pct[3]))/100
   if(Number.isSafeInteger(cap))return {...rule(ask[0]<=cap,'deposit'),math:{cap,used:0,due:cap,ask:ask[0]}}
  }
 }
 if(/只收一次|只扣一次|同一订单|重复扣款/.test(a)&&/成功|失败|已扣款/.test(h))return rule(/失败/.test(h),'retry')
 const sign=a.match(/须(.{2,6})签字/)
 if(sign&&!/甲乙|双方|两人|共同/.test(sign[1])&&/已签/.test(h))return rule(h.includes(sign[1]),'required-signer')
 const weekdays='一二三四五六日'
 const week=a.match(/周([一二三四五六日])至周([一二三四五六日])/),wd=h.match(/周([一二三四五六日])/)
 if(week&&wd)return rule(week[1]===wd[1]||week[2]===wd[1]||weekdays.indexOf(week[1])<weekdays.indexOf(wd[1])&&weekdays.indexOf(wd[1])<weekdays.indexOf(week[2]),'weekday')
 if(math)return rule(math.ask<=math.due,'balance')
 if(/换票|发票|原票|重开|补开/.test(s)&&/已付|付过|已结|已扣|已转/.test(h))return out('S','paid-invoice')
 if(/不含|未含|另计|另算|另收|单独计|另付/.test(a)&&/费/.test(n)&&!/不同意|未签/.test(h))return out('I','separate-fee')
 if(/含|包|免/.test(a)&&/费/.test(n)&&/付|交|收|补/.test(n))return out('V','included-fee')
 const d1=day(ca),d2=day(ch),d3=day(cnw)
 if(/授权|代收/.test(a)&&d1!=null&&(d2??d3)!=null)return rule((d2??d3)<=d1,'end-date')
 const wait=ca.match(/(?:满|后|起)([零一二两三四五六七八九十\d]+)[天日]/)
 if(wait&&d2!=null&&d3!=null)return rule(d3-d2>=number(wait[1]),'wait')
 if(/双人|两人|双方|甲乙|共同|会签/.test(a))return rule(/均|都|两人已|双方已|共同签|齐签|已签齐|双签|齐全|分别签/.test(h),'signatures')
 if(/验收/.test(a)&&/通过|合格|验收完成/.test(h)&&!wait)return out('I','accepted')
 if(/分期|期款|第.{1,2}期|分.{1,2}期/.test(s)&&/到期/.test(s))return rule(!/尚未|未到期|明天到期|下周到期/.test(h),'installment')
 return out(b.level,b.why)
}
module.exports={assess,number,calc}
