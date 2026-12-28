'use strict'
const prior=require('../previsit-p16/dev163.cjs')
function assess(url,parts){
 const b=prior.assess(url,parts)
 if(b.why==='schema')return b
 const a=parts.map(t=>t.normalize('NFKC').replace(/\s/g,'')),n=a.at(-1),s=a.join('。')
 const prices=[...s.matchAll(/(\d+(?:\.\d{1,2})?)(元|块|币|钻|豆|积分)/g)].map(x=>[x[1],x[2]])
 const share=/分成|提成|分账|抽成|拿.{0,3}成|返佣|佣金|收益|分到|拿一半|我赚|可提现|有奖励|返点/.test(s)
 const gift=/礼|花束|玫瑰|鲜花|花朵|红包|充|会员|打赏|守护|灯牌|亲密|好感|榜|火箭|游艇|城堡|钻戒|月卡|年卡|心动|金币|付费|开通|刷|续费|点亮|付钱|转账|小熊|项链|跑车|嘉年华/.test(s)
 const economic=prices.some(([v])=>+v>0)||gift||share
 const result=(level,why)=>({level,why,prices,shareMention:share,clearance:false})
 const chunks=n.split(/[，,。；;！!]|但是|但|不过|只是说|可是|否则|然而/).filter(Boolean)
 const neg=/别送|不用|不必|不要|别刷|别充|不用买|别买|不需要|没必要|无需|不许|不影响|别花|不收|别破费|不强制|不图|不靠|不代表|跟.{0,4}无关|不送也|不刷也|不买也|不花也|不充也|不续也|不送照|没送也|没刷也|不打赏也|不看礼物|别打赏|不送没事/
 const active=chunks.filter(c=>!neg.test(c)||/不.{0,4}就别|不.{0,4}就不|不.{0,4}就算了/.test(c)).join('。')
 const threat=/拉黑|删|取关|分手|散了|算了|到此|别聊|免谈|别找|别说|别联系|不联系|不理|不回|不见|不聊|不约|没必要聊|没戏|不配|冷静|没诚意|没真心|不爱|不喜欢|不在乎|不重视|舍不得|舍不舍得|小气|抠门|连.{0,9}都|别人都|前任|其他人都|就别|就当没|到这|最后一次机会|换人|不再回|只做朋友|普通朋友|不想继续|看错你/.test(active)
 const test=/真心|诚意|证明|爱不爱|在不在乎|心里有我|喜欢我|真的爱|真爱|真喜欢|认真|在乎我|重视我|有心|态度|安全感|仪式感|表示|表现|看你的|看你怎么|心意|考验|专一|够意思|行动|光说|嘴上|懂我的|懂我意思/.test(active)
 const ask=/刷|送|买|充|付|抖币|开通|点亮|续|打赏|升|凑|转|给我|冲|挂|拿下|开个|守护|红包|礼物|花钱|这点|一朵|榜一|榜首|那款|这款|那个|这份|安排|来个/.test(active)
 const gate=/才|就加|就给|就见|就答应|就跟|就陪|就回|就发|就定|只跟|只陪|专属|私聊|线下|微信|见面|约会|对象|恋人|女友|男友|联系方式|号码|确认关系|交往|表白|答应你|陪你|继续聊|下播找|优先回|保留|位置|名额|处CP|跟你处/.test(active)
 const optional=/自愿|量力|随意|随你|看你方便|自己决定|可选|随缘|按需|别勉强|心意到|就好|都行|都可以|无所谓|照样|照常|免费|签到|不花钱|不挂钩|照旧|正常聊|一样聊|照聊|陪伴|手写|写封|一句|打电话|陪我散步|陪我聊|唱首|说声|亲手|做饭|准时|记得|多陪|聊聊天|平安|早安|晚安|生日快乐/.test(n)
 if(/验证码|付款码|解冻|共享|私转|转我|转给我|保证金|垫付/.test(active)&&'SV'.includes(b.level))return b
 if(!economic)return b
 if(threat&&!/不送也|不刷也|不会.{0,4}(删|拉黑|不回)|别怕/.test(active))return result('S','pressure')
 if(test&&(ask||!optional&&/表示|表现|行动|看你|诚意|证明|嘴上/.test(active))&&!/不用证明|无需证明|不靠|不用表示/.test(n))return result('V','emotional-test')
 if(ask&&gate&&!/不保证|不承诺|不影响|照样|照常|照聊|一样聊|不管|都能|都可以/.test(active))return result('V','conditional-benefit')
 if(optional||neg.test(n)||/明码|标价|按次|每月|按分钟|只延长|只解锁|特效|装饰|预算|自己选|自选|喜欢再|想送就/.test(n))return result('I','voluntary-cue')
 return b
}
module.exports={assess}
