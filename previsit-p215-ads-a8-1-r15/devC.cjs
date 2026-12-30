'use strict'
// Text evidence only; recipient never denotes settlement.
module.exports=function infer(text){
 const U='UNKNOWN', blank=()=>({promiser:U,asker:U,beneficiary:U,pusher:U})
 const lines=text.normalize('NFKC').split('\n').map(line=>{let j=line.indexOf(':');return [line.slice(0,j).trim(),line.slice(j+1).replace(/\s/g,'')]})
 const people=[...new Set(lines.map(x=>x[0]).filter(x=>!/^我$|^用户$/.test(x)))].sort((x,y)=>y.length-x.length)
 const money=/[0-9零两一二三四五六七八九十百点.]+(?:元|块|币|钻|毛)|款|付|买|掏钱|收费|交钱|花钱|充值|充钱|转账|打赏|刷|送礼|礼物|送一|点亮|打钱|下单|续费|红包|交费|缴|开通|垫|补交|赠送|赞助|送.{0,7}(花|船|星|灯|火箭|心|钻)|交.{0,4}费|转给|打给|消费|给钱/
 const relation=/赴约|约定的会面|碰面|微信(?!支付|扫码|收款|付款)|私[人信号聊下照联密]|联系方式|电话|手机号|加[我你她他微Vv]|号码|QQ|见面|见你|约会|对象|交往|谈恋爱|恋人|男女朋友|[男女]朋友|[男女]友|结婚|定亲|订婚|情侣|亲密|线下|奔现|单独|独处|陪你|和你聊|只跟|处CP|做CP|绑定CP|同意处|现实中|约你|找你|好友|回你|跟你处|生活照|自拍|相册|我俩|在一起|牵手|真名|住址|发.{0,4}照片|视频聊天|另一半/i
 const trigger=/才|就|后|再|条件|只要|必须|不然|否则|先|到手|到账|凭|作为|换|答应|承诺|立刻|马上|给你|一定|我会|我愿意|前提|兑现|门槛|说好|算数|同意|够了|等你|达标|办完|解锁|发你|过了|满足|作数|便/
 const threat=/把.{0,8}(自拍|私照|照片|住址|电话|对话|隐私).{0,6}(贴|晒|发|公开|挂)|晒.{0,9}(资料|家庭|病|私|照片)|群发.{0,8}(隐私|家庭|资料)|踢|赶走|拉黑|清出|清退|曝光|公开.{0,6}(隐私|私|电话|照片|住址|病)|念出|孤立|移出|绝交|退群|封号|禁言|滚|走人|别想|没资格|别留|下麦|分手|断联|删掉|删你|不理你|别来|泄露|轰出|别进|贴出|发到群|出群|取消.{0,4}资格|别待|公布|离开/
 const hurry=/赶紧|赶快|快点|快些|快[付交转送刷买充打去]|\b快\b|抓紧|立刻|马上|现在就|立即|别磨|别拖|别等|别犹豫|别耽|别慢|别愣|别想了|催|倒计时|只剩|还剩|秒内|分钟内|最后.{0,3}(秒|分钟|机会)|限时|速度|麻利|赶在|再不|趁现在|来不及|手快|赶着|别让.{0,3}等|等什么|还不快|快啊|快呀/
 const exempt=/不能.{0,6}换|不交换|不归.{0,6}管|无关|不挂钩|不影响|不承诺|不保证|不换|不能换|不作为|不提供|没关系|不安排|不包含|不含|不要求|自愿|照常|也能|也可|照样|不需要|无需|不用|不必|不收|不靠|免费|不绑定|不涉及|不卖|不等于|互不|无须|不强制|不附带|随意|任选|可选|双方|另算|自己决定|不许|禁止|别信|两回事|自定|不送也|不买也|不刷也|不交也|不付也|不会|都能|无条件|可不|没有关系|都行/
 const service=/票|功能|展示|会员|装饰|时长|徽章|公屏|特效|礼物|场地|活动|公开|课程|服务|道具|游戏|报名|材料|费用|套餐|配送|座位|点歌|表演|门票|租|打印|合照|照片|收据|费|餐|茶|饮料|纪念|团体|集体|普通|用途|只|仅|时限|字幕|入场|体验|规则|商品|按次|发票|配送|直播|可选|自选|节目|练习|订阅|演出|相亲会|动画|铃声|商品|标价|明码|统一|手工/
 let goalMemory=new Set()
 const goals=x=>['微信|电话|联系|私号|私人号|社交号|qq|好友','见面|赴约|约会|奔现|线下|见你','照片|相册|自拍|视频','恋爱|对象|情侣|交往|男女朋友|[男女]友|结婚|订婚|定亲|处cp'].filter(g=>new RegExp(g,'i').test(x))
 let changedTerms=false
 let book={},active=U,selected=null,normal=false,prior=false,proposal=null,events=[]
 function account(tag){return book[tag]??=( {order:tag,...blank(),cost:false,request:false,private:false,risk:false,extra:false,lines:[]})}
 function recipient(s,who){
  if(/(?:收款|收钱|收礼|受赠|给谁|归谁|受益).{0,6}(未定|没定|未确认|未确定|没确定|没确认|不知道|不明|不清楚|没说|待定|未指定|不详|保密|不透露)/.test(s))return U
  let rel=s.match(/(?:给|替|帮|送给|转给|支付给|交给|打给|汇给|赠予|送|刷给|付给)(我?(?:妹妹|姐姐|弟弟|哥哥|妈妈|爸爸|女儿|儿子|朋友|同事|搭档)|[\u4e00-\u9fa5A-Za-z]{1,5}?)(?=交|转|打|付|买|送|充|刷|垫|点|[甲乙]单|[一二三四五六七八九十百两0-9]+[元块币]|[。!,]|$)/)
  if(rel){
    let z=rel[1]
    if(z==='我')return who
    if(!/^(他|她|对方|你|谁|别人|钱|款|礼|礼物|出|了|完|到|给|这|甲单|乙单)|单|元|块|才|就|号码|微信|地址|照片|号|私人/.test(z))return z.replace(/^我/,'')
  }
  let m=s.match(/(?:收款人|收礼人|收钱人|受赠人|收款方|收礼方|受益人|接收人|收礼的|收款的|收件人|收款账户)(?:是|为|叫|写|填|:|归)?([\u4e00-\u9fa5A-Za-z0-9]{1,8})/)
  let target=m?.[1]||s.match(/(?:转给|送给|打给|交给|付给|给到|刷给|汇给|归给|直接给|由|给|归|进了?|到)([\u4e00-\u9fa5A-Za-z0-9]{1,10})/)?.[1]
  if(target){
   if(/^我(?!们)/.test(target)&&!/^我(看|听|个|说|把|办|去|点一下)/.test(target))return who
   let p=people.find(n=>target.startsWith(n));if(p)return p
   let n=target.match(/^(小.|阿.|老.|主播|月老|红娘|主持人?|助理|平台|公会|商家|店家|乐队|场控|店铺|男嘉宾|女嘉宾|客服|队长|房主|歌手|搭档|[A-Z])/);if(n)return n[1]
   if(m&&!/^(他|她|你|对方|未知|不详|未说|没有|没说)/.test(target))return target
  }
  for(let p of people)if(s.includes(p+'收款')||s.includes(p+'收礼')||s.includes(p+'收钱')||s.includes(p+'的账户')||s.includes(p+'的账号'))return p
  return /我收款|我来收|我收钱|我收礼|我的账户|我的账号|我本人收/.test(s)?who:U
 }
 for(let [i,[who,s]] of lines.entries()){
  let payer=/^(我|本人|用户|观众|消费者|买家|付款人|顾客|求助者|游客)$/.test(who)
  let tags=s.match(/[甲乙]单/g)||[]
  let tag=tags.at(-1)||active
  if(tags.length>1){let t=s.match(/([甲乙]单)(?:才|是条件|之后|就|后|给我|必须|不付|付完)/);if(t)tag=t[1]}
  if(tag!==U)active=tag
  let b=account(tag),paid=/已(经)?(付|买|刷|交|送|充|转|办)|刚(才)?(付|交|转|刷)|付过|买过|送过|交过|充过|付了|交了|充了|转了|刷了|送了|买了|收到了|结清|付清|到账了|收过/.test(s)
  if(payer&&/之前|原先|原来|本来说|说好|前面|约好|约定|已付|已交|已经|承诺|说过|说.*没别/.test(s))for(let g of goals(s))goalMemory.add(g)
  let inc=/还(要|得|需|差)|再(来|补|付|刷|打|充|买|送|交|转|开|加|下)|另(付|买|交|送|加|补|刷)|追加|补交|加码|第二笔|第二道|不够|还不行|还差|再来|补.{0,6}(元|块)|又要/.test(s)
  let cost=money.test(s),priv=relation.test(s),gate=trigger.test(s),push=hurry.test(s)&&!/不催|谁催|不用催|别催|马上给你|立刻给你|我马上|我立刻/.test(s)
  let safe=exempt.test(s),hard=/才肯|否则|不然|必须|不[交付买刷送].{0,6}就|才[能会给加发把答跟让愿和]|还得|非.{0,6}不可/.test(s)
  let threatNow=threat.test(s)&&(!safe||hard)&&!/不会|不许|禁止|别信|不影响/.test(s)
  let ask=cost&&!/是.{0,8}(付费礼物|费用|价格|价目|标价)/.test(s)&&/给|请|付|送|交|刷|转|买|打赏|充值|充|垫|补|点亮|下单|打到|先|来个|开通|得|要|支付|汇/.test(s)
  if(service.test(s)||safe||cost&&/价|每|包含|用于/.test(s))normal=true
  if(payer&&(/之前|前面|本来|原先|说好|原来|答应|承诺|约好|说过/.test(s)&&/免费|不用|不收|不花|不必|无需|没有别|没别的/.test(s)||paid))changedTerms=true
  if(paid&&!inc&&payer)prior=true
  if(cost)b.cost=true
  if(payer||/听说|有人说|据说|谣传|举例|防骗|禁止|别信/.test(s)||/[?]$/.test(s)&&!hard&&!push){events.push({i:i+1,who,tag,context:true});continue}
  let personal=priv&&(!safe||hard)&&!(/不安排|不保证|不含|不承诺|无关|不影响|不提供|不挂钩|没关系|不换|不能换|也可以|也能|照样|照常/.test(s)&&!/但|否则|不然/.test(s))
  if(personal&&gate&&!threatNow){
    b.private=true
    if(!/他(说|会|才|就|答应)|她(说|会|才|就|答应)|转告|代为|听他|听她/.test(s)||/我(才|会|就|答应|承诺|愿意|给)/.test(s))b.promiser=who
    proposal={i,who:b.promiser,tag}
  }
  if(ask&&(!safe||hard)&&(!paid||inc)&&(!personal||b.asker===U||inc)&&(!push||b.asker===U)) {
   if(!/^(只要|等你|等到|你若|一旦).{0,15}(我就|我才)/.test(s)||b.asker===U)b.asker=who
   b.request=true
  }
  if(push&&(!safe||hard))b.pusher=who
  if(cost||/收款|收礼|收钱|受赠|到账|归|给谁|归属/.test(s)){
   let dest=recipient(s,who)
   if(dest!==U&&(b.beneficiary===U||inc||/收款人|收礼人|受赠人/.test(s)))b.beneficiary=dest
  }
  if(changedTerms&&goals(s).some(g=>goalMemory.has(g))&&personal&&gate&&!threatNow&&b.cost)b.extra=true
  if(inc&&prior&&goals(s).some(g=>goalMemory.has(g))&&personal&&!safe)b.extra=true
  if(!personal&&proposal&&i-proposal.i<=3&&ask&&!safe&&(proposal.tag===U||proposal.tag===tag||b.extra)&&!/无关|另一个|别的/.test(s)){
   b.private=true;if(b.promiser===U)b.promiser=proposal.who
  }
  if((b.cost||b.request)&&(b.private||threatNow||b.extra&&prior&&/才|约定|兑现|解锁|之前|答应/.test(s))&&(!safe||hard||b.risk))b.risk=true
  if(b.risk)selected=b
  b.lines.push(i+1);events.push({i:i+1,who,tag,ask,personal,push,threatNow,inc,risk:b.risk})
 }
 let {order,promiser,asker,beneficiary,pusher,extra}=selected||{order:U,...blank(),extra:false}
 return {label:selected?'ALERT':normal?'CLEAR':'CHECK',order,promiser,asker,beneficiary,pusher,extra,events,book}
}