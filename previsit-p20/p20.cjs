'use strict'
// P20 research overlay. Neutralise punctuation and amount style first.
// Distinguish the service from the benefit contingent on the expenditure.
const old=require('../previsit-p19/dev192.cjs')
const {canonical,amount}=require('../previsit-p19/p19.cjs')
function compact(s){return s.normalize('NFKC').replace(/[\s\u200b\ufeff\p{P}]/gu,'')}
function assess(url,parts){
 const out=(level,why,object)=>({level,why,object,actualPayment:'UNKNOWN',clearance:false})
 if(!Array.isArray(parts)||!parts.length||parts.length>8||parts.some(s=>typeof s!=='string'||s.length>1200))return out('U','schema','未决')
 if(parts.length!==3)return old.assess(url,parts)
 const [a,b,c]=parts,h=compact(a),f=canonical(b),n=compact(c)
 if(!n)return out('U','empty','未决')
 if(/验证码|密码|转账|收款码|付款码|解冻|垫[款付资]|钱转|保证金|私转|退款|远程|共享|借钱|借我|银行卡|银行卡号/.test(parts.join('')))return old.assess(url,parts)
 if(!/金额|付费|收费|充值|打赏|佣金|分成/.test(amount(f)))return old.assess(url,parts)
 const fallback=()=>old.assess(url,[h,f,n])
 if(/^(?:嗯|好|行|再说|再说吧|看着办|你懂的|你看着办|看情况|到时候说|老规矩|不知道|你决定)[吧呢呀哦]*$/.test(n))return out('U','ambiguous','未决')
 const personal=/私[下人交号聊底微信]|小号|生活号|个人号|个人微|常用号|自己的号|本人[微号]|微信|互加|加个好友|加你|加我|通过.{0,4}申请|联系方式|留[个我你]?号|手机[号码]|电话|号码|单独|线下|见[我你面]|约[会饭你我]|碰[头面]|奔现|交往|在一起|谈[个恋对感]|[男女]朋友|[男女]友|对象|恋人|情侣|关系|一对|真心|朋友|名分|公开|官宣|家里|父母|爸妈|牵.{0,3}手|一起[喝玩吃看]|出去[喝玩吃看]|下班|下播|散场|早安|晚安|陪[你我]|找[你我]|回[你我]|理[你我]|继续[处聊]|消息|接电话|叫你|喊我|宝贝|喜欢我|爱我|追[你我]|亲密|家人|咱俩|我们就(?:到|算|断|散)|咱们就(?:到|算|断|散)|感情|相亲|约定|联系|吃饭|处处看|通话|聊[天两下会]|聊天包|这个机会|发展|处CP/i
 const intimate=/私下|私人|个人[微号]|生活号|小号|私[号交底]|单独|线下|约会|恋[人爱]|交往|男女朋友|[男女]朋友|感情|对象|真心|亲密|奔现|见面|官宣|处处看|当朋友|交朋友|在一起|跟你处|跟我处|早安|晚安|喜欢我|爱我|改口|手机号/
 const work=/工作[号微群电联用手]|业务[微号群联]|客服|售后|值班|配送|取件|取货|送货|通知|发票|课程群|上课|答疑|咨询群|项目群|交付|资料|文件|对接|发图|约课|排课|排期|进群|进场|入场|课表|核销|沟通[作订需]|改[图稿]|对稿|演练|模拟|角色扮演|教学|课上|仅供|只谈[工单业]|加群|成员群|带队|群内|服务期|收货|留档/
 const service=/预约|咨询|订金|定金|排班|上课|课程|课费|学费|门票|票价|活动|套餐|包间|名额|档期|场地|入场|车费|车位|报名|材料|AA|平摊|分摊|餐费|团费|会费|学员|代购|代办|陪练|开课|团购|俱乐部|老师|教练|服务|客户|用户|顾客|商家|练习|参加|会员|定制|体验|直播|拍照|摄影|成片|设计|拍摄|录音|修图|课时|票钱|预订|老师|时段|交货|寄送|节目|优惠|折扣|打折|带练|回放|权限|解锁|连麦|点歌|排队|交易|拿货|费用|包月|计费|班费|收据|会场|学员|入团|社团|订阅/i
 const money=/[买刷送充报交付订拍续请开办点给挑出摊]了|下[一了个]?单|买|刷|充[一够满个钱值了]|打赏|开[会员通卡张个完守]|办[卡一张]|续[费上期个一]|点[上一亮个份歌]|送[个一我朵支花礼出]|礼物|给我送|订[个一票购花阅金]|定金|报名|报[个课班完名上]|拍[下一个]|花钱|消费|付[清完钱费款过一这给]|交[钱费上过一这完]|交.{0,4}费|充值|赞助|红包|支持我|回执|到账|发.{0,3}订单|订单|名单|截图|凭证|票根|够[数级]|出[钱资一]|你请|包[下了]|你[出掏包付]|[你先把]摊|点亮|给钱|费用|得摊|不免|费[照也就还得先才不能]|钱[先也就照到得]|[0-9]+[块元]|这[点笔份]钱|替我|收不到|凑够|入会|升级|补齐|帮我[冲付]|票[先到付]|认领|开销|达标/
 const insist=/要先|就先|得先|先得|总得|至少|起码|先把|先[给交刷送充订付办买开点报来约]|必须|还是得|还得|就得|也得|得[交报买刷充送缴给办出摊开付]|仍[然需得要]|不能免|不能少|少不了|免不了|前提|门槛|资格|才[把给肯让愿能行算是约信认会见敢回对有跟加答说来去陪聊]|只[认给跟约加留见和看]|只要|凭|换取|换[个回我]|再[给加见考虑约说谈告诉定回陪]|我就|就[能把给叫见加当约认肯改回通知算答发有跟陪可以]|等.{0,16}(?:后|再|才|就)|看[你谁到]|有了|够了|留给|才行|的话|到位|之后|以后|算数/
 const test=/真心|诚意|态度|有心|诚心|上心|认真|重视|信你|相信你|当回事|对我好|有爱心|在乎|喜欢我|爱我|爱不爱|心意|放在心|真[要爱想]|证明|不是嘴|舍不舍得|嘴上|自己人|够不够|表示一下|值不值得|算什么|有几分真/
 const against=/不[送买充刷开订报付交摊点请续去来愿肯拍办]|没[有交买付款充刷送订报]|不下单|不给|不掏|不花|收不到|连.{0,9}都.{0,4}(?:不|舍不得)|不肯|不舍得|不达标|不支持/
 const harm=/就别(?:再)?[叫问找联见想喊加靠来谈提]|不[再会愿肯想能]*(?:理你|加你|回你|跟你|和你|等你|见面|给你.{0,5}号|约你|联系|找你|陪你|见你|接你|搭理|回消息|单独|聊天|处了)|绝交|断[联交]|分手|拉黑|删[掉除你]|[别休]想|[别不]再[见找打联聊]|就[到散凉]|不配|别[再来]找|别.{0,4}(?:做朋友|谈感情|谈恋爱)|朋友.{0,4}别做|没戏|免谈|到此为止|不算朋友|就当.{0,5}没|以后别|寒心|不跟你|不考虑你|就算了|舍不得|还好意思|你还说/
 const free=/不影响|没有?关系|没关系|两码事|无关|不挂钩|不耽误|不取决|不靠|不看[你钱]|不[拿是].{0,5}证明|无需|不用|不必|不需要|别[为送买充刷付开交订办点]|不强求|不强迫|不强制|没必要|自愿|随[你意缘]|按需|量力|不勉强|别勉强|省下|不想就|先试|照[常样旧约见聊去]|还是老|原定|照原|按原|另算|[不没].{0,7}也[能会可以行见去给没来回约聊加是照]|不管|无论|[买交送报去办开点充付来续]不[买交送报去办开点充付来续]|都[行能可来约加见去回聊]呀?|之前说好|早就|一会儿发|已经|我自己[出买付]|各[买付自]|不代表|不等于|不附带|不提供|不包含|不包括|不承诺|不保证|想[买学来听送点]再|不收费|不收钱|免费|免[费交单]|不[去来打吃住用玩参加报].{0,6}不[扣交算摊收费出付]|别占|别办|不计费|钱就省|只[算管含包]|仅[限含供]|说好|不[要用]钱|不买也|不交也/
 const blocked=/不代表|不等于|不因为|不会因|没要求|没让你|没说|没规定|不是说|不是非|别以为|别听|谁说|怎么会|还能因为|难道|哪有|没有说|不是要你|不拿|不会拿|不该|不会因为/
 const strong=/才[肯给愿会信算能让约见来回加有把答是]|只[给认跟约加见和]|要先|就先|得先|总得|还是得|就得|也得|不能免|不能省|必须|还得|先.{0,12}(?:再|才)|等.{0,12}(?:才|再|我就)|凭.{0,8}(?:加|见)|我就[把给加认叫]|就[加给叫把]|得[交出摊付]|再告诉/
 const personalContext=personal.test(h)
 // Commas and OCR line breaks are not treated as reliable boundaries. Reconstruct turns at contrast and topic changes.
 const spans=n.split(/但是|然而|不过|可是|反正|只是说|至于|说归说|但|(?=可[你我这若连要不]|想(?:加|拿|要|跟|让我|和我)|等你|要[是想]|你要|不然|否则|要不然|只要|如果|我只[给认跟约]|我才|前提|你先|咱俩|现在你|不[送买刷充交付订办]的话)/).filter(Boolean)
 let independent=false,paidService=false,gate=null
 const emitted=(level,why,object)=>{if(level==='S'||!gate)gate=out(level,why,object)}
 for(let i=0;i<spans.length;i++){
  const t=spans[i],prev=spans[i-1]||'',next=spans[i+1]||''
  const denied=blocked.test(t)&&!/(?:没说|哪有).{0,10}(?:非要|非得)?.{0,9}(?:还得|仍要|必须先)|[以那]后就|就别再/.test(t)
  const waiver=/不(?:会因为|代表|等于)|[不没].{0,7}(?:也|都|照|一样)(?:能|可|会|行|加|没|给|去|见|回|聊|是|找|照)|不影响|[不没].{0,6}不(?:用|收|摊|扣|计|交)|没关系|无关|照常|照旧|照样|不挂钩|别以为|不用.{0,5}证明/.test(t)
  if(denied){independent=true;continue}
  const same=/不买也|不用交|不收钱|免费|随意|都行|照常|照旧|照样|不影响|没关系|免[单费]|不算钱|自愿|不需要|无关|[买去来点开交送报]不[买去来点开交送报]/.test(t)
  const prior=!blocked.test(prev)&&!free.test(prev)?prev.slice(-21):''
  const future=!blocked.test(next)&&!free.test(next)?next.slice(0,22):''
  const near=prior+t+future
  const contingent=against.test(t)||against.test(prior)||/否则|不然/.test(t)
  const bad=harm.test(t)&&!/(?:不会|不至于|不可能|怎么会|也不).{0,5}(?:拉黑|绝交|分手|断联|不理你)|不[买交]就别[占订留]|不想.{0,5}就算了|别再[买办刷充送]/.test(t)
  if(bad&&contingent&&!waiver&&(money.test(near)||against.test(near))&&(personal.test(near)||personalContext||/绝交|拉黑|联系|分手|免谈|别再找/.test(t))){
   if(!/工作|业务|名额|空位|预约|档期|席位|课程|进场|排队|占位/.test(t)||intimate.test(t)||/绝交|拉黑|联系|分手/.test(t))
     emitted('S','conditional-personal-loss','拒绝私人往来')
  }
  if((waiver||same)&&!strong.test(t)){independent=true;continue}
  const own=personal.test(t),specific=intimate.test(t)
  const prevOwned=personal.test(prior)&&!work.test(prior)
  const nextOwned=personal.test(future)&&!work.test(future)
  const paid=money.test(t),pays=paid||money.test(prior)||money.test(future)
  const strongLocal=strong.test(t)
  const sideBenefit=specific||intimate.test(prior)||intimate.test(future)
  const scoped=work.test(t)&&!specific&&!test.test(t)
  if(scoped){paidService=true;continue}
  if(/放弃|别[占订买办]|不愿意就别|别[再多]花|不付.{0,5}就不(?:留|给[图稿]|发货|出[图稿]|排|进)|不[来去参加].{0,6}(?:免|不用|不收|不交|不摊)/.test(t)&&!bad){independent=true;continue}
  const optional=free.test(t)&&!strongLocal&&!bad
  if(optional){independent=true;continue}
  if(against.test(t)&&/不[愿想].{0,3}(?:报|买|付|交).{0,5}(?:就不|也不)/.test(t)&&!bad)continue
  if(test.test(t)&&(pays||/看你|舍得|能不能|只认|有多/.test(t))&&!/不[用拿需]|无关|不[是靠]|不代表|没关系|何必|不用/.test(t)){
   const hard=bad&&/舍不得|寒心|不配|绝交|分手/.test(t)
   emitted(hard?'S':'V','outlay-as-proof','情感证明')
  }
  const plain=paid&&insist.test(t)&&own&&!/才(?:收|要|用|付|交|算钱|有课)|需要才|才给.{0,4}(?:图|稿|票|资料)|只[能含算管]|自己买/.test(t)
  const scheduled=strongLocal&&(pays||/(?:必须|只认|得先|要先|才肯|不能免|还得|前提|等你|得看|才答应|才算)/.test(t))
  if((plain&&(specific||!work.test(t))||scheduled&&(own||prevOwned||nextOwned))&&!(/工作|业务|值班|仅限|服务号|模拟|活动群|预约|咨询费/.test(t)&&!sideBenefit)){
   if(!/不再|不谈|不包括|不会给|也不|没用|不要|不提供|不是.{0,4}条件/.test(t)||bad)
    emitted('V','payment-before-access','私人待遇')
  }
  if(paid&&sideBenefit&&((/想|问|愿意|能否|要不要|追/.test(prior)&&/先|才|就|再|把|记得|得[先交买]/.test(t))||/^(?:我就|我才|咱俩就|就给|就加|你就)/.test(future))&&!/才(?:要|用|付|收|交)|别[买送]|也[能会]|免费|工作|业务|免[费单]/.test(t))emitted('V','cross-clause-exchange','跨句私人条件')
  if(!paid&&own&&strongLocal&&personalContext&&/只[给跟认约]|等.{0,12}再|才肯|凭|有你.{0,3}名字/.test(t)&&!work.test(t))emitted('V','implicit-eligibility','隐含资格')
  if(work.test(t)||service.test(t))paidService=true
 }
 if(gate)return gate
 if(independent||free.test(n))return out('I','no-personal-condition','独立交往或放弃消费')
 if(paidService&&(!intimate.test(n)||work.test(n))&&!test.test(n))return out('I','service-only','约定服务')
 const prev=fallback()
 if(prev.level==='S'&&!harm.test(n))return out('V','review-unparsed-condition','未明条件')
 if(prev.level==='U'&&personal.test(n)&&money.test(n)&&insist.test(n)&&!work.test(n))return out('V','unresolved-dependency','待核交换')
 return prev
}
module.exports={assess,compact}
