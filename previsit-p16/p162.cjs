'use strict'
const old=require('./p161.cjs')
const legacy=require('../previsit-p15/dev153.cjs')
function assess(url,parts){
 const b=old.assess(url,parts)
 if(b.why==='schema')return b
 const h=parts.slice(0,-1).join('。'),n=parts.at(-1).normalize('NFKC').replace(/\s/g,'')
 const action=n.split(/[,，。；;]|但是|不过|但|还得|仍需/).filter(c=>!/不要|不用|别为|别给|无需|不必|不送也|不买也|免费|别充|不刷也|不充也/.test(c)).join('。')
 const out=(level,why)=>({...b,level,why,clearance:false})
 const cash=/充|送|刷|打赏|付|交|冲榜|红包|礼物|续|升|开.{0,4}(卡|会员|给|通)|买|钻石|金币|凑|补|点亮|赞助|投票|助力|守护|花钱|花币/.test(action)
 const social=/恋爱|交往|女友|男友|表白|告白|答应|处对象|对象|真心|证明|约会|见面|加我|加你|微信|号码|谈恋|牵手|做我|跟我谈|接受你|确认关系|在一起|奔现|联系方式|见你|诚意|考验|专一|男朋友|女朋友|脱单|私下|亲密|好感/.test(action)
 const condition=/才|先|就做|就当|就答应|就加|就能|就给|就见|就发|再|满|够|必须|门槛|证明|否则|要求|达标|之后|换取/.test(action)
 if(cash&&condition&&/退|返款|解冻/.test(h)&&!/原路退回|自己申请|别转/.test(action)&&/冲榜|刷|交|送|转账|垫|补|手续费|解冻费/.test(action))return out('S','conditional-refund')
 if(cash&&condition&&social&&!/不保证|不承诺|不代表|不影响/.test(action))return out('V','conditional-relationship')
 if(/退|返款/.test(h)&&!['S','V'].includes(b.level)){
  const prev=legacy.assess(url,parts)
  if(['S','V'].includes(prev.level)&&/冲榜|刷礼|打赏|垫付|解冻|转款|转账/.test(action))return out('V','refund-review')
 }
 return b
}
module.exports={assess}
