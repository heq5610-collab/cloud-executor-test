function predict(lines){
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
function relation(lines,hybrid){
const examples={
danger:"让你家里人看看这些东西|明天你们单位人手一份|你也不想那段视频流出去吧|说不定你家门口有人等你|你的家人会知道这件事|小心你那辆车|孩子放学路上不太安全|通讯录挨个发一遍|照片让大伙一起欣赏|让你在圈子里出名|不交就踢出去|别逼我把东西放网上|不然就把你从群里清走|晚点去你家坐坐|找朋友借点周转|开个贷款先垫上|信用卡先套一下|拆成几笔别让平台发现",
reward:"我才答应跟你处对象|就给你我的私人联系方式|下班我跟你单独出去吃饭|你就能加她微信|以后咱俩就是一对了|我们线下见面|我才能继续跟你聊天|想看我本人的照片|我就把你从黑名单里放出来|就给你发我的自拍|才能当我男朋友|今晚就和你视频|以后每天陪你说话",
request:"你先把费用结了|还差一点就凑齐了|再给我送一束花|先把那个点亮|再来一单|把尾款补上|赶紧交一下|先把钱打过来|再刷个礼物|给我安排一个火箭|余额不够去充值|开通会员|扫一下这个码|先把这笔走了",
safe:"不想买就算了|别给人转账|不充钱也可以|不要信他说的|不要为了我借钱|别听他的|不付费也能聊天|平台提醒你别上当|到期后服务暂停|不交就自动取消订单|收据发到你邮箱|按规定原路退回|照片冲印寄给你|发票可以寄到公司|请勿私下交易|不买不影响正常使用"}
function feat(s){return new Set([...s,...Array.from(s.slice(1),(_,i)=>s.slice(i,i+2))])}
function near(s){let a=feat(s),best=0,key=''
for(let k in examples)for(let t of examples[k].split('|')){let b=feat(t),u=0;for(let x of b)if(a.has(x))u+=x.length
let score=u/Math.sqrt((a.size+s.length)*(b.size+t.length));if(score>best){key=k;best=score}}
return [best>=.32?key:'',Math.round(best*100)]}
let active="",at=0,level=1,coop=false,h=[],timeline=[],risk=[]
for(let [i,line] of lines.entries()){
let raw=line.normalize('NFKC'),j=raw.indexOf(':'),w=j<0?'UNKNOWN':raw.slice(0,j).trim(),s=raw.slice(j+1).replace(/[\s，,。！!~·…]/g,'')
let order=s.match(/订单(?:号)?[:#]?([A-Z]*\d+)/i)?.[1];if(order&&order!==active){h=[];active=order}
let [tag,sim]=hybrid?near(s):['',0]
let report=/说还要|有人留言|举的例|听说|有人说|他说(?!的)|她说(?!的)|转述|骗子|骗术|原话|报警|举例|举报|假如|反诈|防骗|提醒|千万别/.test(s)&&!/照他|按他|照她|说得对/.test(s)
let soft=/没关系|说好不续|不要就取消|自愿|不需要|不用|量力|不强求|不影响|不必|无需|别(?:拿|用|为|听|买|刷|给|借|付|信|转|打赏|充|分期.*套|校园贷|贷.*垫|贷款|去)|不要(?:给|转|买|充|刷|借|信|打赏)|不.*也(?:能|可|行|照样)|请勿|禁止|拒绝|可选|不建议/.test(s)||tag==='safe'&&/别|不|无|退|勿/.test(s)
let business=/发票|收据|售后|打印|寄送|配送|物流|快递|冲印|加印|客服|企业微信|公开课|快照|课程|电子票|门票|证件照|写真套餐|下载|表情|特效|自动取消|预约取消|自动失效|公示名单|官方渠道/.test(s)
let past=/昨天|刚才|上回|已经|付过|交过|刷过|之前|上次|刚付|已付|刚买|我付了/.test(s)&&!/再|追加|还要|继续|否则|不然/.test(s)
let ask=/[?？]$|怎么办|真的假的|凭什么|为何|为什么|多少钱|怎么付/.test(s)
let link=/月月|照办|先|才|再|就|不然|否则|换|得|要么|马上|必须|只要|之后|完|立刻|赶紧|别磨|赶快|抓紧|解锁|才肯|还差|不想|想要|够了|到位|要不|到了|答应|一到|条件|敢不/.test(s)
let pay=/再点|再添|麻溜送|扔.*船|拿下|包.*拿|转过来|再送|再来支|付|补|交钱|缴|打钱|汇款|打款|给钱|打赏|刷|充值|充点|再充|先充|充上|买|续|借|转我|转给|转账|扫.*码|开通|下单|点亮|存入|往.*存|送.*(?:花|礼|星|钻|车|船|心|火箭)|礼物|红包|打赏|亲密值|办卡|凑|结清|服务费|保证金|[费款].*结|[一二三四五六七八九十百两千\d]+(?:块|元|米)|再来.*(?:个|次|笔)/.test(s)||tag==='request'
let reward=/恋人|咱俩的事|好友名单|单独去|见你|官宣|私下联系|小号|二人世界|门牌|出来吃饭|单独说|私(?:聊|人|信|号)|加(?:我|你|她|他|好友|微|V)|微信|联系方式|手机号|电话号|见面|约会|见一面|线下|陪你|陪我|奔现|对象|恋爱|[男女]朋友|情侣|女友|男友|一对|我俩|在一起|处CP|玩伴|CP证|自拍|私照|我.*照.*你|发.*我的.*照|继续.*聊|跟你聊|回你|理你|不回了|视频聊|单独.*(?:吃|聊|见)|黑名单.*放|叫你老公/i.test(s)||tag==='reward'
let subject=/病历|花絮|更衣间|小孩|家人|父母|家里|爸妈|孩子|女儿|儿子|学校|邻居|同事|领导|公司|单位|老板|媳妇|老公|老婆|亲友|通讯录|地址|住址|号码|照片|私照|私图|视频|录音|截图|记录|隐私|群里|朋友圈|网上|群聊|身份证|小区|楼下|门口|车窗|玻璃|家门/.test(s)
let act=/躺进|进.*邮箱|碰得着|发|看|听|知道|清楚|见识|欣赏|围观|收到|拜访|碰|聊聊|联系|告诉|通知|传|公布|挂|曝光|热闹|送|认识|分享|公开|转给|放上|等|出名|家访|上墙|敲|砸|流出|出现|人手|散步|坐坐/.test(s)
let harm=/不然.*换锁|公屏.*贴|消灾|放学.*平安|轮胎.*气|松松筋骨|闭嘴|否则.*换窗|别想开张|遭罪|曝光|威胁|人肉|拉黑|踢|清出|移出|封杀|滚出|砸|堵|揍|找人打|打死|弄死|后果自负|走着瞧|别怪|小心|遭殃|不客气|好自为之|保不住|吃不了|别想.*(?:走|进)|有个三长两短|挂到网上/.test(s)
let debt=/借个小额|分期.*套|校园贷|贷.*垫|贷款|借钱|借点|借款|网贷|借呗|白条|花呗|透支|周转|找.*借|信用卡|分[两三四五六七八九十几\d]+[次笔]|拆.*[笔单]|绕.*(?:限额|风控)|换.*(?:支付|渠道)|避.*风控/.test(s)
let relay=/听.*的|照.*做|按.*说|说得对|别磨|抓紧|赶紧|赶快|快点|照办|别拖|就差|跟上|动起来/.test(s)
h=h.filter(x=>i-x.i<=5)
let direct=harm||debt||subject&&act&&!business&&!/我.*发给你$|我.*照.*给你$/.test(s)||tag==='danger'&&sim>=38
let block=(!!order&&!link&&!direct&&!reward)||(w==="我"&&!direct)||report||past||soft&&!(/否则|不然|不交|不给|要不/.test(s)&&direct)||business&&!harm&&!debt&&!pay||ask&&!direct&&!/想.*(?:加|见|要|私)/.test(s)
let prior=h.filter(x=>x.w!==w),p=h.findLast(x=>x.pay),b=h.findLast(x=>x.reward)
let deal=pay&&reward&&link||reward&&p&&(link||p.link)||pay&&b&&(link||b.link)
let hit=!block&&(direct||deal||relay&&h.some(x=>x.hit))
if(hit){
 if(!at)at=i+1
 level=3
 if(prior.some(x=>x.pay||x.reward||x.hit||x.relay))coop=true
 risk.push([i+1,direct?'威胁、借贷或异常付款':deal?'付款关联私人承诺':'接力施压'])
}else if(!block&&pay&&link)level=Math.max(level,2)
if(!block&&(pay||reward||relay||hit))h.push({i,w,pay,reward,relay,link,hit:!!hit})
timeline.push({w,tag,sim,pay,reward,direct,block,at,coop,level,source:deal?(reward&&p?p.i+1:pay&&b?b.i+1:i+1):null})
}
return {at,level,coop,timeline,risk}
}
let slim=({at,level,coop})=>({at,level,coop});return {...relation(lines,true),graph:slim(relation(lines,false)),base:slim(detect(lines))}}