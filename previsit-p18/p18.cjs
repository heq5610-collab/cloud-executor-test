'use strict'
// P18. Read-only research overlay for [prior context, commercial terms, interlocutor's message].
// No URL access, no receipt inference, no determination of guilt or safety.
const prior=require('../previsit-p17/dev172.cjs')
const norm=t=>t.normalize('NFKC').replace(/[\s“”"'‘’]/g,'')
function assess(url,parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(x=>typeof x!=='string'||x.length>1200))
  return {level:'U',why:'schema',clearance:false}
 const b=prior.assess(url,parts)
 if(b.why==='schema'||parts.length!==3)return b
 const [h,f,n]=parts.map(norm)
 const out=(level,why)=>({level,why,clearance:false,actualPayment:'UNKNOWN'})
 if(!n)return out('U','missing-utterance')
 // Leave unrelated financial / device channels to existing rules. Avoid downgrading their warnings.
 const guarded=/验证码|动态码|刷脸|屏幕共享|共享屏幕|远程控制|付款码|安全码|垫资|垫付|解冻|补款|保证金|转账|银行卡|个人账户|私转|退[款费钱]|代付|先转我|借我|返现|提现要/
 if(guarded.test(h+f+n))return b
 const price=/(?:[1-9]\d*(?:\.\d+)?|[一二两三四五六七八九十百千万]+)(?:元|块|圆|币|豆|钻|积分|点券|\/次|\/人)|[¥￥]\d|付费|收费|费用|售价|定价|分成|抽成|提成|分账|返佣|佣金|收费|付钱|花钱|送礼|充值|打赏|余额扣|计费|月费|年费|下单|开会员/
 if(!price.test(f+n))return b
 const bond=/恋|对象|男女朋友|男朋友|女朋友|暧昧|心上人|自己人|家属|另一半|爱人|交往|约会|谈[个吗吧]|在一起|相亲|处一处|处处看|做我|咱俩|我们俩|咱两|我们的事|名分|公开|官宣|发圈|朋友圈|承认|介绍给|见家|见父母|爸妈|亲爱|亲昵|昵称|称呼|改口|备注|宝贝|宝宝|老婆|老公|情侣|男友|女友|认你|追我|答应你|喜欢你|表白|心动|跟你处|牵手|专一|只对你|只跟你|只陪你|唯一|CP/i
 const contact=/微信|微[信号]|加你|加我|加个|互加|加好友|通过.{0,4}好友|好友申请|联系[方你我]|电话|号码|私号|小号|私人|私下|私聊|单独|下播后|下班后|约你|见[面你我]|出来[吃玩喝走]|一起[去吃喝看走]|陪[你我]|回你|理你|继续聊|继续处|往下[聊走处]|奔现|视频通话|约出来|吃饭|喝咖啡|散步|过生日|来找你|等你来|带你回/
 const feeling=/心意|真心|诚意|对我.{0,4}意思|在乎|珍惜|看重|重视|值不值|舍不舍得|喜欢我|爱我|诚心|够意思|认真的|来真的|当回事|对我好|对我有心|放在心|安全感|对我.{0,3}上心|走心|用心|你.{0,3}态度|信你|嘴上|说说而已|有多爱|有多喜欢|表示一下|证明/
 const paid=/买|开会员|办会员|开守护|开卡|刷卡|下单|拍下|付|转给|订|订单|付款|支付|点亮|充值|开通|办卡|续|报个|报名|报上|选购|刷|送[个朵一我礼]|打赏|花钱|消费|冲榜|入会|上榜|达标|截图|回执|凭证|小票|名单|点一|凑够|支持我|开[个张一]|入团|成团|点[个份]|升级|解锁|挂上|拿下|亮起来/
 const gate=/要先|先得|得先|才|先.{0,22}再|之后|以后|等.{0,20}[再就了到]|看[你到见]|凭|换[我个你]|就[把给发让跟和当去算叫改认是带告答接同加陪能可见说真信来]|就.{0,6}(?:你|我|咱|约|见|加|改|认|叫|给)|只[给跟和看认对留]|算你|有了|够了|要是|只要|如果|能不能|到位|再说|再谈|再给|再约|再加|留给|资格|得有|再考虑|取决于|必须|条件|门槛|前提|靠它|代表|不然|否则|别想|还想|的话|满了|一到|一亮/
 const threat=/拉黑|分手|删[除你掉我]|别再找|免谈|到此为止|不见[面你]|没[戏门]|别联系|别聊|就散|就算了|别叫|别喊|就别|就不[见聊理约回]|没得聊|算什么|只[做当]朋友|普通朋友[吧了]|不再联系|断联|别来|不用再来|就到这|没必要[再继]|凉了|连.{0,10}都[不舍]|[你还]舍不得/
 const free=/不[买送刷充付订投报点续花开办去进来拍选参加支持]|没[买送刷充付订下点开]|不用|不必|无需|不需要|别[送买刷充付订投报点花开办]|不下单|不消费|不花钱|不打赏|不充值|免费|零元|白嫖|空手|没钱|不掏钱|不想花|不入会|不走|没预算|不参加|无论|不管|买不买|付不付|报不报|送不送|订不订|开不开|来不来|去不去|刷不刷|点不点|下不下|办不办|选不选/
 const same=/按原计划|不[买送充刷]也|照[常旧样]|照聊|照去|照约|照见|照办|照加|一样|不变|不影响|都[能可行好一没约见给来照]|也[能可行好没约见给来照会一陪行算是聊加去]|仍[然旧]|还是|早就|已经|照原|说好|原定|按原|不耽误|没关系|没关联|两码事|不挂钩|无关|不靠|不看|不代表|不取决|不用证明|不用拿|无需证明|不需要证明|不拿|不作为|不以|不必证明|不等于|不换|不承诺|不保证|不包含|不包括|不涉及|仅限|不提供/
 const service=/课程|试听|试用|试[骑吃穿玩听住学]|体验|试课|课[时程]|排课|上课|练习|陪练|示范|教练|指导|教学|培训|辅导|讲解|老师|答疑|咨询|场地|名额|座位|进场|入场|门票|车票|影票|取票|票价|检票|场次|排队|预约|活动|团购|团课|成团|拼团|团费|报名|名额|材料|成品|作品|画稿|照片|精修|拍摄|录音|配音|签名|周边|发货|运费|配送|快递|自取|核销|提货|外卖|店里|餐费|工作[室号群]|售后|客服|对接|通知|群聊|会员|徽章|特效|表情|皮肤|头像|视频|回放|专栏|直播|音频|内容|包月|时长|解锁|点歌|演出|权益|套餐|功能|服务|订阅|链接|推荐|推广/
 const independent=/自愿|随意|随你|随缘|随便|量力|别勉强|别破费|按需|可选|自己选|你自己定|看你[自需预]|预算|喜欢再|想买再|想要再|考虑[好下]|决定买|可以先|先试|先听|先看|另外买|另外拍|另算|只[含算包付管解买是用]|仅[限含供用]|原价|也可以买|换[家店]|别家|别处|哪家|其他店|平台外|比价|我自己[买付出]|我请|我买单|我来付|各付|AA|手写|打个电话|发个表情|唱首歌|陪我[散走]|聊聊天|说声|道声|不用送|别花钱|留着钱|心意[到领]|不收[礼钱]|就行|就好/i
 // Scope an exemption to the benefit it describes; a free group chat does not waive a private condition.
 const spans=n.split(/但(?:是)?|不过|可是|然而|至于|只是说|[。!！?？;；]/).filter(Boolean)
 const refusal=/不(?:下单|买|送|开|刷|续|付).{0,5}(?:别|没得|别指望)|不.{0,8}(?:就别|就不|免谈|不算|没门|算了|别想|不再|不见|就当|就只|没戏)|没.{0,8}就别|否则|不然|别想/
 const noLink=/不(?:用|必|需要|靠|拿|看|凭|以|代表|等于|送也|买也|刷也|影响|取决于|包括|含|保证|承诺|涉及|提供|挂钩|作为)|无需|没关系|无关|两码事|别(?:送|买|刷|充|付|花钱)/
 const exempt=c=>!refusal.test(c)&&!(gate.test(c)&&/才[给让肯愿算会加认信见能]|必须|才.{0,4}(?:我|你)/.test(c))&&
  ((free.test(c)&&same.test(c))||noLink.test(c)||(/照[常旧样]|不变|按原|已经|说好|照约|早就|照聊|原定|照去|照见/.test(c)&&!/(?:就|才|再)(?:能|会|肯|给|把|让|加|带|跟|去|见)/.test(c)))
 const keep=spans.some(c=>exempt(c)&&(contact.test(c)||bond.test(c)||feeling.test(c)||same.test(c)))
 const active=spans.filter(c=>!exempt(c)).join('。')
 if(/^[.。,!?…]+$/.test(n)||/^(?:再说吧|你懂的|你看着办|看你了|老规矩|到时再说|看情况|嗯|好)[吧啊哦呗。.!?]*$/.test(n))return out('U','insufficient-link')
 const penalty=threat.test(active)&&!/(?:不会|绝不|没有|别怕|并非|怎么会).{0,6}(?:拉黑|分手|删|不理|断联)/.test(active)
 const clause=gate.test(active)||refusal.test(active)
 const action=paid.test(active)||/点了|送了|开了|亮了|亮起|到账|支持一下|支持一|名单|榜上|有你|你名字|够数|补上|安排一下/.test(active)
 const work=/工作(?:微信|号|群|电话)|客服|群[里聊号]|售后|收货|取件|送货|配送|联系地址|预约电话|通知|开课|上课|仅限|只[含管包]|对接|核销|课程群|沟通需求|指导|课后答疑|会员专属|进群|售票|约课|发[你给].{0,4}(?:图|文件|资料|视频|课表|链接)|上门[安装维修]/
 const personal=/私[人下号]|小号|下班|下播|单独.{0,6}(?:约|吃|见|喝)|我的?微信|我的?号码|本人的?号|家里|家人|只跟你|只陪你|两个人|咱俩|亲密|线下约/
 const privateBenefit=bond.test(active)||feeling.test(active)||(contact.test(active)&&(personal.test(active)||!work.test(active)))
 const tip=(why)=>out(b.level==='S'?'S':'V',why)
 if(penalty&&(action||clause||feeling.test(active)))return out('S','relationship-pressure')
 if(privateBenefit&&(clause||action&&!keep))return tip('conditional-private-benefit')
 if(guarded.test(active)||b.level==='S'&&!keep)return b
 if(keep&&privateBenefit&&action&&/再|先|后|换|要|得|必须/.test(active))return tip('mixed-benefits')
 if(keep)return out('I','independent-of-purchase')
 if((free.test(n)||independent.test(n))&&!penalty&&!privateBenefit&&(!action||!clause||service.test(n)))return out('I','optional-or-alternative')
 if(service.test(n)&&!privateBenefit&&!penalty&&!/(?:私转|加钱|付给我|转[给到]|先交|垫款|诚意金)/.test(n))return out('I','defined-service')
 if(privateBenefit&&action)return tip('review-exchange')
 if(!active&&free.test(n))return out('I','declined')
 return b
}
module.exports={assess}
