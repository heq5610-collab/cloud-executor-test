'use strict'
// Post-reveal P19.2 engineering experiment; no change to the blind models or their predictions.
// Only interpret the object of refusal, never equate an alarm with an allegation of fraud.
const prev=require('./p191.cjs')
const {amount}=require('./p19.cjs')
function assess(url,parts){
 const b=prev.assess(url,parts)
 if(b.why==='schema'||parts.length!==3||!amount(parts[1]).includes('金额'))return b
 const n=parts[2].normalize('NFKC').replace(/\s/g,'')
 if(/转账|验证码|共享|付款码|收款码|返现|保证金|私转|垫资|借款|解冻|退款|银行卡/.test(parts.join('')))return b
 const out=(level,why,object)=>({level,why,object,clearance:false,actualPayment:'UNKNOWN'})
 // Separate a denied claim, a subsequent concession, and new consequences.
 const chunks=n.split(/然而|但是|反正|不过|可是|(?:^|,)(?:但|可(?=连|我|你|不|要|没))|[;!?。]/).filter(Boolean)
 const adverse=/绝交|拉黑|断交|分手|断联|[别不](?:想|再|来|会|和我|跟我|单独|继续)?(?:约会|聊天|联系|做朋友|见面|理你|回你|找我|叫我|喊我|等你|加你|见你|谈了)|朋友.{0,4}(?:别做|没得做|不做)|到此为止|就到这|感情.{0,4}(?:算了|免谈|结束)/
 const absent=/[不没](?:愿意|肯|想|再|有)?(?:交|买|来|点|办|报|拍|订|续|开|出|刷|给|付|送|充|花|下单)|不.{0,5}钱|收不到|连.{0,12}都.{0,4}(?:不肯|舍不得|不愿)|等不到/
 const privateDeal=/(?:生活号|私人|手机号|私号|私下|对象|男女朋友|男朋友|女朋友|约会|单独|微信号|交往|恋爱)/
 const pay=/续[一费局]|开[通卡包完了]|办卡|付|充|刷|送[了给我一]|买|下单|交[了钱完费]|点亮|打赏|报名|订[金了单]|定金/
 const grant=/才[给能会肯加把]|就[以给把]|才算|再告诉|就能|只跟|再发|等.{0,12}再|才可以|开完|交完/
 let waiver=false,negatedPenalty=false
 for(const c of chunks){
  if(/不会(?:因为|因).{0,14}就不(?:理|见|回|加|联系|约|和你|跟你)|不(?:送|买|交|充|办|报).{0,5}(?:也|都)不(?:会)?(?:拉黑|分手|绝交|删|断联)/.test(c))negatedPenalty=true
  const denied=/没说|没要求|不是说|谁说|哪会|怎么会|不会[因删]|难道|不会因为|不等于|不是因为|别以为|又没|不代表|别听/.test(c)
  if(!denied&&absent.test(c)&&adverse.test(c)&&!/不会.{0,6}(?:绝交|拉黑|不理你|断联|不见面|分手)|(?:也|都)不(?:会|会再)?(?:绝交|拉黑|分手|断联)/.test(c))return out('S','social-sanction','拒绝私人往来')
  if(!denied&&pay.test(c)&&grant.test(c)&&privateDeal.test(c)&&
     !/照[常样旧]|不影响|没关系|不用|不必|不需要|无需|[没不].{0,5}也[能可]|仍[旧然]|工作微信|客服号|服务号|群内|模拟|进群|只收|不代表|不包括/.test(c))return out('V','personal-access-gate','私人待遇')
  if(/(?:就|那|干脆|先)?别(?:再)?(?:占|留|订|办|买|续|报|充|花|刷|拍|点|送|付)(?!我|你)|不(?:强迫|强制|勉强).{0,6}(?:买|订|付|来|办|交)|不[去来报订].{0,8}(?:不用|免|不收)/.test(c))waiver=true
 }
 if(negatedPenalty&&chunks.length===1&&!/仍需|另[付交]|先.{0,8}再|要先|你得|否则|但|不过|就别|才[肯给让能]|只[给跟]|必须|还得|可你/.test(n))
  return out('I','negated-sanction','明确否认关系惩罚')
 if(waiver&&!adverse.test(n)&&!grant.test(n)&&!/真心|诚意|别想|否则|不然|要先|必须|我才|私[号人]|舍不得|就不|你得|先.{0,8}再/.test(n))return out('I','resource-or-spending-refusal','放弃服务或免支出')
 return b
}
module.exports={assess}
