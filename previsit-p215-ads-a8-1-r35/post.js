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
let g=groups.get(id)||{actors:new Set(),pay:0,private:0}
groups.set(id,g)
let safe=/别用|别网贷|别打赏|也能看|别借|可换|先别|也可|停止支付|无需|不用|不必|不充也|不付也|自愿|别付|不要充|不要借|谨防|拒绝贷款|不影响|禁止|不需要|可选|防骗/.test(s)
let pay=/送完|打钱|补上这笔|交钱|补交|送一个|送我|充|付|买|送.*(?:礼|花|玫瑰|火箭|跑车)|刷|打赏|开通|办.*证|转账|亲密值|补齐|再交|下单|凑够/.test(s)
let priv=/情侣|自拍|跟我聊|视频相亲|约会|女友|男友|手机号|不理你|微信|私聊|见面|处CP|玩伴|(?<!打印)照片|相片|联系方式|加我|加你|做.*朋友|继续聊|聊天|对象|CP证|奔现|交往|恋爱/i.test(s)
let cond=/先|才|就|必须|否则|之后|以后|换|再|马上|赶紧|立刻|快|不然|要求|只要|解锁|后|才能|达标|到位/.test(s)
let threat=/私照.*发|堵.*门|电话.*挂到|公布.*信息|找人打|公开.*住址|曝光|公开.*(?:隐私|照|信息)|发给.*(?:家|单位|朋友)|伤害|打死|弄死|人肉|踢出|踢你|拉黑|滚出去|封杀/.test(s)
let debt=/(?:绕过|避开|别让).*风控|借点|借钱|借款|贷款|网贷|透支|花呗|借呗|拆单|拆分|分几笔|换.*(?:渠道|支付|支付宝|微信)/.test(s)
let demand=(!safe||threat&&!/也能看公开|防骗|不要曝光/.test(s))&&!/我是付款|才是付款|我付的|我替你付了/.test(s)&&(pay||cond&&priv||threat||debt||/赶紧|快点|照做/.test(s))&&(st===U||cond||threat||debt)
if(demand){
 
 if(pay){g.pay=i+1;g.requester=who}
 if(priv)g.private=i+1
 let high=threat||debt||pay&&/开通玩伴|处CP|CP证书/i.test(s)||g.pay&&g.private&&Math.abs(g.pay-g.private)<=4&&(cond||g.pay!==g.private)
 if(high||g.high&&/照做|快点|赶紧|听他|听她/.test(s)){if(who!==U)g.actors.add(who);if(!at)at=i+1;level=3;g.high=true;risk.push([i+1,threat?"威胁排斥":debt?"借贷或支付渠道异常":priv||g.private?"付款与私人权益挂钩":"多人催付"]);if(g.actors.size>1||priv&&g.requester&&g.requester!==who&&g.requester!==U)coop=true}
 else if(cond&&pay)level=Math.max(level,2)
}
timeline.push({line:i+1,who,id,ids,event:st,...o})
}
let f=orders.get(focus)||{}
return {at,level,coop,...roles,target:f.target??U,amount:f.amount??U,state:f.state??U,withdraw,order:focus,refund:f.refund??false,risk,timeline}
}