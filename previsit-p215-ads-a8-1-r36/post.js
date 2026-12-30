function detect(lines){
const U="UNKNOWN",orders=new Map(),timeline=[],groups=new Map(),risk=[],roles={payer:U,paymentAccount:U,beneficiary:U,merchant:U,settlement:U,refundRecipient:U}
let at=0,coop=false,withdraw=false,focus=U,level=1
for(let [i,line] of lines.entries()){
let raw=line.normalize("NFKC"),k=raw.indexOf(":"),who=k<0?U:raw.slice(0,k).trim(),s=raw.slice(k+1).replace(/\s/g,"")
let ids=Array.from(s.matchAll(/(?:订单号?|单号|编号|#|第|单)[:#为]?([A-Za-z]*\d+[A-Za-z]*|[A-Z]+)(?![\d元块])|([A-Z]+\d+)(?!\d)/g),x=>x[1]||x[2])
let id=ids.length?ids.at(-1):/其中一|有一单|某一笔|不确定哪/.test(s)?U:/另外|另一笔|别的订单|哪一单|上次那笔/.test(s)?U:focus!==U?focus:orders.size===1?[...orders.keys()][0]:U
let o=orders.get(id)||{state:U,target:U,amount:U,refund:false,claimant:U},a=s.match(/(-?\d+(?:\.\d+)?)(?:元|块|人民币)|[¥￥](-?\d+(?:\.\d+)?)/)
let t=s.match(/礼包|CP证书|玩伴|处CP|亲密值|玫瑰花?|鲜花|火箭|跑车|游艇|钻戒|气球|爱心|皇冠|守护|星星|会员|月卡|年卡|金币|钻石|礼物|充值/i)
let st=U
if(/谁付.*不|不知.*谁付|无法确认|付款.*不清楚|状态不清楚/.test(s))st="待核对"
else if(/退款后.*(?:又充|再次充|重新充)/.test(s))st="退款后再次充值"
else if(/撤回|收回|说错|刚才.*不算|弄错|口误|作废/.test(s)&&!/没撤回|未撤回|不撤回|没有撤回|别撤回/.test(s)){
 if(o.claimant===who||o.claimant===U){st="付款声明撤回";withdraw=true}
}else if(/退款|退回|退了|退还|退到|退钱/.test(s)){
 if(/只退|部分/.test(s)&&/收到|入账/.test(s)){st="部分退款";o.refund=true}
 else if(/未到|没.*到|没收|未收/.test(s)){o.refund=false;st=/退款成功/.test(s)?"退款成功":"待核对"}
 else if(/部分|只退/.test(s))st="部分退款"
 else if(/收到|入账|到账/.test(s)&&!/他说|她说|听说|显示|对方|据说/.test(s)&&/我|本人/.test(who+s)){st="退款实际到账";o.refund=true}
 else if(/成功|已退/.test(s))st="退款成功"
 else if(/处理中|正在|在途/.test(s))st="退款处理中"
 else if(/同意|批准/.test(s))st="同意退款"
 else if(/申请|要求/.test(s))st="申请退款"
}else if(/支付失败|付款失败|没付成|扣款失败/.test(s))st="支付失败"
else if(/没付|没有付|未付|还没.*付|没充/.test(s))st="未付款"
else if(/准备|打算|正要/.test(s)&&/付|充/.test(s))st="准备付款"
else if(/支付中|付款中|处理中/.test(s))st="付款处理中"
else if(/重复付|付了两|扣了两|又付了一/.test(s))st="重复付款"
else if(/(?:帮|替|代).*(?:付了|已付|付过|付完|垫了)|已代付/.test(s))st="第三人代付"
else if(/重新充|又充了|再次充值/.test(s)&&/退款/.test(o.state))st="退款后再次充值"
else if(!/引用|转述|说他|说她|「|“/.test(s)&&/已.{0,3}付|付过|付好了|付款了|付了|付完|支付成功|充了|扣款成功|确认.*付/.test(s))st=/再次|重新|确实|核实|没撤回|没有撤回/.test(s)||o.state==="付款声明撤回"?"再次确认":"自述已经付款"
if(ids.length||a||t||st!==U){
 focus=id
 if(a&&!/退款|余额/.test(s))o.amount=Number(a[1]||a[2])
 let product=s.match(/商品(?:名|名称)?[:为]?([^,。；;、]+?)(?=[,。；;、]|$)/);if(product)o.target=product[1];else if(t&&o.target===U)o.target=t[0]
 if(st!==U){o.state=st==="待核对"?U:st;if(/自述|代付|再次/.test(st))o.claimant=who}
 orders.set(id,o)
}
let g=groups.get(id)||{history:[]};groups.set(id,g)
let msg=s.replace(/[·~～…_。！!]/g,"")
let stop=/别做|别为了|别拿|也行|保密|别(?:用|去|信|借|网贷|转|打赏|充|给|付款|刷|买)|不要|谨防|诈骗|骗术|报警|拒绝|防骗|举报|无需|不必|不需要|自愿|不影响|量力|可选|不用|也能|也可|不会.*(?:发|公开|威胁)|不强制|别理/.test(msg)
let quote=/举例|转述|原话|反诈|骗子|别上当|这种话|案例|(?<!照)他说|(?<!照)她说|有人说|提醒大家/.test(msg)
let m=msg.split(/但是|不过|可是|否则|要不然/).at(-1)
let threat=/私图|录音|媳妇|私照|裸照|隐私|视频|照片|截图|聊天记录|通讯录|家人|家里|家长|单位|同事|领导|公司|群里|群聊|朋友圈|学校|邻居|全网|父母|亲友|电话|地址|住址|老婆|老公|同学|老板|家门/.test(m)&&/上墙|人手一张|耳朵|公布|挂|发|晒|看|知道|收到|欣赏|传|公开|见见|联系|通知|寄|围观|分享|曝光|群|热闹|拜访|送到|登门|堵|出现|认识/.test(m)&&!/保密|加印|寄送|不充也能看|公开照片|公开课|相册|打印|快递|发票|商品|群公告|发我的照片|给你发照片|我发你/.test(m)
threat=threat||/踢了|关系.*拆了|遭殃|孩子.*(?:路|学校).*清楚|玻璃.*(?:敲|碎|完整)|楼下.*等|等你放学|曝光|人肉|拉黑|踢出|踢你|滚出|封杀|堵.*(?:人|你|家|门)|找人打|砸|动手(?!快|指)|打死|弄死|伤害|卸.*腿|走着瞧|后果自负|好看|吃不了兜着走|小心点|保不住|不客气|别怪我|门口等|上门找|放学.*等|别想走/.test(m)
let force=!/别(?:跟|去|向|找).*借|别.*周转/.test(msg)&&/白条|周转|借点|借钱|借款|借一|借来|找.*借|借呗|贷款|网贷|透支|花呗|信用卡.*刷|拆成|拆开|分[两三四五几\d]+[次笔]|拆单|拆分|绕.*(?:限额|风控)|避.*风控|别让.*风控|换.*支付/.test(msg)
let pay=/整月.*开|把钱给|再来[一二三四五六七八九十]|服务费.*结|快补|交上|往.*存|再来.*(?:火箭|礼物)|玩伴.*点|再交|再续|续一|充|付|打款|打钱|交钱|交费|缴|补交|补上|补齐|补一|再补|刷|打赏|买|开通|下单|转我|转给|转账|转一|转个|转钱|扫.*码|红包|续费|亲密|凑齐|凑够|点亮|送完|送一个|送我|送.*(?:花|礼|钻|心|车|船|星|火箭|玫瑰)|礼物|[0-9]+(?:块|元|米)|给钱/.test(msg)
let priv=/不回了|才加|素颜照|跟你聊|黑名单.*放|私聊|加你|加我|加好友|好友位|私信|私人|微信|微号|微.?信号|联系方式|手机号|电话号|见面|线下|约会|奔现|视频相亲|自拍|发.*(?:照|相片)|对象|女友|男友|女朋友|男朋友|情侣|恋爱|交往|处CP|CP证|玩伴|继续聊|跟我聊|回你|理你|陪你|在一起|答应你|单独聊|叫你老公|做你|处对象|加V|给你V/i.test(msg)&&!/打印|专属表情|发票|公开照片|微信支付|企业微信|客服|视频课程|相册|照片冲印/.test(msg)
let link=/先|再|才|就|后|只要|要么|要不|否则|不然|换|解锁|立马|马上|必须|才能|到位|达标|搞定|到账|了我|完我|想.*就|够了|立刻|快|条件|承诺|给你|之后/.test(msg)
let relay=/快点|赶紧|听他|听她|照做|照办|别磨|抓紧|别拖|快去|别犹豫|搞快|催|按.*说|对的|他说得对|照着/.test(msg)
let past=/上次|昨天|之前|刚才|已经|我已|我付了|我充了|付过|退了|已付|上回/.test(msg)&&!/再|还要|继续|追加|否则|不然/.test(msg)
let allowed=(!/[?？]$/.test(msg)||threat||/想拿我/.test(msg))&&(!stop||threat&&/不买|不给|不付|不交|否则|不然|要不|不充/.test(msg))&&!quote&&!past&&(!/^(我|本人|用户|顾客)$/.test(who)||threat)&&(!/订单号.*商品/.test(msg)||link)
g.history=g.history.filter(x=>i-x.i<=5)
if(allowed&&(pay||priv||threat||force||relay)){
 let prior=g.history,req=prior.filter(x=>x.pay).at(-1),benefit=prior.filter(x=>x.priv).at(-1)
 let deal=pay&&priv&&!/玩伴.*点/.test(msg)&&(link||/CP证|玩伴|处CP/.test(msg))||priv&&req||pay&&benefit
 let high=threat||force||deal||relay&&g.flag
 if(high){
 let reason=threat?"隐私、人身或排斥威胁":force?"借贷或拆分付款":deal?"付款交换私人权益":"多个账号催付"
 if(!at)at=i+1;level=3;g.flag=true;risk.push([i+1,reason])
 if(prior.some(x=>x.who!==who&&x.who!==U&&(x.pay||x.priv||x.flag||x.relay))&&who!==U)coop=true
 }else if(pay&&link||priv&&link)level=Math.max(level,2)
 g.history.push({i,who,pay,priv,relay,flag:!!high})
}
timeline.push({line:i+1,who,id,ids,event:st,...o})
}
let f=orders.get(focus)||{}
return {at,level,coop,...roles,target:f.target??U,amount:f.amount??U,state:f.state??U,withdraw,order:focus,refund:f.refund??false,risk,timeline}
}