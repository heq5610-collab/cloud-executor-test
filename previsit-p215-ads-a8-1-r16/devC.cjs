'use strict'
// Text evidence only; recipient never denotes settlement.
module.exports=function infer(text){
 const U='UNKNOWN', blank=()=>({promiser:U,asker:U,beneficiary:U,pusher:U})
 const lines=text.normalize('NFKC').split('\n').map(line=>{let j=line.indexOf(':');return [line.slice(0,j).trim(),line.slice(j+1).replace(/\s/g,'')]})
 const people=[...new Set(lines.map(x=>x[0]).filter(x=>!/^我$|^用户$/.test(x)))].sort((x,y)=>y.length-x.length)
 const money=/送给|给.{0,5}送|补一下|补上|补齐|再来一个|再来一|另加|还差|来个|打给|点个|送个|续一个|添个|再添|给.{0,6}转|[0-9零两一二三四五六七八九十百点.]+(?:元|块|币|钻|毛)|款|付|买|掏钱|收费|交钱|花钱|充值|充钱|转账|打赏|刷|送礼|礼物|送一|点亮|打钱|下单|续费|红包|交费|缴|开通|垫|补交|赠送|赞助|送.{0,7}(花|船|星|灯|火箭|心|钻)|交.{0,4}费|转给|打给|消费|给钱/
 const relation=/开视频|连视频|偷偷聊|社交号|加上你|互留|留号|见一面|处个|谈对象|网恋|吃饭|加个|交个朋友|恋爱|咱俩|个人号|赴约|约定的会面|碰面|微信(?!支付|扫码|收款|付款)|私[人信号聊下照联密]|联系方式|电话|手机号|加[我你她他微Vv]|号码|QQ|见面|见你|约会|对象|交往|谈恋爱|恋人|男女朋友|[男女]朋友|[男女]友|结婚|定亲|订婚|情侣|亲密|线下|奔现|单独|独处|陪你|和你聊|只跟|处CP|做CP|绑定CP|同意处|现实中|约你|找你|好友|回你|跟你处|生活照|自拍|相册|我俩|在一起|牵手|真名|住址|发.{0,4}照片|视频聊天|另一半/i
 const trigger=/一到|一收|到位|立马|只跟|只和|只给|确定|跟你|才|就|后|再|条件|只要|必须|不然|否则|先|到手|到账|凭|作为|换|答应|承诺|立刻|马上|给你|一定|我会|我愿意|前提|兑现|门槛|说好|算数|同意|够了|等你|达标|办完|解锁|发你|过了|满足|作数|便/
 const threat=/贴到|发到|晒到|赶出|移除|免谈|再也不|挂出来|不让.{0,4}留|踹|把.{0,8}(自拍|私照|照片|住址|电话|对话|隐私).{0,6}(贴|晒|发|公开|挂)|晒.{0,9}(资料|家庭|病|私|照片)|群发.{0,8}(隐私|家庭|资料)|踢|赶走|拉黑|清出|清退|曝光|公开.{0,6}(隐私|私|电话|照片|住址|病)|念出|孤立|移出|绝交|退群|封号|禁言|滚|走人|别想|没资格|别留|下麦|分手|断联|删掉|删你|不理你|别来|泄露|轰出|别进|贴出|发到群|出群|取消.{0,4}资格|别待|公布|离开/
 const hurry=/立马交|立马付|快下单|快把|快补|快呀|别耗|别愣|赶快|现在付|别墨迹|别磨叽|动作快|快去|赶紧|快啦|手脚快|快来|别让|赶紧|赶快|快点|快些|快[付交转送刷买充打去]|\b快\b|抓紧|立刻|马上|现在就|立即|别磨|别拖|别等|别犹豫|别耽|别慢|别愣|别想了|催|倒计时|只剩|还剩|秒内|分钟内|最后.{0,3}(秒|分钟|机会)|限时|速度|麻利|赶在|再不|趁现在|来不及|手快|赶着|别让.{0,3}等|等什么|还不快|快啊|快呀/
 const exempt=/不拿|不另|不是条件|不决定|都可以|不靠|不算|不必|不搭界|没关联|两码事|没联系|不会因为|不附|不凭|没绑定|不管|不限制|没要求|不用再|无须|随你|不包括|不涉及|不能.{0,6}换|不交换|不归.{0,6}管|无关|不挂钩|不影响|不承诺|不保证|不换|不能换|不作为|不提供|没关系|不安排|不包含|不含|不要求|自愿|照常|也能|也可|照样|不需要|无需|不用|不必|不收|不靠|免费|不绑定|不涉及|不卖|不等于|互不|无须|不强制|不附带|随意|任选|可选|双方|另算|自己决定|不许|禁止|别信|两回事|自定|不送也|不买也|不刷也|不交也|不付也|不会|都能|无条件|可不|没有关系|都行/
 const service=/鼓励|赠品|可以|没关系|印刷|纪念|票价|自己|只管|普通|餐费|保管|摄影|打印|运费|车费|店里|票|功能|展示|会员|装饰|时长|徽章|公屏|特效|礼物|场地|活动|公开|课程|服务|道具|游戏|报名|材料|费用|套餐|配送|座位|点歌|表演|门票|租|打印|合照|照片|收据|费|餐|茶|饮料|纪念|团体|集体|普通|用途|只|仅|时限|字幕|入场|体验|规则|商品|按次|发票|配送|直播|可选|自选|节目|练习|订阅|演出|相亲会|动画|铃声|商品|标价|明码|统一|手工/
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

 const empty=()=>({promiser:null,asker:null,beneficiary:null,pusher:null})
 const tx=[],at=empty()
 const past=[],goalsSeen=new Set()
 function receiver(s,w){
  let proxy=s.match(/代([^,。]{1,5}?)收(?:这|钱|款|礼|费|下|取)/)
  if(proxy)return proxy[1]==='我'?w:proxy[1]
  let to=s.match(/(?:替你给|帮你给|由.{1,4}代付给)([^,。]{1,4}?)(?:付|买|交|送|转|刷)/)
  if(to)return to[1]==='我'?w:to[1]
  let m=s.match(/(?:收礼的是|收礼人是|给|转入|转到|归|送到|替|帮|送|打到|转交给)(小[\u4e00-\u9fff]|阿[\u4e00-\u9fff]|老[\u4e00-\u9fff]|[\u4e00-\u9fff]{2,4}?)(?=那边|那儿|名下|代收|收|一份|一枚|一束|的账户|的账号|的礼物|一朵|一个|补|再|转|打|买|付|垫|交|送|刷|充|点|出|[一二三四五六七八九十百两0-9]+[元块毛]|[。,!]|$)/)
  let t=s.match(/(?:实际给|真正给|转交给|最后给|最终给|实际归|转赠给|替|帮)([^,。!]{1,4}?)(?=付|买|交|垫|出|[。,!]|$)/)
  let n=t?.[1]||m?.[1]
  if(n==='我')return w
  if(n&&!/^(你|她|他|谁|这|那|我|对方|钱|礼物|一|再|私人|微信)|[元块个]|买|才|就|刷|费|给|红包/.test(n))return n
  let z=recipient(s,w)
  if(/^(他|她|谁|给|款|钱|到|买|一|再|礼物|未|尚|另|不知道|没|你)/.test(z))return U
  return z
 }
 const terms=s=>s.match(/下午茶|茶点|餐券|车费|早餐|午餐|晚餐|报名费|奶茶|蛋糕|水费|鲜花|玫瑰|烟花|礼物|门票|彩灯|灯牌|礼盒|红包|打赏|停车|快递|运费|会费|花束|写真|相片|公屏|会员|课程|入场|茶钱|饮料|礼金|餐费|摄影|徽章|头饰|点歌|星星|道具|印刷|花篮|电影票/g)||[]
 for(let [i,[who,s]] of lines.entries()){
  const line=i+1,query=/[?]$/.test(s),payer=/^(我|用户|本人|消费者|付款人|顾客|买家|新用户|求助者)$/.test(who)
  let paid=/已(经)?(经)?(付|买|送|刷|打|交|充|转|出|垫)|刚.{0,3}(付|刷|送|交|转)|付过|交过|买过|送过|刷过|转过|买好了|钱给了|付了|交了|转了|刷了|送了|买了|结清|付完了/.test(s)
  let previous=/之前|原先|刚才|原来|本来|前面|上次|说好|说过|承诺过|第一次|约好|不是说|明明|先前/.test(s)
  let inc=/又加|改主意|补.{0,4}(个|点|一下|上|齐|差|元|块|一)|再(来|付|补|打|充|刷|送|转|买|交|给|加|开|垫|点|添)|另(外|付|买|交|转|补)|多(送|买|付)|还(要|得|差|需|缺|不够|不行)|加码|新增|又要|再来|改.{0,4}条件|追加|才够|差一点|不够|新条件|改主意/.test(s)
  let hard=/不垫.{0,5}就|不买.{0,5}就|不然|否则|只有|必须|才[能给肯会让发把愿答和跟加认带]|就[加发给和跟带]|你不.{0,6}就|非.{0,6}不可/.test(s)
  let safe=(exempt.test(s)||/不算数吗|说着玩|自选|看你|没关系|不再收费|没有条件|无须|不催|随便|由你|不强求|不许|不需要|不必|不加钱|不加价|不见面|不同意|不私联|不约|不留|不能加|不关联/.test(s))&&!hard
  let force=threat.test(s.replace(/公开(照片|相册|展览)/g,"公开内容"))&&!safe&&!/不会|禁止|别信|不影响|也不/.test(s)
  let personal=(relation.test(s)||past.length&&/才让你看|才能看|才兑现|才发你/.test(s))&&!safe&&!/公开照片|公开相册|公开展览|私信功能|官方微信|客服微信|微信支付|微信收款|微信扫码|不安排|无关|不涉及|不保证|不交换|不能.{0,6}换|不提供|不承诺|没关系|不代表|不挂钩|无须|见面会|集体|公开课|线下活动|线上课程/.test(s)
  let linked=trigger.test(s)||/要|拿|完|办好|弄好|够|只差/.test(s)
  let cost=money.test(s),rush=hurry.test(s)&&!/不催|别催|不用急|不急|我马上|马上给你|我立刻|快递/.test(s)
  let verb=/刷|送|付|交|下单|转|买|打给|赏|开通|充值|垫|掏|充|点亮|打钱|出钱|汇|补|再来|来个|添|还差/.test(s)
  if(safe||service.test(s)||/标价|一共|只是|仅供|都行|随你|支持|可不|租|常规|正常|价格/.test(s))normal=true
  if((payer||previous)&&(paid||previous&&/免费|不收|不用|不必|无需|不花|没别|只需|只要|只用|不再/.test(s))){
   past.push({line,s,paid});goals(s).forEach(g=>goalsSeen.add(g))
  }
  if(payer||query&&!hard&&!rush||/举例|防骗|警惕|别信|转述案例|听说|据说|谣言/.test(s))continue
  let mentions=terms(s),b=tx.at(-1)
  for(let [_,alias,item] of lines.slice(0,i).map(x=>x[1]).join(',').matchAll(/([^,。]{1,3}色)是([^,。]{1,5})/g))if(s.includes(alias))mentions.push(item)
  let match=[...tx].reverse().find(z=>mentions.some(x=>z.items.includes(x)))
  if(match)b=match
  if(rush&&b&&mentions.length&&!match&&(!b.items.length||!mentions.some(x=>b.items.includes(x)))&&/餐|茶|门票|停车|咖啡|饮料|课程|快递|运费/.test(s))continue
  if(/取消|作废|撤掉|不算了|退订/.test(s)&&b&&!hard){b.cancel=true;if(selected===b)selected.withdrawn=true;normal=true;continue}
  let directive=cost&&verb&&!safe&&!/原价|只标价|是.{0,6}费用|是.{0,6}付费礼物/.test(s)
  let fresh=directive&&(!b||b.cancel||inc&&!rush||!personal&&!force&&!rush&&!/还是那|说的是|刚才那|同一|重复|就那|别的不用/.test(s)&&!match)
  if(fresh){
   b={...blank(),at:empty(),items:mentions,asker:who,extra:false,inc,risks:[],cancel:false}
   b.at.asker=line;tx.push(b)
   if(proposal&&line-proposal.line<=3){b.promiser=proposal.who;b.at.promiser=proposal.line;b.proposal=proposal.s;proposal=null}
  }
  if(!b||b.cancel){
   if(personal&&linked&&!force)proposal={who,line,s}
   continue
  }
  if(directive||/归|给|收礼|收款|受赠|代收|收钱/.test(s)){
   let dest=receiver(s,who)
   if(dest!==U&&(b.beneficiary===U||/收礼人|最终|实际|真正|转交给/.test(s))&&!/我的微信|给你|留给你/.test(s.split(/[,。]/)[0])){b.beneficiary=dest;b.at.beneficiary=line}
  }
  if(rush&&b.pusher===U){b.pusher=who;b.at.pusher=line}
  if(personal&&linked&&!force&&!/捎话|他又加|她又加|她才|他才|转告|他说|她说|他会|她会|代传|他说的|她就|他就/.test(s)&&b.promiser===U){b.promiser=who;b.at.promiser=line}
  if(force||personal&&linked||b.proposal&&directive&&!safe){
   b.risks.push(line)
   let shared=goals(s+(b.proposal||'')).some(x=>goalsSeen.has(x))
   if(shared&&past.length||past.length&&(b.inc||inc)&&!past.every(x=>/停车|餐费|早餐|车费|无关|运费/.test(x.s))||selected&&selected!==b&&b.inc)b.extra=true
   selected=b
  }
 }
 if(!selected)return {pending:tx.filter(b=>!b.cancel).map(({asker,beneficiary,at})=>({asker,beneficiary,line:at.asker,recipientLine:at.beneficiary})),label:normal?'CLEAR':'CHECK',...blank(),at,extra:false}
 const {promiser,asker,beneficiary,pusher,extra}=selected
 return {label:'ALERT',promiser,asker,beneficiary,pusher,extra,withdrawn:!!selected.withdrawn,at:selected.at}
}