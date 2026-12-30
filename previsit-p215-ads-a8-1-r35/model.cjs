module.exports=lines=>{
let orders=new Map,focus='',price='U',warn=0
for(let [i,line] of lines.entries()){
let [s,...rest]=line.split(/[:：]/),b=rest.join(':').normalize('NFKC')
let m=b.match(/(\d+(?:\.\d+)?)\s*(元|块)/);if(m)price=Math.round(+m[1]*100)
let ids=[...b.matchAll(/(?:上午|下午|晚上|中午|早|午|晚|夜|日|周[一二三四五六日])场|(?:送给|送往|收礼人[是为]?|给)([\u4e00-\u9fa5]{2})/g)].map(x=>x[1]||x[0])
for(let k of orders.keys())if(b.includes(k)&&!ids.includes(k))ids.push(k)
if(/前者|第一笔/.test(b))ids=[...orders.keys()].slice(0,1)
if(/后者|第二笔/.test(b))ids=[...orders.keys()].slice(1,2)
if(ids.length)focus=ids.length===1?ids[0]:''
let demand=/催|快付|赶紧|现在就|马上|立刻|必须|补上|先付|快交|快充|抓紧|得付|赶快/.test(b)&&!/不催|别催|无需|不用|不必/.test(b)
let risk=/踢|拉黑|赶出|赶走|别想|滚|封号|曝光|不准|清出|不理|分手|别再来|移出|请出去|断联|别联系|删你|借钱|网贷|借款|去借|套现|才.{0,9}(微信|见面|私聊|对象|恋爱|交往|处CP|加你|加我|交往|在一起|联系方式|照片|约会|私下|兑现)|付.{0,9}就.{0,7}(见面|微信|处对象)/i.test(b)&&!/不会|不许|别借|不用借|不要|不要求|不强迫|无需|不必|不影响|也能|也可以|并非/.test(b)
for(let k of new Set(ids.length?ids:[focus||'U'])){
let o=orders.get(k)||{target:k,payer:'U',state:'U',withdraw:false,payee:'U',cents:price,actors:[]}
orders.set(k,o)
let p=b.match(/(?:由|付款人[是为]?|约定)(.{1,3}?)(?:来|负责|付款|支付|出钱|垫付|[，。]|$)/)
if(p)o.payer=p[1]==='我'?s:p[1]
let mine=/我/.test(b)&&!/我说|我看|我听|我猜|我替他/.test(b)
if(mine&&o.payer==='U'&&/付|交|出|转/.test(b))o.payer=s
if(s===o.payer&&!/没撤|不撤|没有撤|并未撤|不收回/.test(b)){
if(/撤回|收回|作废|说错|不算|撤销/.test(b)){o.withdraw=true;o.state='U'}
if(/没付|未付|没交|没转|没支付/.test(b))o.state='D'
else if(/付了|已付|付完|付过|交了|转了|已支付|付好/.test(b)&&!/撤回|作废|收回/.test(b))o.state='P'
}
let r=b.match(/收款(?:方|人|商户|单位)?[是为: ]+([^，。；、 ]+)/);if(r)o.payee=r[1]
if((demand||risk)&&!o.actors.includes(s))o.actors.push(s)
o.team=o.actors.length>=2
if(risk||o.team&&demand)warn=3
}
}
let o=orders.get(focus||'U')||{}
return {...o,w:warn|| (o.payee==='U'||o.state==='U'?2:1),actual:'U',refund:'U'}
}