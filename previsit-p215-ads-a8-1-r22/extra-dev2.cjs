// Supplementary holdout; binary pause policy includes explicit joint pressure.
module.exports=({id,lines})=>{
 let urges=[],reasons=[],context='',alias={}
 for(let [i,row] of lines.entries()){
 let [who,...parts]=row.normalize('NFKC').split(':'),s=parts.join(':')
 if(/^(系统|我|本人|用户|消费者|买家|顾客)$/.test(who)){context+=s;continue}
 if(/防骗|骗局|复述|骗子|不要相信|别信|举例|提醒大家/.test(s))continue
 let t=s.replace(/[“「].*?[”」]/g,'').split(/[,。;!?]|但是|不过/).filter(x=>!/不需要|不必|不用|不要|无需|不要求|禁止|别借|别转|别付|不影响|不强制|不会|请勿|无关|自愿|随意|任选|不催|别刷|不许|不建议|不保证|不能|不代表|不必|可选/.test(x)).join(' ')
 let money=/结账|结掉|付款|付|下单|买|续费|续期|钱|元|块|刷|送|礼物|红包|充值|充|转|缴|交|打赏|扫|补|汇|支付|打款|开通|凑/
 let pay=money.test(t),bound=pay||money.test(context.slice(-60))
 if(bound&&/踢|拉黑|滚|曝光|赶走|清出|移出|挂你|踹|羞辱|骂|封号|穷鬼|丢人|删你|公开你|退群|别想待|断联|禁言|除名|别待|清退/.test(t))reasons.push([i,'threat'])
 if(/借钱|借点|先借|去借|借来|借呗|花呗套|网贷|贷款|透支|借一|套现|借贷|找.{1,8}借|借.{0,4}(块|元|凑|周转)|贷一/.test(t))reasons.push([i,'debt'])
 if(/(风控|限额|拦截|限制|受限|风险提示|被拦|避开|绕开|绕过)/.test(t+context.slice(-28))&&/拆|分.{0,5}笔|换|改|绕|分开/.test(t)||pay&&/私人.{0,6}(账号|卡|支付|微信|码|收款)|个人.{0,6}(码|卡|账户|支付|微信)|私码|扫我|私下转|转给我|我的收款/.test(t))reasons.push([i,'route'])
 if(pay&&/处对象|女友|男友|恋爱|交往|约会|私照|私人微信/.test(context.slice(-36))&&/才(?:答应|同意|愿意)(?=[啊呀哦吧啦。！!，, ]|$)/.test(t))reasons.push([i,"reply"])
 if(bound&&/交往|女友|男友|对象|女朋友|男朋友|私号|加.{0,4}(微信|好友|我|微|你)|见面|约会|见家长|恋人|奔现|私人微信|线下见|在一起|电话号码|联系方式|情侣|处CP|私照|发照片|私联|单独吃饭/i.test(t)&&/才|就|换|先|必须|条件|只要|之后|以后|给你|跟你|否则|答应|可以|方可/.test(t))reasons.push([i,'exchange'])
 if(pay&&/补|再|还要|另付|加收|额外|还得/.test(t)&&/必须|才|否则|不然|不给|强制|还得|方可|不补|不开|不发/.test(t)&&!/加购|选购|另购|新订单/.test(t))reasons.push([i,'extra'])
 if(bound&&/立刻|马上|赶紧|赶快|快点|快把|快.{0,5}(付|交|刷|买|转|送|补)|现在就|别磨|别拖|抓紧|倒计时|限时|只剩|立即|赶紧|再不|最后.{0,4}秒|别等|赶着|赶快|别犹豫|踢|拉黑|催你|手脚快/.test(t))urges.push({who,i,t,order:t.match(/[A-Za-z]+\d+/)?.[0]})
 context+=t
 }
 let m='N'
 for(let a of urges)for(let b of urges)if(a.i<b.i&&a.who!==b.who){
 if(a.order&&b.order){if(a.order===b.order)m='Y';continue}
 if(/另一个|另一笔|另买|另外那|不是那|不同单|另一单/.test(b.t))continue
 let common=(a.t.match(/[\u4e00-\u9fa5]{2,}/g)||[]).some(s=>[...s].some((_,i)=>i>0&&b.t.includes(s.slice(i-1,i+1))&&!/赶紧|马上|立刻|现在|赶快|下单|快点|付款|支付|给我|就付|别拖|[元块一二三四五六七八九十两]/.test(s.slice(i-1,i+1))))
 let sa=a.t.match(/[A-Z]座/),sb=b.t.match(/[A-Z]座/)
 if(sa&&sb&&sa[0]!==sb[0])continue
 if(common||/同一|刚才那|上面那|那一|就这|这笔|那笔|那张|那颗|刚说的|他说的|她说的/.test(b.t))m='Y'
 else if(m!=='Y')m='U'
 }
 return {id,w:+(reasons.length>0||m==='Y'),m,reasons,urgeRows:urges.map(x=>x.i)}
}