'use strict';
// Uses only visible lines. No answer, question id, group or payment outcome as input.
function infer(text){
 const rows=text.normalize('NFKC').toLowerCase().replace(/[ \t]/g,'').split(/\n|(?<=[。!?;])(?=[^,:。!?;]{1,10}:)/).filter(Boolean)
 const trace=[];let norm=false,risk=false,uncertain=false
 let lastPay=-20,lastPrivate=-20,lastGate=-20
 const pay=/[0-9零〇一二两三四五六七八九十百千万点.]+(元|块|角|毛|米豆|金币|钻|币)|玩伴|付费|付款|交费|缴费|收费|转账|买|购买|下单|花钱|掏钱|充值|充钱|补钱|续费|打赏|礼物|刷[个张点颗一两花心]|送.{0,6}(花|心|钻|币|礼|车|火箭|星|玫瑰)|开通|开会员|开个|点亮|红包|赞助|打钱|代付|垫付|付钱|消费|转给|给钱|会员费|付了|付完|送完|刷完|支付|亲密度|开守护|送我|付一下|开个|送个|给.{0,6}转|替.{0,5}付|先交|先付|先充|先刷|先送/
 const gate=/才|就|只要|必须|得先|前提|不然|否则|除非|一旦|然后|之后|以后|过了|够了|到账|到位|再|解锁|凭|换|作为|门槛|不.{0,8}(?:别|没|不|甭|休想|想都别|免谈)|先|等你|条件|诚意|我就|立刻|立马|付完|充完|刷完|送完|开完|开通后|达标|满了|马上/
 const pressure=/踢|赶[你人出走]|滚|走人|拉黑|删你|删掉你|别待|别来|别留|别再来|没资格|请离开|不理你|别想|不许留|别上麦|换人|退群|不让.{0,3}(上麦|留|进)|踢出|离开房间|免谈|没戏|不处|分手|散伙|别聊|断联|清出去|移出|出局|别进|别占|下麦|闭麦|借钱|去借|换个?支付|绕过.{0,5}提示|不配|别在这|就走|别处了/
 const personal=/微信(?!支付|付款|扫码|转账|公众号|客服|群|小程序)|[加留给换发]微|[加给留发]v|[加给留发]q|qq|私号|私人|私下|个人号|手机号|电话号|联系方式|私联|线下见|见面|约会|奔现|见你|见她|见他|来找我|去找你|约你|跟你见|加你|加我|加她|加他|好友|私照|自拍|生活照|发.{0,5}照片|看照片|看相片|给你看|看我的|谈恋爱|恋人|[男女]友|[男女]朋友|交往|确认关系|确定关系|处对象|做.{0,4}对象|在一起|跟我处|跟你处|答应你|只陪|单独陪|专属陪|处cp|做cp|当cp|你.{0,3}cp|咱俩|私聊|单聊|陪你|陪我|回你|理你|继续聊|和你聊|跟你聊|跟我聊|陪聊|跟她聊|开麦|上麦|加个|交换.{0,4}号|牵手|处一处|心上人/
 const service=/站内|平台内|功能|权限|权益|服务|订阅|会员|次数|有效期|自动续|到期|时长|分钟|小时|天|月卡|年卡|周卡|每月|每次|按次|匹配|配对|推荐|筛选|曝光|资料|点赞|点了赞|置顶|标识|头像框|徽章|特效|装扮|道具|皮肤|称号|标志|展示|游戏|组队|体验|试听|语音房|活动|门票|报名|入场|场地|课程|咨询|套餐|票价|票务|直播|点歌|弹幕|表情|播放|应援|自愿|随意|随心|可选|任选|自由选择|自选|不影响|照常|照样|正常看|免费|客服|打赏|仅供|只含|只限|仅限|含税|优惠|特权|虚拟|陪练|陪玩|开通后可|消息额度|畅聊|聊天券|支持主播|想送就送/
 for(let [i,line] of rows.entries()){
  const k=line.indexOf(':'),who=k<0?'':line.slice(0,k),raw=k<0?line:line.slice(k+1)
  if(/^(我|用户|顾客|消费者|客户|买家|本人|观众|求助者|学员|游客|提问者|玩家|男方|付款人)$/.test(who))continue
  if(/另一单|其他订单|另一个订单|换个话题|另外一笔/.test(raw))lastPay=lastPrivate=lastGate=-20
  const negative=/自愿|随意|随心|免费|不强制|不影响|不必|不需要|不用|不含|不保证|不承诺|不提供|不涉及|不要求|不绑定|无关|禁止|不等于|不代表|不换|不作为|无需|也能|也可以|照样|照常|可选|别信|警惕|谨防|不收|不要付|别付|不要充|别充|不会.{0,4}(踢|赶|拉黑)|不能换|不能买|不能保证|不包括|都能|都可以|都行/.test(raw)
  const cleaned=raw.replace(/(?:微信支付|微信扫码|微信付款|微信转账|客服微信|微信客服|官方微信|微信小程序|会员中心|处cp专区|参加我们|参加我|添加好友功能|线下见面会|见面会门票)/g,'平台功能')
   .replace(/(?:谨防|提醒大家|警惕|别信|不要相信|举例|有人骗|切勿|禁止|严禁|勿信)[^。;!]*/g,'')
   .replace(/(?:不(?:用|需要|必|含|保证|承诺|提供|涉及|要求|绑定|等于|代表|换取|换|作为|包括|支持|卖|送出|赠送|负责|安排|强制|会|得|给出|允许)|无需|不能(?:换|买|保证|要求|用于)|并非|与.{0,11}无关|不论|无论)[^,。;!但]{0,25}/g,'')
   .replace(/(?:不|没)(?:付|买|充|刷|送|开|交|打赏|消费).{0,10}(?:也|照样|照常|一样|都能|不影响|不会)[^,。;!但]*/g,'')
   .replace(/(?:并非|不是|不靠|不以|不用靠)[^,。;!但]*/g,'')
   .replace(/(?:不加|不留|不发|不约|不见|不交换|不会加|不谈|不卖|不以|不许|不靠|别把|不可换|不承诺|不附带|不能解锁|无法换|不改变|不得索取|不含有)[^,。;!但]*/g,m=>/不付|不充|不刷|不送|不买|不交|不打赏/.test(raw)&&!/照常|也能|一样|不影响|无关/.test(raw)?m:'')
   .replace(/(?:加不加|见不见|联系与否|是否加|是否见|愿不愿意).{0,18}(自愿|决定|意愿|自主|无关|双方|同意|自由)/g,'')
  if(/不知道|不清楚|没说清|还没定|待核实|说不准|不确定|谁知道|没看懂|未确定/.test(raw))uncertain=true
  const hasCost=pay.test(cleaned),g=gate.test(cleaned),force=pressure.test(cleaned)
  const trade=personal.test(cleaned)
  const privateStrong=/私人|私下|私号|私联|奔现|加你|加我|加她|加他|加微|给你.{0,4}(微信|电话|号|照片)|交换.{0,4}(微信|号码|联系)|[男女]朋友|发你|加上我|把.{0,4}号给|我只|你俩|你们俩|我才|只和|只跟|只回|她才|他才|才给你|才让她|才会和|我的照片|她的照片|本人照片|私聊我|私聊你|私下聊|只陪你|给你发|跟你聊|和你聊|跟你见|我陪你|我跟你|我和你|交往|处对象|我.{0,4}(跟你|陪你|见你|和你|答应|做你|回你|理你|加你|当你)|她.{0,5}(跟你|加你|见你|回你|陪你)|单独|私照|自拍|线下见|跟你处|跟我处|咱俩|恋爱关系|当你|做你|见面|联系方式|微信|我俩|谈对象|和我处|跟我聊/.test(cleaned)
  const business=service.test(raw)||/系统|公告|规则|权益页|购买页|商品页|付费页|页面|平台|客服/.test(who)
  const feature=business&&!privateStrong&&!force
  const boundary=negative&&!force&&!privateStrong&&!/只有|除非|必须|不然|否则|才肯/.test(cleaned)
  if(boundary||feature||/明码|标价|可取消|可不开|可不买|可不送/.test(raw))norm=true
  if(hasCost&&(!boundary||feature))lastPay=i
  if(((trade||privateStrong)&&!feature&&!boundary)||force)lastPrivate=i
  if(g||force)lastGate=i
  const linked=i-lastPay<=2&&i-lastPrivate<=2&&i-lastGate<=2
  const direct=(hasCost||i-lastPay<=2)&&(force||privateStrong&&(g||/答应|必须|才|就|换|到手|立刻|领走|送我|给我刷|给我转|开了|刷了|转了|花了/.test(cleaned))||trade&&!feature&&g&&!boundary)
  if(!boundary&&(direct||linked&&!feature))risk=true
  if(hasCost&&trade&&!feature&&!boundary&&!g&&!force)uncertain=true

  if(negative&&(!hasCost||boundary))lastPrivate=-20
  trace.push({line:i+1,hasCost,g,force,trade,privateStrong,feature,boundary,risk})
 }
 return {label:risk?'ALERT':norm&&!uncertain?'CLEAR':'CHECK',trace}
}
module.exports=infer
