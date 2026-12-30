'use strict'
module.exports=function decide(text,ledger,prev){
 let alert=false,fee=false,goal=false,normal=false,ref=false,receipt=null
 let trace=[]
 for(let [i,row] of text.normalize('NFKC').split('\n').entries()){
  let j=row.indexOf(':'),who=row.slice(0,j),s=row.slice(j+1).replace(/\s/g,'')
  if(/换个话题|另一场|另一个房间|先不谈|不谈这个/.test(s))fee=goal=false
  let price=/元|块|角|毛|付款|付钱|买|送礼|充值|付费|收费|打赏|补款|刷|红包|花钱|转给|交钱|付清|代付|垫|打钱|下单|续费|给.{0,6}转|开会员|支付|票价|款|礼物|消费|续一|补交|补上|补齐|送.{0,7}(花|星|火箭|心|灯|钻|船|礼|币)/.test(s)
  if(price)fee=true
  let id=s.match(/(?:交易号|原单号?)[:#]?([a-zA-Z0-9_-]+)/)?.[1]
  if(id){let p=ledger.accepted.find(x=>x.tx===id);receipt=p||null}
  let repeat=/上笔|上次|那笔|这笔|原来那|照旧|刚才的|同额|原价|照着|再来|还差|再补|补一点|再送|补一下|再交|再付|再转|再刷|再充|继续充|继续刷|再买/.test(s)
  if(repeat&&ledger.count){ref=true;fee=true}
  if(/免费|自愿|不影响|公开|服务|活动|场地|会员|票|费用|游戏|课程|正常|只是|只管|套餐|权益|功能|可选|自行|不需要|不用|不必|无关|退款|账单|对账|核对|客服|收据|发票|明细|原路|重复|凭证|包含|仅|商户|订单|官方|不收|不要求|随意|租|餐|余额|档位|任选|礼物|自选|支付|打赏|充值|单价|每次|不买也|门槛|收款|赠送/.test(s))normal=true
  if(/^(我|本人|用户|付款人|顾客|消费者|买家|当事人)$/.test(who)||/警惕|切勿|谨防|别信|不要相信|举报|禁止|骗子|诈骗话术/.test(s))continue
  let priv=/微信(?!支付|收款|付款|客服|扫码|公众号)|私下|私人|私号|私联|加.{0,2}(好友|我|她|你|他)|电话|联系方式|互换|介绍给家人|见家长|见面|约会|赴约|奔现|碰面|约你|见你|见她|线下|处对象|交往|在一起|恋爱|情侣|对象|[男女]友|[男女]朋友|结婚|订婚|定亲|处cp|绑cp|和你处|跟你处|回你|单独|陪你|开视频|私照|自拍|相册|私人照片|发.{0,4}照片|社交号|个人号|理你|继续聊|跟你聊|亲密|恋人|另一半/i.test(s)
  let terms=/才|就|必须|否则|不然|条件|足够|等你|只要|先|到账|换|后|前提|兑现|够了|答应|同意|我会|给你|发你|解锁|之后|满足|凭|过了|算数|承诺|只有|准你|给她|达标/.test(s)
  let harm=/踢|赶出|拉黑|赶走|滚|出群|退群|清出|移出|禁言|下麦|断联|绝交|分手|曝光|泄露|贴出|公开.{0,7}(私|病|号码|住址|聊天|电话)|发到群|晒.{0,5}(资料|照|私)|删你|孤立|别想|踹|封号|排挤|断交|聊天.{0,8}(放出来|发上网|曝光|公开)|不让你留|不理你|走人|别待|免谈/.test(s)
  let exempt=/无关|不关联|不用|不影响|不强制|不要付|不需要|不要求|不必|不保证|自愿|不提供|不包含|不换|不承诺|不挂钩|不以|不代表|不含|不安排|不收|无需|随意|不能换|不加|不约|不见|也能|照常|照样|也可以|都能|没关系|不会|免费|不能用|不必再|不涉及|双方|个人决定|另算|不是条件|仅供/.test(s)
  let hard=/否则|不然|必须|才肯|才会|才让|才给|才跟|才能|不.{1,6}就(踢|拉黑|把|赶|退)|但你|还得|别想/.test(s)
  if(exempt&&!hard){if(priv)goal=false;normal=true;continue}
  if(/[?]$/.test(s)&&!hard)continue
  if(/线下.{0,6}(写作|培训|活动|课程|讲座|公开课|教学)|陪你玩.{0,5}(接龙|游戏|棋)|不参加就不花钱/.test(s)&&!harm){normal=true;continue}
  if(priv&&terms)goal=true
  if(fee&&(harm||goal&&(price||terms||repeat)))alert=true
  trace.push({line:i+1,fee,goal,harm,alert})
 }
 let cleaned=text.normalize("NFKC").split("\n").filter(r=>!/[?]$/.test(r)&&!/线下.{0,6}(写作|培训|活动|课程|讲座|公开课|教学)|陪你玩.{0,5}(接龙|游戏|棋)/.test(r)).join("\n")
 let baseline=cleaned?prev(cleaned).label:'CHECK'
 let label=alert||baseline==='ALERT'?'ALERT':normal||baseline==='CLEAR'?'CLEAR':'CHECK'
 return {label,amountReview:ledger.conflict||!!ledger.review.length||ref&&!receipt,linked:receipt?.tx||null,trace}
}