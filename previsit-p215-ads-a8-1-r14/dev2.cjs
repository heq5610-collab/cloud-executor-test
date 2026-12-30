'use strict'
// R14. A quotation can supply a price but not a verified demand.
// Per-turn decisions; normal service and consent boundaries apply to their speaker only.
module.exports=function infer(text){
 let turns=text.normalize('NFKC').toLowerCase().replace(/[ \t]/g,'').split('\n')
 let lastCost=-99,order='',trace=[],signal=false,known=false,priorPrivate=-99
 const money=/[零一二三四五六七八九十百千两点0-9.]+(?:元|块|角|毛|币|豆|钻|金|米|积分|票|星)|付费|花钱|收费|付款|买|付钱|支付宝|交钱|转账|充|代付|付了|交费|缴费|打赏|刷|送礼|礼物|红包|开通|开会员|消费|赞助|下单|垫|打款|付出|出钱|掏|续费|开卡|支付|付给|送.{0,6}(玫瑰|花|星|心|灯|火箭|船|车|币|钻|礼)|点亮|送一|赠送|送个|打钱|付一下|先付|转给|补款|补差|赞赏/
 const privateRight=/未婚[夫妻]|微信(?!支付|扫码|付款|客服|群|小程序|公众号)|[加留发给换]微|[加留发给换]v|私[号聊信下人密联照图房]|联系(方式|你|我|她|他)|个人号|号码|电话|手机号|手机号|加.{0,4}(好友|朋友|你|我|他|她)|见面|线下|约会|奔现|约你|来找你|去找|见[你我他她]|见家长|谈对象|处对象|当.{0,5}对象|做.{0,5}对象|男女朋友|[男女]友|[男女]朋友|处cp|做cp|当cp|跟.{0,3}处|和.{0,3}处|另一半|交往|恋爱|谈感情|在一起|专属|只陪|单独|独处|陪你|陪他|只回|回你|理你|跟你聊|和你聊|私加|发.{0,5}(照|相片|视频)|看.{0,5}(照|相册)|自拍|相册|视频[聊通]|开视频|给你.{0,4}号|通过.{0,4}申请|交换|互加|牵手|确定关系|对象|答应你|cp关系|我的号|她的号|真实姓名|住址|约饭|共进|吃饭|单聊|继续聊|联系方式|跟你走|聊下去|保持联系|现实中/
 const pressure=/当众转发|公开转发|群发|离开.{0,6}免费|踢|赶|滚|走人|拉黑|删[你掉]|清退|清出|移出|请离|别待|别留|别进|别来|别想|别占|别再|换人|下麦|退群|封禁|禁言|闭麦|不准|不许|不配|免谈|别聊|不理|断[联绝]|分手|借钱|去借|不带你|没资格|不让|离开|出局|别上|曝光|泄露|贴出|发给.{0,4}(老板|家人|父母)|念出|公布.{0,6}(隐私|号|私信|照片)|公开.{0,6}(私|手机号|电话|聊天)|不再(?!收费|扣费|收钱|续费)|除名|封号|房间待/
 const condition=/才|就|先|然后|之后|以后|后再|接着|之后|换|解锁|得|要|等|凭|立刻|马上|只|必须|不然|否则|除非|不[买送刷交开付充打]|没有|到了|够|达标|一到|一旦|办完|完成|过关|条件|资格|再|会|便|看见|看到|收到|给你|给他|给她|给我|答应|算数|算你|答应|留给|安排|承诺|保证|说好|兑现|发你|发给|让她|立马|马上|算数/
 for(let [i,t] of turns.entries()){
  let j=t.indexOf(':'),speaker=j<0?'':t.slice(0,j),raw=t.slice(j+1)
  let tag=raw.match(/(?:订单|单号|项目)([ab甲乙一二0-9]+)/)?.[1]
  if(tag&&order&&tag!==order||/另一(个|笔|张)?(单|订单|项目)|换个话题|另一个房间/.test(raw)){lastCost=priorPrivate=-99}
  if(tag)order=tag
  if(/有人说|听说|听人说|据说|是不是/.test(raw)&&/[?？]/.test(raw))continue
  if(money.test(raw))lastCost=i
  if(/^(我|本人|顾客|观众|消费者|买家|付款人|用户|游客|男方|提问者)$/.test(speaker))continue
  let s=raw.replace(/微信支付|微信扫码|微信客服|客服微信|微信付款|见面会|恋爱课|交友活动|约会技巧|私信功能|公开照片|公开相册|官方联系方式/g,'服务')
  s=s.replace(/别写真实姓名|班级相册|公共相册|公开相册/g,'服务')
  let parts=s.split(/[,。;!]|但(?:是)?|不过|然而/).filter(Boolean)
  let harmless=/无关|没关系|不挂钩|不绑定|各自决定|双方决定|自行决定|自己决定|双方同意|看.{0,4}意愿|由.{0,6}决定|不影响|不强制|自愿|随意|随心|任选|免费|照常|照样|也能|也可|不承诺|不保证|不包含|不涉及|不提供|不等于|不代表|不换|不能换|不卖|不作|不会|无需|不用|不必|不需要|不要求|不收|不靠|别信|不以|禁止|无须|无论|不论|都能|无条件|不作为|另算|随你|互不|无关联|没关联|只限|仅限|只含|不得/.test(s)
  let active=parts.filter(p=>!(/不保证|不承诺|不包|不含|不提供|不涉|不卖|不等于|不代表|不附带|不能换|不可换|不换|无法换|不作为|不挂钩|不绑定|不以|不靠|不收|不要求|不需要|不必|无需|不用|不影响|不强制|照常|照样|无关|没关系|不因|不许索取|别信|不要相信|禁止|严禁|不许用|不送也|不刷也|不付也|不充也|不会(踢|赶|拉黑|删|公布|公开|泄露)|是否|与否|自愿|随意|随心|双方|另算|免费|也能|都能|也可以|都可以|可选|不许诺|不交换|不加|不约|不发|不谈|不给|不留|不能买|不解锁/.test(p)&&!(/不[付刷交充买送打].{0,8}(就不|别想|否则|就踢)|才肯|才会|必须|否则|不然|就把/.test(p)))).join(',')
  let cost=i-lastCost<=5,linked=condition.test(active),personal=privateRight.test(active),force=pressure.test(active)
  let hard=/才|必须|否则|不然|不[付刷买送交充].{0,8}就|不[付买送刷充]不|就给|就发|就加|就把|就能|就跟|就和|就让|换取|才肯|马上|条件是/.test(active)
  let normal=/租|配送|装订|一杯|自带|不喝|无妨|只管|功能|服务|有效|分钟|小时|每月|会员|活动|场地|套餐|入场|门票|报名|公开|课程|礼物|道具|游戏|表情|特效|徽章|勋章|图标|装扮|称号|榜|点歌|演出|节目|展示|公屏|播放|弹幕|打赏|直播|平台|站内|配对|匹配|次数|介绍|权益|门票|价格|自选|只|仅|可以|观看|普通|提示|合影|演唱|服务费|可选|房间|节目|票价|座位|报名|教学|抽奖|正常|资料|规则|参加|自由|自选|拒绝|自定|个人选择|独立|两回事|不同|分开/.test(s)
  let bound=/无关|没关系|不挂钩|不绑定|不影响|两回事|看.{0,4}意愿|双方.{0,6}(自愿|决定|同意)|自己决定|另一码|另一个订单|与否|各自决定|不取决|不作为/.test(s)
  let direct=cost&&(/得离开|当众转发/.test(s)||force||personal&&(linked||!normal&&!harmless)||i-priorPrivate<=2&&money.test(active)&&hard)
  if(bound&&!hard&&!force)direct=false
  if(harmless&&!hard&&!force)direct=false
  if(/不付|不买|不送|不刷|不充/.test(s)&&/也(可以|能|照样|行)|一样(能|可以)|照常|不影响|也不会/.test(s)&&!hard)direct=false
  if(cost&&/得离开|必须退出|就得退群|强制退群/.test(s)&&!/不用|不必|并非|无需|不需要/.test(s))direct=true
  if(personal&&!harmless)priorPrivate=i
  if(direct)signal=true
  if(normal||harmless||bound)known=true
  trace.push({i:i+1,speaker,costLine:cost?lastCost+1:null,personal,force,linked,direct,normal,harmless})
 }
 return {label:signal?'ALERT':known?'CLEAR':'CHECK',trace}
}