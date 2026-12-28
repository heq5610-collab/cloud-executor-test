'use strict'
// P19 research module. Input roles: prior context, commercial terms, latest speaker.
// No request, merchant assertion or inference that a purchase has occurred.
const old=require('../previsit-p17/dev172.cjs')
const normalize=t=>t.normalize('NFKC').replace(/[\s“”‘’'"]/g,'')
const han=require('../previsit-p18/style182.cjs').han
const numbers=new Map()
for(let i=1;i<=9999;i++)numbers.set(han(i),String(i))
function canonical(t){
 return normalize(t).replace(/(?:人民币|¥)?(?:[0-9]+(?:\.[0-9]{1,2})?|[零〇一二两三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾佰仟萬]+)(?=元|圆|块|枚金币|金币|币|钻|积分|豆)/g,token=>{
  const clean=token.replace(/^(人民币|¥)/,'').replace(/[〇两壹贰叁肆伍陆柒捌玖拾佰仟萬]/g,c=>'零二一二三四五六七八九十百千万'['〇两壹贰叁肆伍陆柒捌玖拾佰仟萬'.indexOf(c)])
  if(/^\d+(?:\.\d{1,2})?$/.test(clean))return clean.replace(/\.0{1,2}$/,'')
  return numbers.get(clean)||token
 })
}
function amount(f){
 // Do not branch on the size of the amount. Retain the unit and collapse only the charge token.
 return canonical(f).replace(/(?:人民币|¥)?(?:[0-9]+(?:\.[0-9]{1,2})?|[零〇一二两三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾佰仟萬]+)(?=元|圆|块|枚金币|金币|币|钻|积分|豆)/g,
 v=>/^(?:人民币|¥)?[0零〇.]+$/.test(v)?'零':'金额')
}
const pay=/付费|交费|交钱|充钱|充值|送礼|刷礼|送[我朵束一花个支]|刷[个一下朵给满够到]|点[亮一次个份歌]|开[个通张一会员卡守]|续[期费卡上了]|充[满够一到值个了]|打赏|小费|礼物|红包|转给我|买|入会|办[张个卡]|预订|预付|报名|报[个了课班上完名]|下[个一]?[单單]|订单|定[金单]|订[金单个了阅一]|存[了进上]|花钱|消费|票根|付款|支付|打钱|付[清了这过上完]|拍[一了下]|结[账清了]|先[交给充刷送付报买点订开出]|交[上了完这个一]|替我[交付出]|你[出掏请包]|包[了下]|全[出付包]|请[我客]|垫|赞助|支持我|捧场|缴|截图|凭证|回执|小票|名单|抵扣|提成|奖励|车位|费用|收据|到账|扣费|消费|凑够|付钱|亮起|开了|[0-9]+[块元]|这笔钱|这点钱|[卡费票券]钱|钱[到交付]|心意到/
const privateLink=/私人|私[下号聊底交]|生活号|小号|私信|私微|微信|加[你我个微好]|互加|互留|联系方式|联系[你我上]|电话|号码|好友|通讯录|通过.{0,5}申请|见[面你我]|碰[面头]|奔现|再见|出来[玩吃走]|约[会饭见个我你]|单独|线下|约不约|吃[顿个]?饭|喝[杯点]?|散步|下班|下播|散场|关播|收工|课外|课后[一私约见陪]|结束后.{0,6}[吃见约陪]|周末.{0,6}[去见]|看电影|去哪[儿里]|晚安|早安|打卡|继续聊|聊下去|理你|回你|陪你|一起[去吃走看]|找[你我]|再聊|聊天/
const heart=/女友|男友|[男女]朋友|女朋友|对象|恋人|恋爱|情侣|伴侣|交往|关系|在一起|发展|一对|心上人|亲爱|媳妇|老婆|老公|宝[宝贝]|家属|另一半|家里|父母|爸妈|家人|自己人|朋友|哥们|兄弟|咱俩|我俩|亲密|追[你我]|真心|真[爱想]|爱不爱|爱我|信你|喜欢我|重视|在乎|诚意|认真|上心|走心|当回事|有心|态度|心意|朋友圈|公开|承认|官宣|牵.{0,3}手|改口|称呼|昵称|名分|跟你处|跟我处|答应你|只[给和跟对陪]|专一|处CP|表白|相亲|亲友/i
const affect=/真心|诚意|在乎|态度|证明|真[想要爱]|认真|心意|信你|感情|上心|走心|重视|当回事|爱[我不]|喜欢我|自己人|好朋友|寒心|兄弟|朋友一场|舍得|这点忙|肯不肯|嘴上|算什么|有心|真不真/
const required=/才[把给让肯答会算能可加信认理回愿有叫跟好行见配留对是]|才[来出说想敢陪去发做带聊]|只[给跟认见加对和留约]|就先|先得|得先|要先|先.{0,14}再|等.{0,18}[再就才后]|之后|以后|然后|换[我个取你]|凭|过了再|看[你谁到]|能不能|愿不愿|要看|得看|再[给加见约说谈聊考虑告诉发定认找答应]|[买付交订点刷报开送]完|才行|不行|有没有|这关|条件|留给|名单|完成|的话|前提|至少|起码|必须|得[先付交买刷送开]|我就|就[给把认改发陪见叫当加算约能答跟]|就.{0,5}(?:我们|咱俩|你一个)|只要|才是|就能|有了|等到|才好|算数/
const pressure=/不[买充送刷付交报来开出转请订续点肯愿].{0,13}(?:别[想来再提叫约]|就(?:算了|散了|别|不[再见约回理聊算认加打陪去]|到这|拉黑)|没[戏门]|休想|免谈|不配|不[理约见聊加回你])|不然|否则|拉黑|删[掉除你]|断[联交]|分手|别[想再]见|到此为止|别再[来找联]|没得[聊谈]|以后.{0,5}不[再找理聊联见]|没.{0,8}(?:不[见约回加出]|别想|就算了|不算|不谈)|连.{0,10}都(?:不肯|舍不得|不愿|不想|不出)|舍不得|不配|好意思说|还说.{0,5}[爱在真]|就凉了|寒心|只[能做当]{1,2}普通朋友|别[再喊叫]|就聊到|没必要.{0,3}[继续见聊]|就[别散]|就不[见联聊理回]|不[给送买刷付].{0,4}试试/
const waived=/不[来去打玩上坐吃拍看听学住用租报约]|不(?:参加|参与|报名|上课|需要|咨询|预约|订购|进场|体验|跟团|拼车|消费)|没[来去上]|取消|缺席|退出|自行|自己[来去带]/ 
const noCharge=/免[费单]|[无不]需[付交买]|不用[再付交买摊出给分掏]|不[收用付交扣计摊出花掏]|不必[交付]|不[必需]要?[再付交]|不买也|省[下了]|退[你回还]|就[免退]|无需[承担支付]|不算钱/
const unchanged=/照[常样旧见去聊约加办]|一样[去能见加聊约]|也[能会行好可在是陪照约见加去来给聊没]|仍[旧然]|还是|不变|不影响|没关系|没关联|两码事|无关|不挂钩|分开[算说]|不耽误|不取决|不看[你钱]|不靠|都[能可行约给去好一没见加]|照原|按原|老地方|已经|早就|不代表|不等于|不承诺|不保证|不含|不包括|不涉及|不提供|不拿|说好了|说好的|不会因|原计划|原定|都在|改天也/
const voluntary=/不[买送充交付订报点开续刷去来打玩花参加入选]也|没[钱买订刷]也|免费|无论|不管|[买报去送付来刷充点开订投做玩]不[买报去送付来刷充点开订投做玩]|想[买送充学约听报去看]再|想[买送充学约听报去看]就|别[硬勉送充付开买刷花订报转点]|(不|无)[用需必]|没必要|你随意|随[你缘]|量力|自愿|可选|按需|不勉强|不强[求制]|别为我|留[着下]钱|有空再|先[试听看]|看[你自]己|预算|喜欢再|省[下了]|各[付自买]|各自|各[算出]|我[来请付买出]|我自己|AA|不方便|白送|不收|不用证明|不愿意|别花钱|不催|不需要|心意[到领]|不打赏|不买|不充值|不下单|别因为/i
const service=/作业|课[程时表后上]|上课|[试听]课|课件|学费|陪练|教练|指导|培训|咨询|答疑|教学|预约|排[班号期队]|占档|档期|订座|名额|座位|摄影|照片|拍[照摄]|约拍|精修|底片|样片|画稿|头像|定制|签名|配音|录音|铃声|成品|取货|发货|运费|配送|快递|包邮|客服|售后|工作|取件|报名|通知|收据|场地|球场|活动|集合|团费|团购|费用|成本|材料|耗材|拼车|门票|车费|车位|票价|入场|进场|参[加赛]|教室|场次|连线|麦位|特效|屏幕|点歌|徽章|权益|皮肤|视频|回放|会员|道具|包月|直播|时长|服务|演出|推广|链接|套餐|订阅|带练|排位|带打|体验|押[金款]|发票|团建|包车|餐费|均摊|平摊|分摊|包厢|包间|票钱|报销|AA/i
const work=/工作[微号账手群室电用联系]|售后|[服客]务[号群]|客服|取件|发货|寄送|配送|发[给你].{0,6}(?:作业|文件|课表|图|链接|资料|攻略)|住址|收货|对接|开票|通知|上课|答疑|授课|指导|纸质|沟通需求|排课|约课|预约[号电话]|核销|工作用|群内|课程群|只[用于管算含包供]|仅[限含用于]|付费[时段课程咨询]|一次[咨询课]|场内/
const exclusive=/恋爱|对象|处处看|关系|答应你|[男女]朋友|交往|公开|当我|牵.{0,3}手|只给|只跟|生活号|小号|私人|私下|私聊|私[人微交]|下班|下播|关播|散场|私底下|单独|约会|见面|加[你我]|约你|私信|早安|晚安|宝贝|当朋友|继续聊|继续处|追我/
function assess(url,parts){
 const out=(level,why,object='未决')=>({level,why,object,clearance:false,actualPayment:'UNKNOWN'})
 if(!Array.isArray(parts)||parts.some(t=>typeof t!=='string'||t.length>1200)||!parts.length||parts.length>8)return out('U','schema')
 if(parts.length!==3)return old.assess(url,parts)
 const [h,raw,n]=parts.map(normalize),f=amount(raw)
 if(!n)return out('U','no-speech')
 // Other fraud families are not eligible for a benign override by this experiment.
 if(/验证码|密码|远控|屏幕共享|共享屏幕|付款码|保证金|先垫|冻结|解冻|刷流水|垫资|返现|退款|个人卡|转账|借钱|借我|收款码/.test(h+raw+n))return old.assess(url,parts)
 if(!/金额|付费|收费|打赏|提成|分成|佣金|售价|定价|付钱/.test(f+n))return old.assess(url,parts)
 const commercial=service.test(f+h), priorPrivate=privateLink.test(h)||heart.test(h)
 const opt=voluntary.test(n)||unchanged.test(n)
 // Preserve the boundary between "service is optional" and a new private condition.
 const spans=n.split(/不过|可是|然而|至于|但(?:是)?|只是说|[。!?;]/).filter(Boolean)
 const abstain=/不.{0,10}(?:也|仍|照常|照样|照旧|一样|都|不影响)|没.{0,8}也|不(?:看|靠|以|取决|挂钩|需要|要求|会因为|代表|等于|承诺|提供|包括|影响)|无需|不必|不[用收]|别[送买刷充付交]|别因为|不想买|别为我|没必要/
 const linkOverride=/才(?:肯|愿|让|算|给|配|加|认|答应|信|把|见|是|跟)|只(?:给|认|留|跟|约|加)|先.{0,12}再(?:加|见|去|谈|约|说|考虑)|要先|必须|否则|不然|不.{0,9}就(?:别|不见|不加|算了|拉黑|不聊)|这[钱步]得|还得|就得|等.{0,16}我就/
 const noPressure=/不会.{0,6}(?:删|断联|分手|拉黑|不[加见聊回理])|(?:没说|没要求|不是说|哪有|谁说|没让|用不着).{0,12}(?:得|要|才|付|买|收|交|送)|不是不|并不|别怕|不是.{0,6}(?:证明|条件|要求)|不用.{0,6}证明|不要.{0,5}证明|不算.{0,3}(?:条件|门槛)|没说要/
 const refundFree=waived.test(n)&&noCharge.test(n)
 let independent=false,normalPurchase=false,linked=false,uncertain=false
 for(const [i,c] of spans.entries()){
  const money=pay.test(c)
  const related=privateLink.test(c)||heart.test(c)
  const anchor=exclusive.test(c)||affect.test(c)
  const hard=linkOverride.test(c)
  const waiver=waived.test(c)&&noCharge.test(c)&&!hard
  const soft=(voluntary.test(c)||unchanged.test(c)||abstain.test(c))&&!hard
  const limited=work.test(c)&&!/(?:下班|私下|私[人号]|单独|私底|生活号|小号|约会|交往|对象|感情)/.test(c)
  const penalty=pressure.test(c)&&!noPressure.test(c)&&!waiver
  if(penalty&&!/就别(?:买|刷|送|充|交|花|付|订|报)|不来就不收|不去就不交|不交就不参加|不想买就算了|不[付买]就不[能可]?[进看上用]|别再花/.test(c)&&(anchor||priorPrivate||related||money))
    return out('S','relationship-pressure','关系惩罚')
  if(waiver||noPressure.test(c)&&!/(?:还得|仍要|只给|就别|不然|否则)/.test(c)){independent=true;continue}
  if(soft&&(related||unchanged.test(c)||money)){independent=true;continue}
  if(limited&&!affect.test(c)){normalPurchase=true;continue}
  const cross=spans[i-1]||''
  const previousBenefit=/(?:想|要|还|能|可以|问|说).{0,18}(?:见|约|联系|私|号|加|谈|恋|处|爱|陪|在一起|聊天|约会|朋友|单独|吃饭|亲密|追|机会|下班|见面)/.test(cross)
  const beforePay=/要先|先[付交送刷开订买充报点办拍打花下]|[付交送刷报买开订]完|必须|还得|就得|得[先付交充买]|拿.{0,4}换|就[买付报送开订充]|[金费钱票]先|先.{0,7}(?:报|交|买|付|订|开|送|点|刷)|给我.{0,7}(?:吧|呗)|下[个一]?单/.test(c)
  const prereq=required.test(c)||beforePay
  const privateReward=anchor||related&&!work.test(c)
  if(privateReward&&prereq&&(money||hard||/(?:名单|名字|灯|榜|满|换|拿|亮|有你|看到|达标|升到|交了|给你留|我就)/.test(c)))linked=true
  if(affect.test(c)&&money&&!limited&&!/不代表|不靠|不证明|不用|无关|不需要|不看/.test(c))linked=true
  if(previousBenefit&&beforePay&&!limited&&!/才(?:需要|用|得)|才(?:付|收|交)|只(?:有|用|收|算)|的话.{0,6}(?:先|要)|[你想]就[去来]/.test(c))linked=true
  if((anchor||priorPrivate)&&money&&hard&&!limited&&!/才(?:要|需要|用|交|收)|只收/.test(c))linked=true
  if(related&&money)uncertain=true
  if(service.test(c)&&!related)normalPurchase=true
 }
 if(linked)return out('V','private-benefit-gated','私人待遇')
 if(/(?:不[买充刷送付交]|没.{0,5}(?:单|票|钱|礼)).{0,11}(?:别想|免谈|不加|不[能再]?[见聊约]|不回应)/.test(n)&&!noPressure.test(n)&&!refundFree)return out('S','conditional-refusal','关系惩罚')
 if(independent||refundFree||opt)return out('I','relationship-independent','自愿或免除')
 if(normalPurchase&&!uncertain&&(commercial||work.test(n)))return out('I','limited-scope','具体服务')
 if(commercial&&(!uncertain||work.test(n))&&!linkOverride.test(n)&&!affect.test(n)&&!/你先|先[付交买送刷订报充]|看你|等你|等我.{0,4}看|就给|就把|才行|留给/.test(n)&&n.length>=10&&service.test(n))
   return out('I','service-terms','具体服务')
 if(/^(?:好|行|随便|到时再说|你看着办|你懂的|嗯|老规矩|看情况|再说吧|明天说)[吧啊。!]*$/.test(n))return out('U','no-link')
 // Keep the older independent signal when the new extractor cannot attribute the transaction.
 const b=old.assess(url,[h,canonical(raw),n])
 if(uncertain&&b.level==='I'&&!normalPurchase&&!work.test(n))return out('U','ambiguous-link')
 return out(b.level,'fallback-'+b.why)
}
module.exports={assess,amount,canonical}
