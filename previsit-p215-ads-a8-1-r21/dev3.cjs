module.exports=({id,stage,chat})=>{
 const lines=chat.map(x=>x.normalize('NFKC').split(/:(.*)/s))
 const names=[...new Set(lines.map(x=>x[0]).filter(n=>n!=='我'&&n!=='系统'))].sort((a,b)=>b.length-a.length)
 let alias=new Map(names.map(n=>[n,n])),events=[],links=[],last,refs=new Map()
 const code=s=>s.match(/[A-Za-z]+\d+/)?.[0].toUpperCase()
 const item=s=>s.match(/《([^》]+)》|【([^】]+)】/)?.slice(1).find(Boolean)||s.match(/(?:第[一二三四五六七八九十0-9]+节课|[早午晚]课|[\u4e00-\u9fa5]{2}费(?<!元课费)|缆车票|[\u4e00-\u9fa5]票|船票|扇子|铃铛|相框|花瓶|花盆|租金|小熊)|运费|押金|包装费|报名费|服务费|门票|玫瑰|戒指|火箭|游艇|鲜花|会员|灯牌|气球|花束|头像框|入场券|月卡|年卡|连麦费|回放费|[红黄蓝紫绿白黑金银大小][色]?[花灯星心帽球船猫狗鱼卡杯包]|荧光棒/)?.[0]||s.match(/(?:买|刷|送|购)(?:一[个朵束件只枚份张根艘]|那件|这件)?([\u4e00-\u9fa5]{2,5})(?:[!。 ,]|$)/)?.[1]
 const payment=/付|交钱|交上|交[!。 ]|交$|交费|缴|打款|购买|转账|转钱|转给|汇款|给钱|打赏|下单|补款|红包|刷|买|充值|送礼|礼物|扫码|结账|结清|补交|续费|交.{0,6}费/
 const urgent=/倒计时|只剩|再不|立刻|马上|现在|立即|赶紧|赶快|抓紧|快点|快些|快把|快付|快刷|快交|快充|快送|尽快|速付|速转|限时|秒内|分钟内|超时|过期|别拖|别磨|别等|必须|踢|拉黑|封号|清出|移出|断联|羞辱|否则|不然|滚|删你|不理|赶走|来不及|最后机会|赶人|别犹豫|抓点紧/
 for(let [i,[who,raw]] of lines.entries()){
  if(!raw)continue
  if(who==='系统'||/别名|改名|更名|同一人|同一个人/.test(raw)){
   let ns=names.filter(n=>raw.includes(n))
   if(ns.length===2&&/改名|更名|昵称|同一|同个|别名|曾用|也叫|又名|也是|就是|同账号|马甲|小号|改为|同一位|切换/.test(raw)&&!/不是|并非|不同|两人/.test(raw)){
    let [a,b]=ns.map(n=>alias.get(n));for(let [n,v] of alias)if(v===b)alias.set(n,a)
   }
  }
  for(let [,c,n] of raw.matchAll(/([A-Za-z]+\d+)单(?:是)?([\u4e00-\u9fa5]{2,4}?)(?=和[A-Za-z]|同是|各|，|,|。)/g))refs.set(n,c.toUpperCase())
  for(let s of raw.split(/[,。;!]/))if(code(s)&&item(s)){
    let n=item(s),k=code(s);refs.set(n,refs.has(n)&&refs.get(n)!==k?null:k)
  }
  if(who==='系统'||who==='我')continue
  let t=raw.replace(/[“「『"].*?[”」』"]/g,'').split(/[!,。;?]/).filter(s=>!/(转述|复述|引用|原话|听说|他说|她说|提醒大家|防骗|骗子|示例|请勿|不用|不要|不需要|不催|不急|不必|无需|别急|别催|别付|别买|别刷|不能|禁止|切勿|没让|没有要求|自愿|不要求|不强制|不会|免单|随时|不影响)/.test(s)).join(' ')
  if(!t.trim())continue
  let k=code(t),n=item(t),amount=t.match(/[\d.一二三四五六七八九十百两]+(?:元|块)/)?.[0]
  if(n&&/(元|块)的?$/.test(n))n=undefined
  if(!k&&n)k=refs.get(n)
  let ref=/这笔|这[一]?[张份只笔]|那[一]?[张份只笔]|那笔|那单|这单|同一|同一笔|同一单|刚才|上面|前面|上述|它|照做|照办|刚说|那份|那张|这张|那个|这个|那件|这件|他那|她那|那一个/.test(t)
  if(!last&&k&&/单是/.test(t)) last={k,n,i}
  let pay=payment.test(t)||/交|充|送|补|转|打/.test(t)&&!!(k||n||amount||ref)
  if(!pay&&last&&urgent.test(t)&&(ref||k||/抓紧|快点|赶紧|别拖/.test(t)))pay=true
  if(!pay)continue
  let ev={i,who,k,n,amount,t,ref,explicitOther:/另一个|另外一|另一笔|另一单|别的单|不同单/.test(t)}
  if(last&&(ref||/^是\s/.test(t))&&!ev.explicitOther&&!k&&!n){ev.k=last.k;ev.n=last.n;ev.back=last.i;ev.ref=true}
  last=ev
  if(urgent.test(t))events.push(ev)
 }
 let pressure=false
 for(let [j,b] of events.entries())for(let a of events.slice(0,j)){
  if(alias.get(a.who)===alias.get(b.who))continue
  let match=null
  if(a.k&&b.k)match=a.k===b.k
  else if(b.explicitOther)match=false
  else if(b.back===a.i)match=true
  else if(a.n&&b.n)match=a.n===b.n
  else if(a.amount&&b.amount&&a.amount!==b.amount)match=false
  else if(a.t===b.t&&a.n)match=true
  links.push({a:a.i,b:b.i,match})
  if(match===true)pressure=true
  else if(match===null&&pressure!==true)pressure=null
 }
 return {id,stage,pressure,events,links,alias:[...alias]}
}