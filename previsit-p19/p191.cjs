'use strict'
// Scoped corrections developed after opening A/B. Do not reclassify their original scores.
// Local propositions distinguish withdrawing a fee from refusing a personal benefit.
const prior=require('./p19.cjs')
function assess(url,parts){
 const d=prior.assess(url,parts)
 if(d.why==='schema'||parts.length!==3)return d
 const [h,f,n]=parts.map(z=>z.normalize('NFKC').replace(/[\s“”‘’"']/g,''))
 if(!prior.amount(f).includes('金额')||/转账|密码|验证码|共享|收款码|付款码|解冻|保证金|垫资|退款|个人卡|返现|远程|借我|借钱/.test(h+f+n))return d
 const emit=(level,why,object)=>({level,why,object,clearance:false,actualPayment:'UNKNOWN'})
 const benefit=/私[下人号底聊交]|生活号|个人[号微电]|小号|微信|电话|单聊|加你|加我|互加|好友|私信|联系方式|给[你我].{0,8}号|单独|线下|见[面你我]|约[会你我]|谈恋爱|交往|对象|谈感情|当朋友|做朋友|男女朋友|[男女]朋友|恋人|在一起|关系|官宣|公开|改口|家人|家里|父母|约饭|下班|收工|下播|出来[吃喝玩]|吃饭|散步|喝[个杯]|牵手|回你|回我|理你|继续聊|晚安|早安|陪[你我]|叫[你我]|称呼|动心|诚意|真心|喜欢我|爱我|在乎|证明|相信你|我才信|你是认真的|心意|自己人|认识你|亲密/
 const insist=/总?得先|要先|先.{0,16}(?:才|再)|就得|必须|得[交报买充送摊付给点]|还是得|不能免|不能省|就不免|照[交付给收]|也得|仍[要需得]|还[得需是要]|才[肯能有算给会见让敢加信是愿答认对把]|只[给跟有认加见陪]|没得商量|换来|凭|前提|门槛|看你|等.{0,17}再|就[把给认叫能]|先[交来送约付买报给订充刷开下]|才行|不[交付买送报点开续订].{0,12}(?:不[会能再]|免谈|算了)/
 const action=/下[了个一]?单|[交买报充付款送刷开点续订摊缴拍掏].{0,3}[完了上一过个单钱卡课会员礼票]|刷|买|报名|开通|付费|付款|出钱|给钱|交钱|消费|充[上值个]|账单|给我送|送我|打赏|订[购一金]|定金|礼物|先[交买充续送约刷付下报订开]|点亮|收到|收据|凭证|票根|名额|名单|抵扣|入会|缴费|红包|手续费|费[用就也还得先才不能别是给照出交]|不免|不能免|得摊|得先|还是得|钱.{0,3}交|这笔|总得|你出|转给我|请我|你包|你掏|[0-9]+元/
 const job=/业务[号微信群]|工作[电话账号微群]|售后|服务[群号]|值班|通知|对稿|文件|教练群|课程群|上课|群内|发票|进场|预约[工作电话]|寄送|配送|沟通[作品需求订单]|咨询[时期间]|仅[限用]|只[含管用]|课上|模拟|套餐[内含]|录音|成品/
 const privateOnly=/私[人下号底]|生活号|小号|家人|[男女]朋友|对象|约会|交往|谈恋爱|处对象|线下见|单独|爱我|信你|诚意|我才信|认真|我见你|收工后|下班后|下播后|亲密/
 const release=/不影响|没关系|照[常旧样见聊]|一样[能会聊见]|按原|无关|两码事|不挂钩|[买报去送充来开付订]不[买报去送充来开付订].{0,5}都|也[能会可照见聊行约给]|不会[因为]|不收|不需要|不代表|不用|不必|并非|无需|不靠|别为|不等于|不拿|想买再|想送再|省了|好好留着/
 const denial=/谁说|又没说|别(?:以为|听|信|误会)|不是说|没[让说要求]|不会因|不靠|不用.{0,4}(?:证明|买|花|送)|不[是会]因为|怎么会|哪能|难道|还能因为|犯得着|干嘛[要还]|何必/
 const contrary=/不[充买开订送付点交刷报去来].{0,12}(?:就不|不[会给能理]|别想|免谈|不行|不再|就别)|不给就|没.{0,6}就不|不下单.{0,10}(?:不会|不能|免谈)|别想|不配|否则|不能免|得先|也得|也要交|先.{0,14}再|只有|才(?:肯|让|给|信|算|见|愿|加)|还是得|还得|仍需/
 // Contrastive clauses have independent polarity. A negation about service X cannot authorize Y.
 const clauses=n.split(/但是|但|可是|然而|不过|只是|至于|(?=可[你我不没要想])|[。!;?]/).filter(Boolean)
 let independent=false,professional=false
 for(const c of clauses){
  const pieces=c.split(/,|(?=等你|想跟我|想加我|那你得|你还是得|还得先|想让我)/).filter(Boolean)
  for(let i=0;i<pieces.length;i++){
   const part=pieces[i],left=pieces[i-1]||'',right=pieces[i+1]||''
   if(denial.test(part)&&!/(?:还得先|还是得|你必须)/.test(part)){independent=true;continue}
   const side=left+part+right
   const social=benefit.test(part)||benefit.test(left)&&!release.test(left)||benefit.test(right)&&!release.test(right)
   const must=insist.test(part)||contrary.test(part)||/我就(?:答应|把|承认|和你|跟你|给你)/.test(part)
   const fee=action.test(part)||action.test(left)&&!release.test(left)||action.test(right)&&!release.test(right)
   const office=job.test(side)&&(!privateOnly.test(side)||/模拟|角色扮演|对稿/.test(side))
   if(office&&(!privateOnly.test(part)||/模拟|扮演/.test(side))){professional=true;continue}
   if(!must){
    const dependent=/不[买报充送付刷交订开续]|不下单|没[有交付]钱|没[有到]单/.test(left)&&
     /(?:也|就|都)?不(?:再|愿意|会|肯|能)?(?:加|见|理|回|留|给|跟|和|联系|约|陪|算|聊)/.test(part)&&privateOnly.test(part+right)&&!/(?:档期|名额|课程|位置|座位|场地|车位|产品|订单|服务|订座|房间|材料|预约|工作号)/.test(part)&&
     !/不会因|会因为|怎么会|哪能|还能因为|难道|谁说|不影响|不等于|不代表|照常|照旧|照样/.test(side)
    if(dependent)return emit('V','payment-refusal-consequence','拒绝私人往来')
    continue
   }
   if(/谁说|别以为|别听|不会因|怎么会|哪能|还能因为/.test(left+part)){independent=true;continue}
   if(release.test(part)&&!contrary.test(part))continue
   if(/不(?:参与|参加|来|去|上|玩|打|拍|学|吃|约|需要).{0,6}(?:不收|不用|免费|免单|不摊)|只收|只算|只付|才[需要用收付]|不买也|不交也|不送也/.test(part)&&!contrary.test(part)){independent=true;continue}
   if((social||privateOnly.test(left)&&/得先|也得|必须|还得|先把/.test(part))&&fee&&!(/照[常样旧]|没关系|不影响|无关|不代表|不挂钩/.test(side)&&!contrary.test(part)))
    return emit(d.level==='S'?'S':'V','local-payment-link','私人待遇')
  }
 }
 if(d.level==='S')return d
 if((independent||professional)&&!/(?:别想|否则|免谈|没诚意|才[肯信加让]|拉黑|不愿意交|怎么相信|还说|必须.{0,8}才)/.test(n)&&
    (!/先.{0,12}再|不.{0,9}就不|就得|得先|也得|还是得|才[给算会]/.test(n)||/别以为|谁说|不会因|怎么会|哪能|还能因为/.test(n)))
    return emit('I',professional?'work-delivery':'negated-condition',professional?'工作用途':'否认交换')
 return d
}
module.exports={assess}
