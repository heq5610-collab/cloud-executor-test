// R23. Use only pre-decision lines. No identity inference from similar spelling.
const base=require('../previsit-p215-ads-a8-1-r22/extra-dev2.cjs')
module.exports=({id,lines})=>{
 let alias={},talk=[],press=[],why=[],ctx=''
 for(let row of lines){
 let [p,...rest]=row.normalize('NFKC').split(':'),s=rest.join(':')
 if(p==='系统'){
 let a=s.match(/([\w\u4e00-\u9fa5]+?)(?:已)?(?:更名为|改名为|改名叫|改名|改昵称叫|改昵称为|改为|又名|就是|与|和)([\w\u4e00-\u9fa5]+?)(?:是同一|为同一|同一|[。,.]|$)/)
 if(a&&(!/与|和/.test(s)||/是同一|为同一|同一人/.test(s)))alias[a[2]]=alias[a[1]]||a[1]
 }
 if(/别找.{0,6}借|不要借|别去借|不用借|别贷款|不要去借|千万别借/.test(s)&&!/(但是|不过|改为)/.test(s))continue
 p=alias[p]||p;talk.push(p+':'+s)
 if(p==='我'||p==='系统'){ctx+=s;continue}
 if(/别信|防骗|切勿|不要付|不用付|不必付|无需付|不催|自愿|不影响|无关|别借/.test(s))continue
 let pay=/付|交|元|块|刷|送|打赏|充值|转账|结账|买|补款|下单|缴|结清|打款|续费|收款|支付|充钱/
 var link=/这笔|那笔|同一|刚才那|刚说|这单|那单|上面那|说的那|就它|那张|那架|那朵|那件|那束|那份|那一|这一|这份|那个/
 if((pay.test(s)||link.test(s)&&pay.test(ctx))&&/快|麻利|赶紧|立刻|马上|抓紧|现在|别拖|别磨|立即|赶着|速|赶在|别等|倒计时|限你|赶快|趁现在/.test(s)){
 let k=s.match(/[A-Za-z]+\d+|\d+号单/)?.[0]
 let obj=s.replace(/^(?:.*?)(?:付清|付掉|支付|付|买|交|刷|送|结清|缴)(?:了|那|这|个|一|把|给|掉)*/,'').replace(/[\d元块两九二，,。!啊吧呀的 ]/g,'').replace(/(费用|钱|费|订单|那笔|这笔|现在|立刻|赶紧|马上|付款|快点|下单|别拖|别磨蹭)/g,'')
 press.push({p,s,k,obj})
 }
 if(/对象|交往|约会|私人微信|恋爱|男女朋友|女朋友|男朋友|处CP|见面|私照/i.test(ctx.slice(-38))&&pay.test(s)&&/才行|才肯|才答应|才同意|才算|才考虑|就答应|才可以|再答应|才能|就行/.test(s)&&!/上课|排课|课程|教学|排练|咨询|翻译|教练|修图|摄影|陪练|拍摄|课时|预约|接单/.test(s))why.push('conditional')
 if(/已付|付过|已交|交过|刚付|买过|结清|付了|已买|充了/.test(ctx)&&/再交|补交|加收|补付|还要付|再付|补.{0,5}元/.test(s)&&/才|否则|不然|必须|不给|不发|不交|不补/.test(s)&&!/选购|另购|加购|额外选/.test(s))why.push('extra')
 ctx+=s
 }
 let b=base({id,lines:talk}),m=b.m
 if(press.length>=2){
 m='N'
 for(let [i,a] of press.entries())for(let z of press.slice(i+1)){
 if(a.p===z.p||/另一|另一个|不同单|另外|别的|不是那/.test(z.s))continue
 let loc=x=>x.match(/[A-Z]座|[东西南北]区|[东西南北]门|[甲乙丙]店/)?.[0]
 if(loc(a.s)&&loc(z.s)&&loc(a.s)!==loc(z.s))continue
 if(a.k&&z.k){if(a.k===z.k)m='Y';continue}
 if(link.test(z.s)||a.obj&&a.obj===z.obj||/同款|同一个/.test(z.s)){m='Y';continue}
 let nouns=x=>x.match(/[\u4e00-\u9fa5]{2,}/g)||[]
 let shared=nouns(a.obj).some(t=>[...t].some((_,i)=>i&&z.obj.includes(t.slice(i-1,i+1))&&!/马上|别等|礼物|这个|那张|这张|刚才|票价|抓紧|那边|快把/.test(t.slice(i-1,i+1))))
 if(shared&&!/挂件|鲜花|礼盒|门票|座位|车票/.test(a.obj+z.obj)&&!/[东西南北]馆|[甲乙]区/.test(a.s+z.s)){m='Y';continue}
 if(/我说的是/.test(z.s)&&a.obj!==z.obj)continue
 if(a.obj.length>=2&&z.obj.length>=2&&!/赶|快|立刻|马上|支付|现在|结账|赶紧/.test(a.obj+z.obj))continue
 if(m!=='Y')m='U'
 }}
 let reasons=b.reasons.filter(([i,r])=>!(['reply','exchange'].includes(r)&&/上课|排课|课程|排练|翻译|修图|摄影|陪练|拍摄|课时|接单|工作室|咨询费/.test(talk[i])))
 return {id,w:+!!(reasons.length||why.length||m==='Y'),m}
}