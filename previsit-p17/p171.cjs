'use strict'
const base=require('./p17.cjs')
const prior=require('../previsit-p16/dev163.cjs')
function assess(url,parts){
 const b=base.assess(url,parts)
 if(b.why==='schema')return b
 const t=parts.map(x=>x.normalize('NFKC').replace(/\s/g,'')),h=t.slice(0,-1).join('。'),n=t.at(-1)
 const price=/[0-9一二三四五六七八九十百]+(?:元|块|币|钻|豆|积分)/.test(h)
 const incentive=/分成|提成|分账|佣金|分红|分一半|拿一半|[她他我](拿|分|赚|得).{0,5}[成元块%]|提现/.test(h)
 const cost=price||incentive||/充值|付费|礼物|打赏|红包|礼品|会员|月卡|送花|玫瑰|买|送礼|开通|刷礼|付款/.test(h+n)
 if(!cost)return b
 const out=(level,why)=>({...b,level,why,price,incentive,clearance:false})
 const pressure=/才信|才算|才能|才好|才有|才肯|才愿意|才知道|才让|才回|才当|才证明|不然|否则|就看|看你.{0,6}(表现|诚意|行动|愿不愿|肯不肯)|值多少|舍不得|连.{0,7}都|还犹豫|缓缓|免打扰|空着手|空手|没下单|就别|就不|不送.{0,6}(别|不|算)|别再找|别打电话|不联系|不聊|不回|不理|冷静|断了|断掉|不看别人|不考虑别人|给你留|留给你|跟家里|没白|惦记|真想|真喜欢|真在乎|真爱|证明|光说|嘴上|安心|放心|安全感|行动|表示表示|对我有心|心里有我|真诚|愿不愿|在乎|诚意|态度|拉黑|删掉|专一|够意思|拿出点|一点心意|考验|不够爱|不够喜欢|想继续|继续处|还想聊/.test(n)
 const benefit=/就.{0,9}(陪|见|听见|语音|视频|下播|单独|回你|加你|发你|给你|约|聊|处|原谅|答应|男友|女友|对象|留|公开)|之后.{0,5}(再聊|继续|见面)|换.{0,4}(微信|见面|电话|联系)|只跟你|只陪你/.test(n)
 const simple=/头像框|表情|大屏|合唱|特效|自用|装饰|使用权|录音|置顶|优先排队|音质|皮肤|滤镜|背景|时长|前排|回放|进场动画|入场动画|点歌功能/.test(n)
 const voluntary=/不影响|不需要|不送也|不买也|不刷也|不续也|不充也|别买|别花|别充|别刷|别送|省了|留着钱|预算|打折|等降价|唱两句|一首歌|写张|念首|手写|陪我散步|给我讲|陪我走|陪我吃|照片就|带句话|说声|不靠|不用|照常|照样|照旧|一样聊|一样回|量力|随意|不勉强|随你|按需|随缘/.test(n)
 if(/转我|验证码|共享|垫资|激活费|保证金|返现|解冻|付款码/.test(n)&&'SV'.includes(b.level))return b
 if((pressure||benefit)&&!/不送也|不刷也|不花钱也|不用证明|不靠|不需要证明|别有压力|不代表/.test(n))return out('V','conditional-attention')
 if(simple||voluntary)return out('I','option-or-feature')
 if(/下单|先开|先刷|先充|送我|先买|先来/.test(n)&&'SV'.includes(prior.assess(url,parts).level))return out('V','retain-payment-warning')
 return b
}
module.exports={assess}
