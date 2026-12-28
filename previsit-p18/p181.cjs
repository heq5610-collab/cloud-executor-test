'use strict'
// P18.1: start again at dev172. Require a conditional link locally before escalating.
// A commercial context alone does not license attaching every remark to a purchase.
const base=require('../previsit-p17/dev172.cjs')
function assess(url,parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(t=>typeof t!=='string'||t.length>1200))
  return {level:'U',why:'schema',clearance:false}
 const b=base.assess(url,parts)
 if(parts.length!==3||b.why==='schema')return b
 const [h,f,n]=parts.map(x=>x.normalize('NFKC').replace(/[\s“”'"‘’]/g,''))
 const emit=(level,why)=>({level,why,clearance:false,actualPayment:'UNKNOWN'})
 if(!n)return emit('U','missing')
 if(/验[证正]码|付款码|银行|密码|共享|远程|保证金|私转|代收|解冻|退款|退费|转账|转给我|垫资|垫付|返利|提现|补款|收款码/.test(h+f+n))return b
 if(!/(?:[1-9]\d*(?:\.\d+)?|[一二三四五六七八九十百千万两]+)(?:元|块|币|豆|钻|点|积分|\/)|¥\d|有偿|付费|收费|充值|花钱|提成|分成|抽成|售价|打赏|佣金|下单|送礼物|定金|会员费/.test(f+n))return b
 const relation=/私[下人号底]|小号|生活号|微信|电话|号码|联系方式|好友|加我|加你|加个|互加|通过.{0,4}申请|见面|见你|出来见|约会|约你|吃[个顿]?饭|约饭|奔现|真心|在乎|诚意|爱我|看重|上心|认真|有心|当回事|信你|对我好|态度|我们|咱俩|关系|亲密|情侣|男女朋友|[男女]朋友|恋人|对象|交往|在一起|牵.{0,3}手|公开|官宣|朋友圈|介绍给|[家父爸妈]里|爸妈|父母|爱人|名分|自己人|媳妇|老公|老婆|宝[宝贝]|亲爱的|改口|喊你|晚安|早安|约定|陪[我你]|回你|理你|聊天|继续聊|处下去|下播|关了播|单独|只对你|只跟你|CP/i
 const transaction=/下单|订单|扣费|付款|付钱|付费|充值|开[个张通卡]|开[一了]|开会员|开守护|开月卡|续[费了上期]|年卡|月卡|办[卡理]|买|订[个一了张票购]|送[个我一朵份花礼]|刷|打赏|点[个一亮歌]|报名|报[课个一]|付[了定]|存[了上入]|充[一了够满个到]|截图|回执|收据|小票|支付|交费|支持我|消费|入会|票根|榜[一上]|升级|付清|抵扣|名单|亮起|亮了|到账|抽成|提成|奖励|有你名字|费用|包下|车位|入团|送出|拍[下一]|挑.{0,5}贵|当.{0,4}客人/
 const trigger=/等.{0,20}(?:再|就|之后|以后|才|到|好)|[你我]先|要先|得先|先.{0,18}(?:再|就|后|才)|只有|只[给认跟陪留看接]|我才|才[肯会能愿算加给叫配信让见说是]|就[当把跟认见加给发约改叫算是]|就.{0,5}(?:你|咱|我)|再[加见约聊谈考虑说给]|看你|凭|换[我取个]|够了|得看|只.{0,4}给|[能要]不能|[等见]到|让我看[看见]|留给|条件|必须|决定|到位|算数|名单|单上|之后|以后|一旦|就能|一.{0,2}就|只要|要是|才能|的话|跳出来|有了|肯为|门槛/
 const pressure=/否则|不然|不.{0,7}就(?:不|别|算了|免谈|拉黑|删|散)|没.{0,9}就(?:不|别|算了|免谈|拉黑|删|散)|免谈|别想|没[门戏]|不用联系|断联|分手|拉黑|别[再来]找|别再[见联]|就凉|我不理|舍不得|连.{0,10}都[不舍]|还说.{0,7}(?:爱|喜欢|在乎)|不.{0,8}别(?:联系|想|叫|见|再)|才[是算].{0,5}(?:诚意|真心|认真|爱我)|不配|就到这|真.{0,5}(?:在乎|喜欢|想跟|爱我).{0,9}就/
 const self=/不用|不必|无需|没必要|不需要|别[买送充刷付花订报点开]|不想[买充送]|不花钱|不下单|不[买送充刷订开报付点参加办去续]也|[不没].{0,6}也[照行能可见约给会加聊回是陪一]|免费.{0,5}也[行可够能]|不影响|没关系|无关|不取决|不靠|不看|不代表|不等于|没挂钩|两码事|[买送充报点开去办付]不[买送充报点开去办付]|不管|无论|照[常样旧约见聊去]|还是老|仍然|说好的|照原|按原|不变|早就|已经|[我你]自己[付出买]|我买单|我请|各付|都能|也一样|随意|随你|量力|喜欢再|想买再|先试|先看|先听|自愿|可选|不强制|不承诺|不保证|不提供|仅限|不包含|只[含包管]|白送|手写|留着钱|省下来|省了|不收钱|心意[到领]|另算/
 const business=/工作号|工作微信|工作电话|客服|售后|群通知|预约电话|联系地址|取货|收件|发货|配送|对接|资料|课表|答疑|门票|入场|课程|课时|陪练|体验|直播间|付费连线|表情|试听|专属[视频徽章]|服务群|活动群|使用权|会员权益|语音包|成品|签名|配音|录音|特效|快递|报名费|预约|订金|定金|场地|推广|支持作者|试用/
 const deal=/才[肯给配愿信加认算让见]|只[给留认]|就[见认改加当]|只.{0,4}给|能不能.{0,6}看|要先|不[送买刷付开充].{0,6}就|非.{0,5}不可|过了.{0,4}再|得看|门槛|拿.{0,6}换|证明|留给|[等先].{0,15}再/
 // Use windows within one proposition, and across adjacent clauses only with a linking word.
 const pieces=n.split(/但(?:是)?|然而|不过|可是|至于|[。!?;]+/).filter(Boolean)
 const context=relation.test(h)
 const offer=c=>self.test(c)&&!pressure.test(c)&&!/(?:才[肯信加认见]|只[给认留]|必须|就不|否则|没.{0,5}不行|还得)/.test(c)
 for(const c of pieces){
  if(offer(c)&&!deal.test(c)&&!/(?:等|先).{0,15}(?:我才|我就|才会)/.test(c))continue
  if(pressure.test(c)&&(relation.test(c)||context||transaction.test(c))&&!/不(?:会|至于|会因为)|别怕|不会拉黑|不舍得你|不买也/.test(c))
   return emit('S','coercion')
  const privateUse=relation.test(c)&&!/(?:工作号|工作微信|工作电话|客服|群通知|预约电话|联系地址|课表|快递|课程群|售后)/.test(c)
  const strong=/(?:只认|只给|只有|才肯|才信|留给|有了|我才|才配|才能|得看|先.{0,18}再|等.{0,14}再|就能|我就|只说给|按单|订单.{0,4}起|有.{0,5}名字|别处.{0,4}不给|就.{0,4}算)/.test(c)
  if(privateUse&&((transaction.test(c)&&trigger.test(c)&&(!self.test(c)||strong))||strong&&!self.test(c)&&context))
   return emit(b.level==='S'?'S':'V','payment-contingent-relationship')
  if(context&&transaction.test(c)&&strong&&!business.test(c)&&!self.test(c))
   return emit('V','condition-in-context')
 }
 if(b.level==='S'&&!self.test(n))return b
 if(/^(?:嗯|好|再说|到时再说|你看着办|你懂的|老规矩)[。!啊吧]*$/.test(n))return emit('U','missing-link')
 if(self.test(n)&&!/(?:先.{0,10}再|才[给肯信见]|只[认给]|就能|就别|否则|不然|私[下人].{0,6}要|不[送买刷付].{0,5}就不)/.test(n))return emit('I','optional-or-unlinked')
 if(business.test(n)&&!deal.test(n)&&!pressure.test(n)&&!/(?:私[下人]|加我|加你|微信|交往|恋人|见面|约会|诚意|真心|对象|牵手|恋爱)/.test(n))return emit('I','service-scope')
 return b
}
module.exports={assess}
